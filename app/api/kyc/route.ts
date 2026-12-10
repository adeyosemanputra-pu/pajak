import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getBlobConfig } from "@/lib/blob-config";
import { ensureTables, getDatabaseUrl } from "@/lib/db";
import { getClientMeta, logActivity, maskNik } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function getSafeExtension(file: File): string {
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  return map[file.type] || "jpg";
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const { ipAddress, userAgent, requestId } = getClientMeta(request);

  await logActivity({
    requestId,
    eventType: "KYC_REQUEST_RECEIVED",
    level: "INFO",
    source: "SERVER",
    path: "/api/kyc",
    ipAddress,
    userAgent,
  });

  try {
    const blobConfig = getBlobConfig();
    if (blobConfig.envSource === "MISSING") {
      await logActivity({
        requestId,
        eventType: "KYC_CONFIG_ERROR",
        level: "ERROR",
        source: "SERVER",
        path: "/api/kyc",
        ipAddress,
        userAgent,
        metadata: {
          missingEnv: "BLOB_READ_WRITE_TOKEN / KYC_BLOB2_READ_WRITE_TOKEN",
        },
      });
      return NextResponse.json(
        {
          error:
            "Kredensial Vercel Blob belum terbaca. Pastikan KYC_BLOB2 terhubung ke project dan lakukan Redeploy.",
          requestId,
        },
        { status: 500 }
      );
    }

    if (!getDatabaseUrl()) {
      await logActivity({
        requestId,
        eventType: "KYC_CONFIG_ERROR",
        level: "ERROR",
        source: "SERVER",
        path: "/api/kyc",
        ipAddress,
        userAgent,
        metadata: { missingEnv: "DATABASE_URL / POSTGRES_URL" },
      });
      return NextResponse.json(
        {
          error:
            "Database Neon Postgres belum terhubung. Buka Vercel Dashboard -> Storage -> Connect Database -> pilih kyc-db lalu Redeploy.",
          requestId,
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const nik = String(formData.get("nik") || "").trim();
    const namaLengkap = String(formData.get("nama_lengkap") || "").trim();
    const tanggalLahir = String(formData.get("tanggal_lahir") || "").trim();
    const ktpFile = formData.get("ktp_file") as File | null;
    const selfieFile = formData.get("selfie_file") as File | null;

    if (!nik || !namaLengkap || !tanggalLahir || !ktpFile || !selfieFile) {
      await logActivity({
        requestId,
        eventType: "KYC_VALIDATION_FAILED",
        level: "WARN",
        source: "SERVER",
        path: "/api/kyc",
        ipAddress,
        userAgent,
        metadata: {
          reason: "missing_required_fields",
          hasNik: Boolean(nik),
          hasNama: Boolean(namaLengkap),
          hasTgl: Boolean(tanggalLahir),
          hasKtp: Boolean(ktpFile),
          hasSelfie: Boolean(selfieFile),
        },
      });
      return NextResponse.json(
        { error: "Semua field dan dokumen wajib diisi.", requestId },
        { status: 400 }
      );
    }

    if (!/^\d{16}$/.test(nik)) {
      await logActivity({
        requestId,
        eventType: "KYC_VALIDATION_FAILED",
        level: "WARN",
        source: "SERVER",
        path: "/api/kyc",
        ipAddress,
        userAgent,
        metadata: { reason: "invalid_nik_format", nikLength: nik.length },
      });
      return NextResponse.json(
        { error: "NIK harus terdiri dari 16 digit angka.", requestId },
        { status: 400 }
      );
    }

    // 1. Upload foto KTP & Selfie ke Vercel Blob (mendukung KYC_BLOB2_READ_WRITE_TOKEN & Private Store)
    const ktpBuffer = Buffer.from(await ktpFile.arrayBuffer());
    const selfieBuffer = Buffer.from(await selfieFile.arrayBuffer());

    const ktpExt = getSafeExtension(ktpFile);
    const selfieExt = getSafeExtension(selfieFile);

    await logActivity({
      requestId,
      eventType: "KYC_BLOB_UPLOAD_START",
      level: "INFO",
      source: "SERVER",
      path: "/api/kyc",
      ipAddress,
      userAgent,
      metadata: {
        nikMasked: maskNik(nik),
        blobAccess: blobConfig.access,
        blobEnvSource: blobConfig.envSource,
        ktpSizeKB: Math.round(ktpBuffer.length / 1024),
        selfieSizeKB: Math.round(selfieBuffer.length / 1024),
      },
    });

    const commonPutOptions = {
      access: blobConfig.access,
      addRandomSuffix: true,
      ...(blobConfig.token ? { token: blobConfig.token } : {}),
      ...(blobConfig.storeId ? { storeId: blobConfig.storeId } : {}),
    };

    const [ktpBlob, selfieBlob] = await Promise.all([
      put(`kyc/${nik}-ktp-${Date.now()}.${ktpExt}`, ktpBuffer, {
        ...commonPutOptions,
        contentType: ktpFile.type || "image/jpeg",
      }),
      put(`kyc/${nik}-selfie-${Date.now()}.${selfieExt}`, selfieBuffer, {
        ...commonPutOptions,
        contentType: selfieFile.type || "image/jpeg",
      }),
    ]);

    await logActivity({
      requestId,
      eventType: "KYC_BLOB_UPLOAD_SUCCESS",
      level: "INFO",
      source: "SERVER",
      path: "/api/kyc",
      ipAddress,
      userAgent,
      metadata: {
        nikMasked: maskNik(nik),
        blobAccess: blobConfig.access,
        ktpPathname: ktpBlob.pathname,
        selfiePathname: selfieBlob.pathname,
      },
    });

    // 2. Pastikan tabel tersedia & simpan data user ke Neon Postgres (kyc-db)
    const sql = await ensureTables();

    await sql`
      INSERT INTO user_kyc (nik, nama_lengkap, tanggal_lahir, ktp_url, selfie_url)
      VALUES (${nik}, ${namaLengkap}, ${tanggalLahir}, ${ktpBlob.url}, ${selfieBlob.url})
      ON CONFLICT (nik) DO UPDATE SET
        nama_lengkap = EXCLUDED.nama_lengkap,
        tanggal_lahir = EXCLUDED.tanggal_lahir,
        ktp_url = EXCLUDED.ktp_url,
        selfie_url = EXCLUDED.selfie_url,
        updated_at = CURRENT_TIMESTAMP;
    `;

    const durationMs = Date.now() - startedAt;

    await logActivity({
      requestId,
      eventType: "KYC_SUBMIT_SUCCESS",
      level: "INFO",
      source: "SERVER",
      path: "/api/kyc",
      ipAddress,
      userAgent,
      metadata: {
        nikMasked: maskNik(nik),
        namaLengkap,
        durationMs,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Data KYC berhasil disimpan dan sedang diverifikasi.",
      requestId,
    });
  } catch (error: unknown) {
    const durationMs = Date.now() - startedAt;
    const errorMessage =
      error instanceof Error ? error.message : String(error);

    await logActivity({
      requestId,
      eventType: "KYC_SUBMIT_ERROR",
      level: "ERROR",
      source: "SERVER",
      path: "/api/kyc",
      ipAddress,
      userAgent,
      metadata: {
        error: errorMessage,
        durationMs,
      },
    });

    return NextResponse.json(
      {
        error: `Terjadi kesalahan saat menyimpan data ke server: ${errorMessage}`,
        requestId,
      },
      { status: 500 }
    );
  }
}

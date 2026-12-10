import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { neon } from "@neondatabase/serverless";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const nik = formData.get("nik") as string;
    const namaLengkap = formData.get("nama_lengkap") as string;
    const tanggalLahir = formData.get("tanggal_lahir") as string;
    const ktpFile = formData.get("ktp_file") as File | null;
    const selfieFile = formData.get("selfie_file") as File | null;

    if (!nik || !namaLengkap || !tanggalLahir || !ktpFile || !selfieFile) {
      return NextResponse.json(
        { error: "Semua field dan dokumen wajib diisi." },
        { status: 400 }
      );
    }

    // 1. Upload foto KTP & Selfie ke Vercel Blob (Private)
    const ktpBlob = await put(`kyc/${nik}-ktp-${Date.now()}.jpg`, ktpFile, {
      access: "private",
    });

    const selfieBlob = await put(
      `kyc/${nik}-selfie-${Date.now()}.jpg`,
      selfieFile,
      { access: "private" }
    );

    // 2. Koneksi ke Neon Postgres
    const dbUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!dbUrl) {
      throw new Error("DATABASE_URL belum dikonfigurasi.");
    }
    const sql = neon(dbUrl);

    // 3. Buat tabel otomatis jika belum ada
    await sql`
      CREATE TABLE IF NOT EXISTS user_kyc (
        id SERIAL PRIMARY KEY,
        nik VARCHAR(16) UNIQUE NOT NULL,
        nama_lengkap VARCHAR(255) NOT NULL,
        tanggal_lahir DATE NOT NULL,
        ktp_url TEXT NOT NULL,
        selfie_url TEXT NOT NULL,
        status VARCHAR(50) DEFAULT 'PENDING',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    // 4. Simpan data user
    await sql`
      INSERT INTO user_kyc (nik, nama_lengkap, tanggal_lahir, ktp_url, selfie_url)
      VALUES (${nik}, ${namaLengkap}, ${tanggalLahir}, ${ktpBlob.url}, ${selfieBlob.url})
      ON CONFLICT (nik) DO UPDATE SET
        nama_lengkap = EXCLUDED.nama_lengkap,
        tanggal_lahir = EXCLUDED.tanggal_lahir,
        ktp_url = EXCLUDED.ktp_url,
        selfie_url = EXCLUDED.selfie_url;
    `;

    return NextResponse.json({
      success: true,
      message: "Data KYC berhasil disimpan.",
    });
  } catch (error: unknown) {
    console.error("KYC Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan data ke server." },
      { status: 500 }
    );
  }
}

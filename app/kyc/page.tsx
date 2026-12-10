"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Loader2,
  Activity,
} from "lucide-react";
import { trackClientActivity } from "@/lib/client-logger";

async function compressImage(
  file: File,
  maxDimension = 1400,
  quality = 0.8
): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 1.2 * 1024 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const ratio = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(
            new File([blob], `${baseName}.jpg`, {
              type: "image/jpeg",
              lastModified: Date.now(),
            })
          );
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export default function KycPage() {
  const [nik, setNik] = useState("");
  const [namaLengkap, setNamaLengkap] = useState("");
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);

  const ktpInputRef = useRef<HTMLInputElement | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  useEffect(() => {
    trackClientActivity("PAGE_VIEW", { pageName: "kyc_form" });
  }, []);

  const handleFileChange = (
    kind: "ktp" | "selfie",
    file: File | null
  ) => {
    if (kind === "ktp") setKtpFile(file);
    else setSelfieFile(file);

    if (file) {
      trackClientActivity("KYC_FILE_SELECTED", {
        kind,
        fileName: file.name,
        fileType: file.type,
        fileSizeKB: Math.round(file.size / 1024),
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: null, message: "" });

    if (nik.length !== 16 || !/^\d+$/.test(nik)) {
      trackClientActivity(
        "KYC_CLIENT_VALIDATION_FAILED",
        { reason: "invalid_nik_length", nikLength: nik.length },
        "WARN"
      );
      setStatus({
        type: "error",
        message: "NIK harus terdiri dari 16 digit angka.",
      });
      return;
    }

    if (!ktpFile || !selfieFile) {
      trackClientActivity(
        "KYC_CLIENT_VALIDATION_FAILED",
        {
          reason: "missing_files",
          hasKtp: Boolean(ktpFile),
          hasSelfie: Boolean(selfieFile),
        },
        "WARN"
      );
      setStatus({
        type: "error",
        message: "Mohon unggah foto e-KTP dan foto selfie KYC.",
      });
      return;
    }

    setLoading(true);
    try {
      // Kompres gambar agar aman dari batas 4.5MB Vercel Serverless Function
      const compressedKtp = await compressImage(ktpFile);
      const compressedSelfie = await compressImage(selfieFile);

      const totalBytes = compressedKtp.size + compressedSelfie.size;
      if (totalBytes > 4 * 1024 * 1024) {
        throw new Error(
          "Total ukuran file terlalu besar (maksimal 4MB setelah kompresi). Gunakan foto dengan resolusi lebih kecil."
        );
      }

      trackClientActivity("KYC_SUBMIT_START", {
        ktpSizeKB: Math.round(compressedKtp.size / 1024),
        selfieSizeKB: Math.round(compressedSelfie.size / 1024),
      });

      const formData = new FormData();
      formData.append("nik", nik);
      formData.append("nama_lengkap", namaLengkap.trim());
      formData.append("tanggal_lahir", tanggalLahir);
      formData.append("ktp_file", compressedKtp);
      formData.append("selfie_file", compressedSelfie);

      const res = await fetch("/api/kyc", {
        method: "POST",
        body: formData,
      });

      const rawText = await res.text();
      let data: { error?: string; message?: string; requestId?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {
          error:
            res.status === 413
              ? "Ukuran file terlalu besar untuk server Vercel (HTTP 413)."
              : `Respon server tidak valid (HTTP ${res.status}).`,
        };
      }

      if (!res.ok) {
        throw new Error(data.error || `Gagal menyimpan data (HTTP ${res.status}).`);
      }

      trackClientActivity("KYC_SUBMIT_SUCCESS", {
        requestId: data.requestId || null,
      });

      setStatus({
        type: "success",
        message:
          data.message ||
          "Data KYC berhasil disimpan dan sedang diverifikasi!",
      });
      setNik("");
      setNamaLengkap("");
      setTanggalLahir("");
      setKtpFile(null);
      setSelfieFile(null);
      if (ktpInputRef.current) ktpInputRef.current.value = "";
      if (selfieInputRef.current) selfieInputRef.current.value = "";
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan yang tidak diketahui.";
      trackClientActivity("KYC_SUBMIT_ERROR", { error: message }, "ERROR");
      setStatus({ type: "error", message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fdfbf7] via-[#f8fafc] to-[#eef2ff] py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1e2f6f] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
          </Link>
          <Link
            href="/logs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#1e2f6f]"
          >
            <Activity className="w-4 h-4" /> Log Aktivitas
          </Link>
        </div>

        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-8">
          <h1 className="text-2xl font-extrabold text-[#1e2f6f]">
            Verifikasi Identitas Wajib Pajak (KYC)
          </h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Lengkapi data kependudukan dan unggah dokumen KTP Anda secara akurat.
            Foto berukuran besar akan dikompres otomatis sebelum diunggah.
          </p>

          {status.type && (
            <div
              className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm font-medium ${
                status.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
            >
              {status.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Input NIK */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                NIK (Nomor Induk Kependudukan)
              </label>
              <input
                type="text"
                maxLength={16}
                required
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))}
                placeholder="Masukkan 16 digit NIK"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#2e3b87] focus:border-transparent outline-none transition"
              />
            </div>

            {/* Input Nama Lengkap */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Nama Lengkap (Sesuai KTP)
              </label>
              <input
                type="text"
                required
                value={namaLengkap}
                onChange={(e) => setNamaLengkap(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#2e3b87] focus:border-transparent outline-none transition"
              />
            </div>

            {/* Input Tanggal Lahir */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Tanggal Lahir
              </label>
              <input
                type="date"
                required
                value={tanggalLahir}
                onChange={(e) => setTanggalLahir(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#2e3b87] focus:border-transparent outline-none transition"
              />
            </div>

            {/* Upload Foto KTP */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Unggah Foto e-KTP
              </label>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition">
                <Upload className="w-6 h-6 text-slate-400 mb-2" />
                <span className="text-sm text-slate-600 font-medium px-4 text-center">
                  {ktpFile
                    ? `${ktpFile.name} (${Math.round(ktpFile.size / 1024)} KB)`
                    : "Pilih file foto e-KTP (JPG/PNG)"}
                </span>
                <input
                  ref={ktpInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileChange("ktp", e.target.files?.[0] || null)
                  }
                />
              </label>
            </div>

            {/* Upload Foto Selfie KYC */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Unggah Foto Selfie Memegang e-KTP (KYC)
              </label>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition">
                <Upload className="w-6 h-6 text-slate-400 mb-2" />
                <span className="text-sm text-slate-600 font-medium px-4 text-center">
                  {selfieFile
                    ? `${selfieFile.name} (${Math.round(
                        selfieFile.size / 1024
                      )} KB)`
                    : "Pilih file foto selfie + e-KTP (JPG/PNG)"}
                </span>
                <input
                  ref={selfieInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileChange("selfie", e.target.files?.[0] || null)
                  }
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#2e3b87] hover:bg-[#1e2863] disabled:opacity-60 text-white font-semibold shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 transition"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {loading ? "Mengompres & Menyimpan Data..." : "Kirim & Simpan Data KYC"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

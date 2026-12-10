# Portal Layanan Pajak & KYC (Next.js + Vercel + Activity Logs)

Aplikasi web layanan pajak dengan halaman keamanan, formulir verifikasi identitas (KYC: NIK, Nama Lengkap, Tanggal Lahir, Upload Foto e-KTP & Selfie), dan sistem **logging semua aktivitas** (Client, Server, Middleware) yang siap jalan di **Vercel**.

## Perbaikan Utama untuk Vercel
1. **Kompresi Gambar Otomatis di Client (`app/kyc/page.tsx`)**: Mencegah error `413 FUNCTION_PAYLOAD_TOO_LARGE` akibat batas body 4.5 MB pada Vercel Serverless Function.
2. **Konfigurasi Serverless Eksplisit (`runtime = "nodejs"`, `dynamic = "force-dynamic"`, `maxDuration = 60`)** di semua API route.
3. **Deteksi Environment Variable Fleksibel**: Mendukung `DATABASE_URL`, `POSTGRES_URL`, maupun `POSTGRES_PRISMA_URL` dari integrasi Vercel Storage/Neon.
4. **Upload Vercel Blob Lebih Stabil**: Menggunakan `Buffer` dengan `contentType` dinamis dan `addRandomSuffix: true`.
5. **Health Check (`/api/health`) & Error Handling Aman**: Menampilkan pesan error spesifik jika env variable Vercel belum terhubung dan aman terhadap respons non-JSON.

## Sistem Logging Semua Aktivitas
- **Middleware (`middleware.ts`)**: Mencatat setiap HTTP request (method, path, IP, country, user-agent, `x-request-id`) ke Vercel Runtime Logs.
- **Server & Client Logger (`lib/logger.ts`, `lib/client-logger.ts`, `app/api/logs/route.ts`)**: Mencatat aktivitas page view, pemilihan file, validasi gagal, mulai/sukses/error submit KYC, upload Blob, dan health check ke **Vercel Runtime Logs (JSON)** sekaligus menyimpannya ke tabel `activity_logs` di Neon Postgres.
- **Dashboard Log (`/logs`)**: Halaman monitoring untuk melihat status koneksi Neon Postgres, Vercel Blob, serta daftar seluruh log aktivitas dengan filter Level & Source.

## Cara Deploy ke Vercel
1. Ekstrak folder ini lalu jalankan:
   ```bash
   npm install
   npx vercel
   ```
2. Masuk ke Dashboard proyek di [vercel.com](https://vercel.com) -> tab **Storage**:
   - Buat **Blob Store** dan hubungkan ke proyek (`BLOB_READ_WRITE_TOKEN`).
   - Buat **Neon Postgres** dari Marketplace dan hubungkan ke proyek (`DATABASE_URL` / `POSTGRES_URL`).
3. Deploy ulang ke production agar environment variables aktif:
   ```bash
   npx vercel --prod
   ```
4. Buka `/api/health` atau `/logs` untuk memastikan koneksi Database dan Blob sudah hijau.

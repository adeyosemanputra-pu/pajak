# Portal Layanan Pajak & KYC (Next.js + Vercel)

Aplikasi web layanan pajak dengan halaman keamanan dan formulir verifikasi identitas (KYC: NIK, Nama Lengkap, Tanggal Lahir, Upload Foto e-KTP & Selfie) yang siap di-deploy ke **Vercel**.

## Cara Menjalankan di Lokal
1. Ekstrak file ZIP ini dan buka terminal di dalam folder `portal-pajak-kyc`.
2. Install dependensi:
   ```bash
   npm install
   ```
3. Jalankan server lokal:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000`.

## Cara Deploy ke Vercel
1. Jalankan perintah berikut di terminal:
   ```bash
   npx vercel
   ```
2. Masuk ke Dashboard proyek di [vercel.com](https://vercel.com) -> tab **Storage**:
   - Buat **Blob Store** (untuk menyimpan foto KTP & Selfie) dan hubungkan ke proyek.
   - Buat database **Neon Postgres** dari Marketplace dan hubungkan ke proyek.
3. Deploy ulang ke production agar environment variable (`DATABASE_URL` dan `BLOB_READ_WRITE_TOKEN`) aktif:
   ```bash
   npx vercel --prod
   ```

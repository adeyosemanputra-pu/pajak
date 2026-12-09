import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Portal Layanan Pajak - Verifikasi KYC",
  description: "Portal layanan pajak dan verifikasi identitas wajib pajak (KYC).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}

import { neon } from "@neondatabase/serverless";

export function getDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    undefined
  );
}

export function getDb() {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "Database belum dikonfigurasi. Pastikan DATABASE_URL atau POSTGRES_URL sudah diset di Vercel Environment Variables."
    );
  }
  return neon(url);
}

export async function ensureTables() {
  const sql = getDb();

  await sql`
    CREATE TABLE IF NOT EXISTS user_kyc (
      id SERIAL PRIMARY KEY,
      nik VARCHAR(16) UNIQUE NOT NULL,
      nama_lengkap VARCHAR(255) NOT NULL,
      tanggal_lahir DATE NOT NULL,
      ktp_url TEXT NOT NULL,
      selfie_url TEXT NOT NULL,
      status VARCHAR(50) DEFAULT 'PENDING',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id SERIAL PRIMARY KEY,
      request_id VARCHAR(64),
      event_type VARCHAR(100) NOT NULL,
      level VARCHAR(20) NOT NULL DEFAULT 'INFO',
      source VARCHAR(20) NOT NULL DEFAULT 'SERVER',
      path TEXT,
      ip_address VARCHAR(64),
      user_agent TEXT,
      metadata JSONB DEFAULT '{}'::jsonb,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  return sql;
}

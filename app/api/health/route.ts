import { NextResponse } from "next/server";
import { getDatabaseUrl, getDb } from "@/lib/db";
import { getClientMeta, logActivity } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ipAddress, userAgent, requestId } = getClientMeta(request);
  const hasDbUrl = Boolean(getDatabaseUrl());
  const hasBlobToken = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  let dbConnected = false;
  let dbError: string | null = null;

  if (hasDbUrl) {
    try {
      const sql = getDb();
      await sql`SELECT 1 AS ok;`;
      dbConnected = true;
    } catch (err: unknown) {
      dbError = err instanceof Error ? err.message : String(err);
    }
  } else {
    dbError = "DATABASE_URL / POSTGRES_URL belum diset.";
  }

  const healthy = hasDbUrl && dbConnected && hasBlobToken;

  await logActivity({
    requestId,
    eventType: "HEALTH_CHECK",
    level: healthy ? "INFO" : "WARN",
    source: "SERVER",
    path: "/api/health",
    ipAddress,
    userAgent,
    metadata: { hasDbUrl, dbConnected, hasBlobToken, dbError },
  });

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      checks: {
        databaseEnv: hasDbUrl,
        databaseConnection: dbConnected,
        databaseError: dbError,
        blobToken: hasBlobToken,
      },
    },
    { status: healthy ? 200 : 503 }
  );
}

import { ensureTables, getDatabaseUrl } from "./db";

export type LogLevel = "INFO" | "WARN" | "ERROR";
export type LogSource = "SERVER" | "CLIENT";

export interface ActivityLogInput {
  requestId?: string;
  eventType: string;
  level?: LogLevel;
  source?: LogSource;
  path?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}

export function getClientMeta(request: Request) {
  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";
  const requestId = request.headers.get("x-request-id") || crypto.randomUUID();
  return { ipAddress, userAgent, requestId };
}

export function maskNik(nik: string): string {
  if (!nik || nik.length < 8) return "***";
  return `${nik.slice(0, 4)}********${nik.slice(-4)}`;
}

export async function logActivity(input: ActivityLogInput): Promise<void> {
  const level = input.level || "INFO";
  const source = input.source || "SERVER";
  const payload = {
    timestamp: new Date().toISOString(),
    requestId: input.requestId || "none",
    level,
    source,
    eventType: input.eventType,
    path: input.path || "",
    ipAddress: input.ipAddress || "unknown",
    userAgent: input.userAgent || "unknown",
    metadata: input.metadata || {},
  };

  // 1. Selalu cetak ke Vercel Runtime Logs (JSON terstruktur)
  const serialized = JSON.stringify(payload);
  if (level === "ERROR") {
    console.error(serialized);
  } else if (level === "WARN") {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }

  // 2. Simpan ke tabel activity_logs di Neon Postgres (jika DB tersedia)
  if (!getDatabaseUrl()) {
    return;
  }

  try {
    const sql = await ensureTables();
    await sql`
      INSERT INTO activity_logs (
        request_id,
        event_type,
        level,
        source,
        path,
        ip_address,
        user_agent,
        metadata
      )
      VALUES (
        ${payload.requestId},
        ${payload.eventType},
        ${payload.level},
        ${payload.source},
        ${payload.path},
        ${payload.ipAddress},
        ${payload.userAgent},
        ${JSON.stringify(payload.metadata)}::jsonb
      );
    `;
  } catch (dbErr) {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "ERROR",
        source: "SERVER",
        eventType: "ACTIVITY_LOG_DB_WRITE_FAILED",
        error: dbErr instanceof Error ? dbErr.message : String(dbErr),
      })
    );
  }
}

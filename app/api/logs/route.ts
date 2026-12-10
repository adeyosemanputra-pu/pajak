import { NextResponse } from "next/server";
import { ensureTables, getDatabaseUrl } from "@/lib/db";
import { getClientMeta, logActivity, LogLevel } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { ipAddress, userAgent, requestId } = getClientMeta(request);

  try {
    const body = await request.json();
    const eventType = String(body.eventType || "CLIENT_EVENT").slice(0, 100);
    const rawLevel = String(body.level || "INFO").toUpperCase();
    const level: LogLevel =
      rawLevel === "WARN" || rawLevel === "ERROR" ? rawLevel : "INFO";
    const path = String(body.path || "/").slice(0, 255);
    const metadata =
      body.metadata && typeof body.metadata === "object" ? body.metadata : {};

    await logActivity({
      requestId,
      eventType,
      level,
      source: "CLIENT",
      path,
      ipAddress,
      userAgent,
      metadata,
    });

    return NextResponse.json({ ok: true, requestId });
  } catch (error: unknown) {
    console.error("Failed to parse client log:", error);
    return NextResponse.json(
      { ok: false, error: "Payload log tidak valid." },
      { status: 400 }
    );
  }
}

export async function GET(request: Request) {
  try {
    if (!getDatabaseUrl()) {
      return NextResponse.json({
        ok: false,
        configured: false,
        logs: [],
        error:
          "DATABASE_URL / POSTGRES_URL belum dikonfigurasi. Log saat ini hanya tampil di Vercel Runtime Logs.",
      });
    }

    const { searchParams } = new URL(request.url);
    const level = searchParams.get("level")?.toUpperCase();
    const source = searchParams.get("source")?.toUpperCase();
    const limitParam = Number(searchParams.get("limit") || 100);
    const limit = Math.min(Math.max(limitParam, 1), 200);

    const sql = await ensureTables();

    let rows;
    if (level && source) {
      rows = await sql`
        SELECT id, request_id, event_type, level, source, path, ip_address, user_agent, metadata, created_at
        FROM activity_logs
        WHERE level = ${level} AND source = ${source}
        ORDER BY created_at DESC
        LIMIT ${limit};
      `;
    } else if (level) {
      rows = await sql`
        SELECT id, request_id, event_type, level, source, path, ip_address, user_agent, metadata, created_at
        FROM activity_logs
        WHERE level = ${level}
        ORDER BY created_at DESC
        LIMIT ${limit};
      `;
    } else if (source) {
      rows = await sql`
        SELECT id, request_id, event_type, level, source, path, ip_address, user_agent, metadata, created_at
        FROM activity_logs
        WHERE source = ${source}
        ORDER BY created_at DESC
        LIMIT ${limit};
      `;
    } else {
      rows = await sql`
        SELECT id, request_id, event_type, level, source, path, ip_address, user_agent, metadata, created_at
        FROM activity_logs
        ORDER BY created_at DESC
        LIMIT ${limit};
      `;
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      count: rows.length,
      logs: rows,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { ok: false, configured: true, logs: [], error: message },
      { status: 500 }
    );
  }
}

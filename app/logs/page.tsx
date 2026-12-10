"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Database,
  HardDrive,
} from "lucide-react";

interface ActivityLog {
  id: number;
  request_id: string | null;
  event_type: string;
  level: "INFO" | "WARN" | "ERROR";
  source: "CLIENT" | "SERVER";
  path: string | null;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

interface HealthStatus {
  status: string;
  checks: {
    databaseEnv: boolean;
    databaseConnection: boolean;
    databaseError: string | null;
    blobToken: boolean;
    blobAccess?: string;
    blobEnvSource?: string;
  };
}

export default function LogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [levelFilter, setLevelFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (levelFilter) params.set("level", levelFilter);
      if (sourceFilter) params.set("source", sourceFilter);
      params.set("limit", "100");

      const [logsRes, healthRes] = await Promise.all([
        fetch(`/api/logs?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/health", { cache: "no-store" }),
      ]);

      const logsData = await logsRes.json();
      const healthData = await healthRes.json();

      setHealth(healthData);
      if (!logsData.ok) {
        setError(logsData.error || "Gagal memuat log aktivitas.");
        setLogs([]);
      } else {
        setLogs(logsData.logs || []);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, [levelFilter, sourceFilter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fdfbf7] via-[#f8fafc] to-[#eef2ff] py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1e2f6f] hover:underline mb-2"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
            </Link>
            <h1 className="text-2xl font-extrabold text-[#1e2f6f]">
              Monitoring &amp; Log Semua Aktivitas
            </h1>
            <p className="text-sm text-slate-500">
              Menampilkan aktivitas client &amp; server yang tersimpan di Neon
              Postgres (serta otomatis tercetak di Vercel Runtime Logs).
            </p>
          </div>

          <button
            type="button"
            onClick={fetchAll}
            disabled={loading}
            className="inline-flex items-center gap-2 bg-[#2e3b87] hover:bg-[#1e2863] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-sm transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Status Integrasi Vercel */}
        {health && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center gap-3">
              <Database className="w-5 h-5 text-[#2e3b87] shrink-0" />
              <div className="flex-1">
                <div className="text-sm font-bold text-slate-800">
                  Neon Postgres Database (kyc-db)
                </div>
                <div className="text-xs text-slate-500">
                  {health.checks.databaseConnection
                    ? "Terhubung & siap menyimpan data KYC + Log"
                    : health.checks.databaseError || "Belum terhubung"}
                </div>
              </div>
              {health.checks.databaseConnection ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              )}
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center gap-3">
              <HardDrive className="w-5 h-5 text-[#2e3b87] shrink-0" />
              <div className="flex-1">
                <div className="text-sm font-bold text-slate-800">
                  Vercel Blob Storage (KYC_BLOB2)
                </div>
                <div className="text-xs text-slate-500">
                  {health.checks.blobToken
                    ? `Aktif (${health.checks.blobEnvSource} • Mode: ${
                        health.checks.blobAccess || "private"
                      })`
                    : "Kredensial Blob belum terbaca — lakukan Redeploy di Vercel"}
                </div>
              </div>
              {health.checks.blobToken ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              )}
            </div>
          </div>
        )}

        {/* Filter */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Level:</label>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white"
            >
              <option value="">Semua</option>
              <option value="INFO">INFO</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Source:</label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white"
            >
              <option value="">Semua</option>
              <option value="CLIENT">CLIENT</option>
              <option value="SERVER">SERVER</option>
            </select>
          </div>

          <span className="text-xs text-slate-400 ml-auto">
            Menampilkan {logs.length} log terbaru
          </span>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            {error}
          </div>
        )}

        {/* Tabel Log */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Level</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Path / IP</th>
                <th className="py-3 px-4">Detail Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Memuat log aktivitas...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Belum ada aktivitas tercatat.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">
                      {new Date(log.created_at).toLocaleString("id-ID")}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                          log.level === "ERROR"
                            ? "bg-rose-100 text-rose-700"
                            : log.level === "WARN"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {log.level}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold">
                        {log.source}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1e2f6f]">
                      {log.event_type}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <div className="font-mono">{log.path || "-"}</div>
                      <div className="text-slate-400">{log.ip_address || "-"}</div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-600 max-w-md break-all">
                      {log.metadata && Object.keys(log.metadata).length > 0
                        ? JSON.stringify(log.metadata)
                        : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

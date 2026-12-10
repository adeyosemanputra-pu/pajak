"use client";

export type ClientLogLevel = "INFO" | "WARN" | "ERROR";

export function trackClientActivity(
  eventType: string,
  metadata: Record<string, unknown> = {},
  level: ClientLogLevel = "INFO"
) {
  if (typeof window === "undefined") return;

  const body = JSON.stringify({
    eventType,
    level,
    path: window.location.pathname,
    metadata: {
      ...metadata,
      screen: `${window.innerWidth}x${window.innerHeight}`,
      clientTimestamp: new Date().toISOString(),
    },
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/logs", blob);
    } else {
      fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Jangan biarkan error tracking mengganggu UX
  }
}

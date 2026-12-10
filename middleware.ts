import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const requestId = crypto.randomUUID();
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";
  const country = request.headers.get("x-vercel-ip-country") || "local";

  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "INFO",
      source: "MIDDLEWARE",
      event: "HTTP_REQUEST",
      requestId,
      method: request.method,
      path: request.nextUrl.pathname,
      query: request.nextUrl.search || undefined,
      ip,
      country,
      userAgent,
    })
  );

  const response = NextResponse.next();
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

// Shared response shape for the public JSON routes under /api/agent/.
import { NextResponse } from "next/server";

export const PUBLIC_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
} as const;

export function publicJson(body: unknown, status = 200, contentType = "application/json") {
  return new NextResponse(JSON.stringify(body), {
    status,
    headers: { ...PUBLIC_HEADERS, "Content-Type": contentType },
  });
}

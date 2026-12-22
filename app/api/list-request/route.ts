// The site's one live endpoint: a listing request becomes one email to the
// owner. Nothing is stored. Needs RESEND_API_KEY.
import { NextResponse } from "next/server";
import { ADMIN, SITE } from "@/lib/config/site";
import { parseListingRequest, requestEmail } from "@/lib/listing-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Crude limit, per server instance: 5 sends per address in 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function tooMany(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return true;
  hits.set(ip, [...recent, now]);
  return false;
}

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 10_000) return fail(413, "That is too long.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "Nothing to send.");
  }

  const parsed = parseListingRequest(body);
  if (!parsed.ok) return fail(400, parsed.error);
  if (parsed.bot) return NextResponse.json({ ok: true }); // dropped, and the bot is not told

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return fail(429, "Too many requests. Try again in a few minutes.");

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("[list-request] RESEND_API_KEY is not set");
    return fail(503, "The form is not working right now.");
  }

  try {
    // Awaited: the function stops when the response is sent.
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: SITE.fromEmail,
        to: [...ADMIN.emails],
        reply_to: parsed.request.email,
        ...requestEmail(parsed.request),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[list-request] Resend refused the email:", res.status);
      return fail(503, "The form is not working right now.");
    }
  } catch (error) {
    console.error("[list-request] send failed:", error instanceof Error ? error.message : error);
    return fail(503, "The form is not working right now.");
  }

  return NextResponse.json({ ok: true });
}

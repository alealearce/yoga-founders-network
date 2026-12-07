import { NextResponse } from 'next/server';

// Deep health check — validates the real dependencies a signup/profile flow
// needs, not just that the homepage loads. Consumed by the arce.ca admin
// "Site Health" tab via the daily health-check runner. Public + read-only:
// it returns only ok/fail booleans, never secret values. Results are cached
// per warm instance for 60s so repeated hits can't hammer our upstream keys.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const SITE_ID = 'yoga';
const CACHE_TTL_MS = 60_000;

type Status = 'ok' | 'fail' | 'skipped';

// Module-level cache survives across requests on a warm serverless instance.
let cache: { at: number; payload: Record<string, unknown>; httpStatus: number } | null = null;

// Supabase reachable AND our anon key is accepted: a real (RLS-safe) read of the
// profiles table, which every project has. 200 = up + key valid; 401 = bad/rotated
// key; network error = project unreachable. (The bare /rest/v1/ root 401s for the
// anon role, so it can't be used here.)
async function checkDatabase(): Promise<Status> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return 'fail';
  try {
    const res = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(6000),
    });
    return res.ok ? 'ok' : 'fail';
  } catch {
    return 'fail';
  }
}

// Resend key is present AND actually authenticates (catches revoked/typo'd keys
// — the class of failure behind the "never received the confirmation email"
// report). GET /domains is a cheap read-only call.
async function checkResend(): Promise<Status> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return 'fail';
  try {
    const res = await fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) return 'ok';
    // A restricted send-only key (name: restricted_api_key) can't read /domains
    // but CAN send email — that's healthy. Only a genuinely invalid key
    // (validation_error / "API key is invalid") is a real failure.
    if (res.status === 401) {
      const body = await res.text();
      if (body.includes('restricted_api_key')) return 'ok';
    }
    return 'fail';
  } catch {
    return 'fail';
  }
}

// Anthropic key present AND still accepted. Anthropic disables a key it thinks
// leaked without asking (it did on 2026-10-22), and a presence-only check kept
// reporting 'ok'. GET /v1/models costs no tokens and answers 401 for a dead key.
// Only a rejected key fails: a 429, 5xx or timeout is Anthropic's side, not the
// key, so it reports 'skipped' instead of paging. Can't see exhausted credits.
async function checkAnthropic(): Promise<Status> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return 'fail';
  try {
    const res = await fetch('https://api.anthropic.com/v1/models?limit=1', {
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) return 'ok';
    return res.status === 401 || res.status === 403 ? 'fail' : 'skipped';
  } catch {
    return 'skipped';
  }
}

// The daily-blog cron publishes one post a day (18:07 UTC). If the newest
// published post is older than 36h, today's run failed — this catches a
// silently dead blog (invalid Anthropic key, exhausted credits, retired
// model id), which presence-only env checks cannot see.
const BLOG_MAX_AGE_MS = 36 * 60 * 60 * 1000;

async function checkBlogFresh(): Promise<Status> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return 'fail';
  try {
    const res = await fetch(
      `${url}/rest/v1/blog_posts?select=published_at&is_published=eq.true&order=published_at.desc&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return 'fail';
    const rows: { published_at: string }[] = await res.json();
    if (!rows.length) return 'fail';
    return Date.now() - new Date(rows[0].published_at).getTime() < BLOG_MAX_AGE_MS ? 'ok' : 'fail';
  } catch {
    return 'fail';
  }
}

// The daily-social cron (16:00 UTC, showcase carousels) publishes partially
// rather than stalling: a dead Blotato account fails its platform every day
// while the rest keep posting (fb/linkedin/threads/bluesky failed silently
// Jul 22–30 2026 this way — "Account not found"). Two signatures, both read
// from social_posts:
//  - per CONFIGURED platform: rows in the last 3 days are failure-only →
//    that account is dead (2+ fails and 0 publishes; one-off flakes pass).
//    Only platforms currently enabled by env are judged, so dropping a dead
//    platform's env vars clears its alarm without waiting out the window.
//  - overall: no published showcase row in 60h AND a never-featured listing is
//    waiting → the cron itself is dead. Each listing is showcased once, ever
//    (2026-08-28), so an empty queue makes a quiet cron 'skipped', not 'fail'.
import { configuredPlatforms } from '@/lib/social/blotato';

const SOCIAL_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const SHOWCASE_MAX_AGE_MS = 60 * 60 * 60 * 1000;

// A never-featured approved listing with a usable image exists — i.e. the
// showcase cron has work queued. Mirrors pickListing in admin/daily-social.
async function showcaseQueueHasWork(url: string, key: string): Promise<boolean> {
  const res = await fetch(
    `${url}/rest/v1/listings?select=images,logo_url&status=eq.approved&last_featured_at=is.null&limit=100`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(6000) },
  );
  if (!res.ok) return true; // can't tell — assume work so a real stall still alarms
  const rows: { images: string[] | null; logo_url: string | null }[] = await res.json();
  return rows.some((l) => (l.images && l.images.length > 0) || l.logo_url);
}

async function checkSocialFresh(): Promise<Status> {
  // Social posting paused 2026-12-06 (lib/social/blotato.ts PAUSED): nothing to judge.
  if (configuredPlatforms().length === 0) return 'skipped';
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return 'fail';
  try {
    const since = new Date(Date.now() - SOCIAL_WINDOW_MS).toISOString();
    const res = await fetch(
      `${url}/rest/v1/social_posts?select=kind,platform,status,created_at&created_at=gte.${since}&order=created_at.desc&limit=200`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(6000) },
    );
    if (!res.ok) return 'fail';
    const rows: { kind: string; platform: string; status: string; created_at: string }[] =
      await res.json();

    const newestShowcase = rows.find((r) => r.kind === 'showcase' && r.status === 'published');
    const stale =
      !newestShowcase ||
      Date.now() - new Date(newestShowcase.created_at).getTime() > SHOWCASE_MAX_AGE_MS;
    if (stale) return (await showcaseQueueHasWork(url, key)) ? 'fail' : 'skipped';

    const enabled = new Set<string>(configuredPlatforms());
    const byPlatform = new Map<string, { published: number; failed: number }>();
    for (const r of rows) {
      if (!enabled.has(r.platform)) continue;
      const entry = byPlatform.get(r.platform) ?? { published: 0, failed: 0 };
      if (r.status === 'published') entry.published++;
      if (r.status === 'failed') entry.failed++;
      byPlatform.set(r.platform, entry);
    }
    for (const { published, failed } of Array.from(byPlatform.values())) {
      if (failed >= 2 && published === 0) return 'fail';
    }
    return 'ok';
  } catch {
    return 'fail';
  }
}

export async function GET() {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return NextResponse.json({ ...cache.payload, cached: true }, { status: cache.httpStatus });
  }

  const [database, resend, anthropic, blog, social] = await Promise.all([
    checkDatabase(),
    checkResend(),
    checkAnthropic(),
    checkBlogFresh(),
    checkSocialFresh(),
  ]);

  const checks: Record<string, Status> = {
    database,
    resend,
    anthropic,
    blog,
    social,
    siteUrl: /^https:\/\//.test(process.env.NEXT_PUBLIC_SITE_URL ?? '') ? 'ok' : 'fail',
    // 'skipped' when the site doesn't use Stripe (e.g. no key configured yet).
    stripe: process.env.STRIPE_SECRET_KEY ? 'ok' : 'skipped',
  };

  const failed = Object.entries(checks).filter(([, s]) => s === 'fail').map(([k]) => k);
  const ok = failed.length === 0;
  const httpStatus = ok ? 200 : 503;
  // The body names the failed checks but monitors throw it away; the log keeps it.
  if (!ok) console.error('[health] failed checks:', failed.join(', '));

  const payload = {
    status: ok ? 'ok' : 'error', // legacy field kept for any existing consumer
    ok,
    site: SITE_ID,
    ts: new Date().toISOString(),
    checks,
    failed,
  };

  cache = { at: Date.now(), payload, httpStatus };
  return NextResponse.json(payload, { status: httpStatus });
}

import { NextResponse } from 'next/server';
import { allListings } from '@/lib/data/listings';
import { postCount } from '@/lib/data/posts';
import { CITY_GUIDES } from '@/lib/cityGuides';
import { emailConfigured } from '../list-request/config';

// Health check for a site with no database (since 2026-12). It proves the
// content shipped with the build, and in production that the listing request
// form has its email key. Read by the daily health-check runner and by
// ops/error-sweep/ship.py after each release.
export const dynamic = 'force-static';

export function GET() {
  const checks = {
    listings: allListings().length > 0 ? 'ok' : 'fail',
    journal: postCount() > 0 ? 'ok' : 'fail',
    guides: CITY_GUIDES.length > 0 ? 'ok' : 'fail',
    requestForm: emailConfigured() ? 'ok' : process.env.VERCEL_ENV === 'production' ? 'fail' : 'skipped',
  };
  const ok = !Object.values(checks).includes('fail');
  return NextResponse.json(
    { status: ok ? 'ok' : 'degraded', ok, site: 'yoga', ts: new Date().toISOString(), checks },
    { status: ok ? 200 : 503 },
  );
}

import { NextResponse } from 'next/server';
import { allListings } from '@/lib/data/listings';
import { postCount } from '@/lib/data/posts';

// Totals for the weekly growth report. The site has no database since 2026-12,
// so only the content counts are numbers; the rest stay in the payload as null
// so the report's columns keep lining up.
export const dynamic = 'force-static';

export function GET() {
  return NextResponse.json({
    site: 'yoga',
    ts: new Date().toISOString(),
    metrics: {
      profiles_total: null,
      listings_total: allListings().length,
      listings_verified: allListings().filter((l) => l.is_verified).length,
      leads_total: null,
      newsletter_subscribers: null,
      blog_posts_published: postCount(),
      reviews_total: null,
      social_posts_published: null,
    },
  });
}

import { SITE, LISTING_TYPES } from '@/lib/config/site';
import { FOR_AGENTS } from '@/lib/agent/llms';

const BASE = SITE.url;

const TYPE_PREFIXES: Record<string, string> = {
  studio:   '/yogastudio',
  teacher:  '/yogateacher',
  school:   '/yogaschool',
  retreat:  '/retreatcenter',
  product:  '/yogaproducts',
  workshop: '/yogaworkshops',
};

export const dynamic = 'force-static';

export async function GET() {
  const categoryLines = LISTING_TYPES.map(
    (t) => `- [${t.label}](${BASE}${TYPE_PREFIXES[t.id]}): ${t.label} listed on ${SITE.name}.`,
  ).join('\n');

  const body = `# ${SITE.name}

> ${SITE.description}

${SITE.name} is a global directory connecting practitioners with yoga studios, teachers, schools, retreat centers, products, and workshops. Every listing includes contact details, location, yoga styles taught, and (where supplied) photos.

## About

- [About ${SITE.name}](${BASE}/about): The yoga teachers behind the network, in their own words.
- [The Journal](${BASE}/community): Editorial articles and community stories.
- [Resources](${BASE}/resources): Guides and tools for yoga teachers and studio owners.

## Browse the Directory

${categoryLines}

## Search

- [Site Search](${BASE}/search?q=): Full-text search across all listings. Use \`?q={query}\`.

## For Yoga Founders

- [List Your Space](${BASE}/submit): Ask to have a studio, teaching practice, school, retreat, product, or workshop added. Requests are added by hand.

## API / Agent Access

A machine-readable index of all approved listings is available at [${BASE}/llms-full.txt](${BASE}/llms-full.txt). XML sitemap: [${BASE}/sitemap.xml](${BASE}/sitemap.xml).

For automated access requests or data partnerships, contact ${SITE.supportEmail}.

${FOR_AGENTS}

## Contact

- Email: ${SITE.supportEmail}
- Web: ${BASE}
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=86400',
    },
  });
}

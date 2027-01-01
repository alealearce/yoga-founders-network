import { SITE, LISTING_TYPES } from '@/lib/config/site';
import { allListings } from '@/lib/data/listings';
import { FOR_AGENTS } from '@/lib/agent/llms';

const BASE = SITE.url;
const MAX_PER_TYPE = 200;
const MAX_DESC_CHARS = 240;

const TYPE_PREFIXES: Record<string, string> = {
  studio:   '/yogastudio',
  teacher:  '/yogateacher',
  school:   '/yogaschool',
  retreat:  '/retreatcenter',
  product:  '/yogaproducts',
  workshop: '/yogaworkshops',
};

export const dynamic = 'force-static';

function trim(d: string | null): string {
  if (!d) return '';
  const s = d.replace(/\s+/g, ' ').trim();
  return s.length <= MAX_DESC_CHARS ? s : s.slice(0, MAX_DESC_CHARS - 1).trimEnd() + '…';
}

export async function GET() {
  const all = [...allListings()].sort(
    (a, b) =>
      Number(b.is_featured) - Number(a.is_featured) ||
      Number(b.is_verified) - Number(a.is_verified) ||
      a.name.localeCompare(b.name),
  );
  const byType: Record<string, typeof all> = {};
  for (const row of all) (byType[row.type] ??= []).push(row);
  const totalCount = all.length;

  const lines: string[] = [];
  lines.push(`# ${SITE.name} — Full Index`);
  lines.push('');
  lines.push(`> ${SITE.description}`);
  lines.push('');
  lines.push(
    `Machine-readable index of all approved listings on ${SITE.name}. Canonical pages: ${BASE}. Sitemap: ${BASE}/sitemap.xml.`,
  );
  lines.push('');
  lines.push(FOR_AGENTS);
  lines.push('');

  for (const t of LISTING_TYPES) {
    const rows = (byType[t.id] ?? []).slice(0, MAX_PER_TYPE);
    const prefix = TYPE_PREFIXES[t.id];
    lines.push(`## ${t.label}`);
    lines.push('');
    lines.push(`Category index: ${BASE}${prefix}.`);
    lines.push('');

    if (rows.length === 0) {
      lines.push('_No active listings yet._');
      lines.push('');
      continue;
    }

    for (const r of rows) {
      const url = `${BASE}${prefix}/${r.slug}`;
      const loc = [r.city, r.country].filter(Boolean).join(', ');
      const badges = [
        r.is_featured ? 'Featured' : null,
        r.is_verified ? 'Verified' : null,
      ].filter(Boolean).join(' · ');
      const styles = r.yoga_styles?.length ? r.yoga_styles.slice(0, 6).join(', ') : '';
      const meta = [loc, badges, styles && `Styles: ${styles}`].filter(Boolean).join(' — ');
      const desc = trim(r.description);
      const website = r.website ? ` (website: ${r.website})` : '';
      lines.push(`- **[${r.name}](${url})**${meta ? ` — ${meta}` : ''}${desc ? ` — ${desc}` : ''}${website}`);
    }

    const remaining = (byType[t.id]?.length ?? 0) - rows.length;
    if (remaining > 0) {
      lines.push('');
      lines.push(`_${remaining} more in this category — see ${BASE}${prefix} for the full list._`);
    }
    lines.push('');
  }

  lines.push('## Notes');
  lines.push('');
  lines.push(`- Total approved listings indexed: ${totalCount}.`);
  lines.push(`- Per-type cap in this document: ${MAX_PER_TYPE}. For the complete list, see ${BASE}/sitemap.xml.`);
  lines.push(`- Contact: ${SITE.supportEmail}`);
  lines.push('');

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=3600',
    },
  });
}

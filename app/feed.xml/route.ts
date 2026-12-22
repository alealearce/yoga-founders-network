import { NextResponse } from 'next/server';
import { createdPosts } from '@/lib/data/posts';
import { SITE } from '@/lib/config/site';

export const dynamic = 'force-static';

function escapeXml(str: string): string {
  return str
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&apos;');
}

export async function GET() {
  const posts = createdPosts(50);

  const buildDate = new Date().toUTCString();
  const lastBuildDate = posts[0]?.updated_at
    ? new Date(posts[0].updated_at).toUTCString()
    : buildDate;

  const items = posts
    .map((post) => {
      const url        = `${SITE.url}/community/${post.slug}`;
      const pubDate    = new Date(post.created_at).toUTCString();
      const title      = escapeXml(post.title);
      const excerpt    = escapeXml(post.excerpt ?? '');
      const author     = escapeXml(post.author);
      const categories = (post.tags ?? [])
        .map((tag: string) => `<category>${escapeXml(tag)}</category>`)
        .join('\n        ');

      return `
    <item>
      <title>${title}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${excerpt}</description>
      <author>${escapeXml(SITE.email)} (${author})</author>
      <pubDate>${pubDate}</pubDate>
      ${categories}
      ${post.cover_image ? `<enclosure url="${escapeXml(post.cover_image.startsWith('/') ? SITE.url + post.cover_image : post.cover_image)}" type="image/jpeg" length="0"/>` : ''}
    </item>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE.name)} — The Journal</title>
    <link>${SITE.url}/community</link>
    <description>${escapeXml(SITE.description)}</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <pubDate>${buildDate}</pubDate>
    <ttl>60</ttl>
    <atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/>
    <image>
      <url>${SITE.url}${SITE.logo}</url>
      <title>${escapeXml(SITE.name)}</title>
      <link>${SITE.url}</link>
    </image>
    ${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}

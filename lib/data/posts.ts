// The Journal, read from a file. Every post lives in data/posts.json and its
// images in public/media/. To publish a post, add a row and push. Server code only.
import raw from "@/data/posts.json";
import type { BlogPost, PostCard } from "@/lib/types";

const ALL = raw as unknown as BlogPost[];
const BY_SLUG = new Map(ALL.map((p) => [p.slug, p]));
const time = (s: string | null) => (s ? new Date(s).getTime() : 0);

const PUBLISHED = [...ALL].sort((a, b) => time(b.published_at) - time(a.published_at));
const CREATED = [...ALL].sort((a, b) => time(b.created_at) - time(a.created_at));

const card = ({ content, ...rest }: BlogPost): PostCard => {
  void content;
  return rest;
};

export function getPost(slug: string): BlogPost | null {
  return BY_SLUG.get(slug) ?? null;
}

export function postCount(): number {
  return ALL.length;
}

/** Newest by publish date, optionally from one category and without one slug. */
export function publishedPosts(limit: number, opts: { category?: string; not?: string } = {}): PostCard[] {
  return PUBLISHED.filter((p) => (!opts.category || p.category === opts.category) && p.slug !== opts.not)
    .slice(0, limit)
    .map(card);
}

/** Newest by creation date: the homepage, the feed and the sitemap. */
export function createdPosts(limit = Infinity): PostCard[] {
  return CREATED.slice(0, limit).map(card);
}

import React from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { COPY, SITE } from "@/lib/config/site";
import type { Listing, BlogPost } from "@/lib/supabase/types";
import type { Metadata } from "next";
import HeroSection from "@/components/home/HeroSection";
import TeacherCard from "@/components/teachers/TeacherCard";
import { FEATURED_TEACHERS, LEAD_STORY, STORIES, teacherPhoto } from "@/lib/config/teachers";
import { getListingUrl } from "@/lib/utils/listingUrl";
import YogaSilhouette from "@/components/ui/YogaSilhouette";

export const metadata: Metadata = {
  // Says what the site is (search results and AI answers read the title);
  // the tagline stays on the page. absolute: the layout's template does not
  // reach a page in its own segment, so the brand is written out here.
  title: { absolute: `Yoga Studios, Teachers & Retreats Directory — ${SITE.name}` },
  description: SITE.description,
  alternates: { canonical: SITE.url },
  openGraph: {
    url: SITE.url,
  },
};

// Canonical category hubs: the homepage links straight to each one. Teachers
// have their own section above. `type` matches listings.type for the live count.
const CATEGORIES = [
  { name: "Studios",          type: "studio",   href: "/yogastudio",    desc: "Places to practise" },
  { name: "Teacher training", type: "school",   href: "/yogaschool",    desc: "Schools that train teachers" },
  { name: "Retreats",         type: "retreat",  href: "/retreatcenter", desc: "A weekend, a week, a month" },
  { name: "Products",         type: "product",  href: "/yogaproducts",  desc: "Mats, props, books" },
  { name: "Workshops",        type: "workshop", href: "/yogaworkshops", desc: "One subject, in depth" },
];

type TeacherRow = Pick<Listing, "slug" | "name" | "city" | "country" | "images" | "yoga_styles" | "is_verified">;

const MORE = "font-sans text-base text-accent-text underline underline-offset-4";

export default async function HomePage() {
  const supabase = await createClient();

  const [teachersRes, storiesRes, postsRes, registerRes] = await Promise.all([
    supabase
      .from("listings")
      .select<string, TeacherRow>("slug, name, city, country, images, yoga_styles, is_verified")
      .eq("status", "approved")
      .in("slug", FEATURED_TEACHERS.map(t => t.slug)),
    supabase
      .from("blog_posts")
      .select<string, Pick<BlogPost, "slug">>("slug")
      .eq("is_published", true)
      .in("slug", [LEAD_STORY.slug, ...STORIES.map(s => s.slug)]),
    supabase
      .from("blog_posts")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("listings")
      .select("country, type")
      .eq("status", "approved"),
  ]);

  // The hand-picked teachers, in order, as long as each is still listed with a photo.
  const rows = new Map((teachersRes.data ?? []).map(r => [r.slug, r]));
  const picked = FEATURED_TEACHERS.flatMap(t => {
    const row = rows.get(t.slug);
    const photo = teacherPhoto(row?.images);
    return row && photo ? [{ ...row, name: t.name ?? row.name, photo, focus: t.focus }] : [];
  });
  const [lead, ...others] = picked;
  const published = new Set((storiesRes.data ?? []).map(p => p.slug));
  const leadIsStory = lead?.slug === LEAD_STORY.listing;
  const hero = lead
    ? {
        name:  lead.name,
        place: leadIsStory ? LEAD_STORY.place : [lead.city, lead.country].filter(Boolean).join(", "),
        href:  getListingUrl("teacher", lead.slug),
        photo: lead.photo,
        focus: lead.focus,
        quote: leadIsStory && published.has(LEAD_STORY.slug) ? LEAD_STORY.homeQuote : null,
      }
    : null;
  const stories = STORIES.filter(s => published.has(s.slug));

  const posts: BlogPost[]   = postsRes.data ?? [];
  const register = (registerRes.data ?? []) as { country: string | null; type: string }[];

  // The register in numbers — countries and per-category counts, one query.
  const countryCounts = new Map<string, number>();
  const typeCounts    = new Map<string, number>();
  for (const row of register) {
    if (row.country) countryCounts.set(row.country, (countryCounts.get(row.country) ?? 0) + 1);
    typeCounts.set(row.type, (typeCounts.get(row.type) ?? 0) + 1);
  }
  const countries = Array.from(countryCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return (
    <>
      <HeroSection listingCount={register.length} countryCount={countries.length} teacher={hero} />

      {/* ── The teachers ── */}
      {others.length > 0 && (
        <section className="py-14 lg:py-20 bg-bg">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-8">
              <h2 className="font-serif text-display-sm text-on-surface">The teachers</h2>
              <Link href="/yogateacher" className={MORE}>See all {typeCounts.get("teacher") ?? ""} teachers</Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-9">
              {others.map(t => (
                <TeacherCard key={t.slug} slug={t.slug} name={t.name} city={t.city} country={t.country} images={t.images} yoga_styles={t.yoga_styles} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Their stories ── */}
      {stories.length > 0 && (
        <section className="py-14 lg:py-20 bg-bg border-t border-outline-variant">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-8">
              <h2 className="font-serif text-display-sm text-on-surface">How they came to yoga</h2>
              <Link href="/community" className={MORE}>Read their stories</Link>
            </div>
            <div className="grid md:grid-cols-3 gap-10 lg:gap-12">
              {stories.map(s => (
                <Link key={s.slug} href={`/community/${s.slug}`} className="group block">
                  <blockquote className="font-serif text-[1.625rem] leading-[1.22] text-on-surface group-hover:text-accent-text transition-colors duration-300">“{s.quote}”</blockquote>
                  <p className="font-sans text-[15px] font-bold text-on-surface mt-5">{s.name}</p>
                  <p className="font-sans text-[15px] text-on-surface-variant">{s.place}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Everything else ── */}
      <section className="py-14 lg:py-20 bg-bg border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <h2 className="font-serif text-display-sm text-on-surface mb-7">Also in the network</h2>
          <div className="border-t border-outline-variant">
            {CATEGORIES.map(cat => (
              <Link
                key={cat.href}
                href={cat.href}
                className="group grid grid-cols-[1fr_auto] md:grid-cols-[1fr_1.4fr_3rem] gap-x-6 items-baseline py-4 lg:py-5 border-b border-outline-variant"
              >
                <span className="font-serif text-[clamp(1.625rem,2.6vw,2rem)] leading-tight text-on-surface group-hover:text-accent-text transition-colors duration-300">{cat.name}</span>
                <span className="hidden md:block font-sans text-base text-on-surface-variant">{cat.desc}</span>
                <span className="font-sans text-base font-bold text-on-surface text-right tabular-nums">{typeCounts.get(cat.type) ?? 0}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Explore by Country ── */}
      {countries.length > 0 && (
        <section className="py-14 lg:py-20 bg-bg border-t border-outline-variant">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="font-sans text-xs font-bold tracking-[0.18em] text-on-surface-variant uppercase mb-2">
                A Global Practice
              </p>
              <h2 className="font-serif text-display-sm text-on-surface">
                Explore by country
              </h2>
            </div>

            {/* Typographic country run — serif names, superscript counts */}
            <p className="font-serif text-[clamp(1.1875rem,2.6vw,1.625rem)] leading-[1.9]">
              {countries.map(({ name, count }) => (
                <Link
                  key={name}
                  href={`/search?country=${encodeURIComponent(name)}`}
                  className="group inline-block whitespace-nowrap pr-7"
                >
                  <span className="text-on-surface group-hover:text-accent-text group-hover:underline underline-offset-4 decoration-1 transition-colors duration-200">
                    {name}
                  </span>
                  <sup className="font-sans text-xs font-bold text-on-surface-variant ml-1 tabular-nums">
                    {count}
                  </sup>
                </Link>
              ))}
            </p>
          </div>
        </section>
      )}

      {/* ── The Journal ── */}
      <section className="py-14 lg:py-20 bg-bg border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
            <div>
              <p className="font-sans text-xs font-bold tracking-[0.18em] text-on-surface-variant uppercase mb-2">
                Stories & Wisdom
              </p>
              <h2 className="font-serif text-display-sm text-on-surface">
                {COPY.communitySection.title}
              </h2>
              <p className="font-sans text-base text-on-surface-variant mt-2 max-w-xl">
                {COPY.communitySection.subtitle}
              </p>
            </div>
            <Link
              href="/community"
              className="flex-shrink-0 font-sans text-sm font-bold text-accent-text hover:underline underline-offset-4"
            >
              {COPY.communitySection.cta} →
            </Link>
          </div>

          {posts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {posts.map(post => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<YogaSilhouette pose="seated" size={64} color="#8C7B60" />}
              title="Stories coming soon"
              description="Insights, studio spotlights, and wisdom from the global yoga community."
              cta={{ label: "Read the Journal", href: "/community" }}
            />
          )}
        </div>
      </section>

      {/* ── Join ── */}
      <section className="py-20 lg:py-24 bg-primary">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <h2 className="font-serif text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.08] tracking-[-0.01em] text-primary-on">
            {COPY.submitCta.title}<br />{COPY.submitCta.titleAccent}
          </h2>
          <p className="font-sans text-lg text-primary-on/75 leading-relaxed max-w-lg mt-5">{COPY.submitCta.subtitle}</p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-5 mt-8">
            <Link href="/submit?type=teacher" className="inline-flex px-7 py-3.5 rounded-[2px] font-sans text-sm font-bold bg-primary-on text-primary hover:bg-surface-low transition-colors duration-300">
              {COPY.submitCta.cta}
            </Link>
            <Link href="/submit" className="font-sans text-[15px] text-primary-on underline underline-offset-4">{COPY.submitCta.ctaOther}</Link>
          </div>
          <p className="font-sans text-sm text-primary-on/70 max-w-xl mt-10">
            {COPY.submitCta.partnerLine}{" "}
            <a href={`mailto:${SITE.email}?subject=Spotlight%20series%20for%20our%20community`} className="text-primary-on underline underline-offset-4">
              {COPY.submitCta.partnerCta}
            </a>
          </p>
        </div>
      </section>
    </>
  );
}

// ── Blog Card ────────────────────────────────────────────────────────────────

function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link
      href={`/community/${post.slug}`}
      className="group block border border-outline-variant rounded-[2px] overflow-hidden bg-bg hover:bg-surface-card transition-colors duration-300"
    >
      {/* Cover */}
      <div className="relative h-48 bg-surface-low overflow-hidden">
        {post.cover_image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.cover_image}
            alt={post.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary-container/50">
            <YogaSilhouette pose="lotus" size={72} color="#8C7B60" />
          </div>
        )}
        {post.tags?.[0] && (
          <div className="absolute top-3 left-3">
            <span className="px-2.5 py-1 rounded-full border border-accent-text bg-bg text-accent-text font-sans text-[10px] font-extrabold tracking-[0.14em] uppercase">
              {post.tags[0]}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5">
        <h3 className="font-serif text-xl text-on-surface group-hover:text-accent-text transition-colors duration-300 leading-snug mb-2">
          {post.title}
        </h3>
        {post.excerpt && (
          <p className="font-sans text-sm text-on-surface-variant leading-relaxed line-clamp-2 mb-4">
            {post.excerpt}
          </p>
        )}
        <div className="flex items-center gap-2 font-sans text-xs text-on-surface-variant">
          <span className="font-medium">{post.author}</span>
          {post.reading_time_minutes && (
            <>
              <span>·</span>
              <span>{post.reading_time_minutes} min read</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────

function EmptyState({
  icon,
  title,
  description,
  cta,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  cta: { label: string; href: string };
}) {
  return (
    <div className="text-center py-20 border border-outline-variant rounded-[2px]">
      <div className="flex justify-center mb-4">{icon}</div>
      <h3 className="font-serif text-2xl text-on-surface mb-2">{title}</h3>
      <p className="font-sans text-sm text-on-surface-variant max-w-sm mx-auto mb-6">
        {description}
      </p>
      <Link
        href={cta.href}
        className="inline-flex px-6 py-3 rounded-[2px] font-sans text-sm font-bold bg-primary text-primary-on hover:bg-accent transition-colors duration-300"
      >
        {cta.label}
      </Link>
    </div>
  );
}

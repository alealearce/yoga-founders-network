import { safeJsonLd } from "@/lib/jsonLd";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { BlogPost, Listing } from "@/lib/supabase/types";
import { getListingUrl } from "@/lib/utils/listingUrl";
import { SITE, DEFAULT_OG_IMAGE } from "@/lib/config/site";

const DESCRIPTION =
  "Meet the yoga teachers of Yoga Founders Network: who they are, where they teach, and how they came to yoga, in their own words.";

export const metadata: Metadata = {
  title: "About — The Yoga Teachers Behind the Network",
  description: DESCRIPTION,
  alternates: { canonical: `${SITE.url}/about` },
  openGraph: {
    title: "About Yoga Founders Network",
    description: DESCRIPTION,
    url: `${SITE.url}/about`,
    images: [DEFAULT_OG_IMAGE],
    type: "website",
  },
};

const aboutSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  name: "About Yoga Founders Network",
  url: `${SITE.url}/about`,
  description: DESCRIPTION,
  mainEntity: {
    "@type": "Organization",
    name: SITE.name,
    url: SITE.url,
    email: SITE.email,
    logo: `${SITE.url}${SITE.logo}`,
    sameAs: [
      SITE.social.instagram,
      SITE.social.linkedin,
      SITE.social.facebook,
    ],
  },
};

// Picked by hand: each listing's first image is a photo of the teacher, not a
// stock photo or a logo. Names, places and photos come from the live listing,
// so a teacher who leaves the directory leaves this page too.
const TEACHERS: { slug: string; focus: string }[] = [
  { slug: "susan-horning-unity-yoga-vancouver",      focus: "50% 30%" },
  { slug: "ryan-leier-yoga-vancouver",               focus: "72% 50%" },
  { slug: "heartway-yoga-ana-brites-ericeira-haln8", focus: "50% 30%" },
  { slug: "rachel-scott-yoga-vancouver",             focus: "45% 50%" },
  { slug: "annette-bailey-yoga-vancouver",           focus: "50% 30%" },
  { slug: "jessica-wampler-yoga-vancouver",          focus: "28% 50%" },
];

// Exact words from each teacher's published Member Spotlight. A quote shows
// only while its spotlight is published.
const LEAD_STORY = {
  slug: "welcome-susan-horning-unity-yoga-vancouver",
  quote: "When my father was diagnosed with a brain tumour, my mat was the place that held me up as I grieved, grew, and changed.",
  name: "Susan Horning",
  place: "Unity Yoga Teahouse, Vancouver",
};

const STORIES = [
  {
    slug: "welcome-veda-yogshala-rishikesh-uoxdx",
    quote: "My journey into yoga began when I was 13 years old, when I moved to Parmarth Niketan Ashram in Rishikesh.",
    name: "Yogacharya Pushpa Ji",
    place: "Veda Yogshala, Rishikesh",
  },
  {
    slug: "welcome-yoga-kawa-toronto-2tmse",
    quote: "Teaching travellers on a beach in Goa is when I realized I didn’t just want to practice yoga, I wanted to share it.",
    name: "The founder of Yoga Kawa",
    place: "Toronto",
  },
  {
    slug: "welcome-live-like-a-lotus-children-s-yoga-mindfulness-canton-usd37-2",
    quote: "I’ve had kids come up to me at 13 and tell me how much our time together meant to them when they were four, and how it changed the way they handle things today.",
    name: "The founder of Live Like A Lotus",
    place: "Children’s yoga, Canton",
  },
];

const FOR_TEACHERS = [
  {
    title: "Your own page",
    description: "Your photo, your styles, where you teach, and a direct line for students to reach you. Listing is free.",
  },
  {
    title: "Your story, told",
    description: "Answer five short questions. We publish your Member Spotlight in The Journal, in your words.",
  },
  {
    title: "Students near you",
    description: "Students search by place and style, and the teachers closest to them come up first.",
  },
];

type TeacherRow = Pick<Listing, "slug" | "type" | "name" | "city" | "country" | "images" | "yoga_styles">;

const EYEBROW = "font-sans text-xs font-bold tracking-[0.18em] text-on-surface-variant uppercase";

export default async function AboutPage() {
  const supabase = await createClient();

  const [teachersRes, postsRes] = await Promise.all([
    supabase
      .from("listings")
      .select<string, TeacherRow>("slug, type, name, city, country, images, yoga_styles")
      .eq("status", "approved")
      .in("slug", TEACHERS.map(t => t.slug)),
    supabase
      .from("blog_posts")
      .select<string, Pick<BlogPost, "slug">>("slug")
      .eq("is_published", true)
      .in("slug", [LEAD_STORY.slug, ...STORIES.map(s => s.slug)]),
  ]);

  const rows = new Map((teachersRes.data ?? []).map(row => [row.slug, row]));
  const teachers = TEACHERS.flatMap(t => {
    const row = rows.get(t.slug);
    return row?.images?.[0] ? [{ ...row, photo: row.images[0], focus: t.focus }] : [];
  });

  const published = new Set((postsRes.data ?? []).map(p => p.slug));
  const lead = published.has(LEAD_STORY.slug) ? LEAD_STORY : null;
  const stories = STORIES.filter(s => published.has(s.slug));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(aboutSchema) }}
      />

      {/* ── Hero ── */}
      <section className="pt-32 pb-14 lg:pb-16 bg-bg">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <p className={`${EYEBROW} mb-6`}>About the network</p>
          <h1 className="font-serif text-on-surface text-[clamp(2.8rem,7.5vw,6rem)] leading-[1.03] tracking-[-0.01em] max-w-5xl [text-wrap:balance]">
            Yoga teachers are{" "}
            <em className="text-accent-text">the rockstars.</em>
          </h1>
          <p className="font-sans text-lg text-on-surface-variant leading-relaxed max-w-xl mt-7">
            They unlock the door, roll out the mats, and remember your bad knee.
            This network exists so more people can find them.
          </p>
        </div>
      </section>

      {/* ── The teachers ── */}
      {teachers.length > 0 && (
        <section className="pb-20 lg:pb-24 bg-bg">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <ul className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
              {teachers.map((t, i) => (
                <li key={t.slug}>
                  <Link href={getListingUrl(t.type, t.slug)} className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-surface-low">
                      <Image
                        src={t.photo}
                        alt={t.name}
                        fill
                        priority={i < 2}
                        sizes="(max-width: 1024px) 50vw, 400px"
                        className="object-cover"
                        style={{ objectPosition: t.focus }}
                      />
                    </div>
                    <h2 className="font-serif text-[1.375rem] sm:text-[1.75rem] leading-tight text-on-surface group-hover:text-accent-text transition-colors duration-300 mt-4">
                      {t.name}
                    </h2>
                    <p className="font-sans text-[13px] font-semibold text-on-surface-variant mt-1">
                      {[t.city, t.country].filter(Boolean).join(", ")}
                    </p>
                    {t.yoga_styles?.length > 0 && (
                      <p className="font-serif italic text-[15px] text-on-surface-variant mt-1">
                        {t.yoga_styles.slice(0, 3).join(" · ")}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/yogateacher"
              className="inline-block mt-12 font-sans text-sm font-bold text-accent-text hover:underline underline-offset-4"
            >
              See all the teachers →
            </Link>
          </div>
        </section>
      )}

      {/* ── Lead story ── */}
      {lead && (
        <section className="py-20 lg:py-28 bg-primary">
          <figure className="max-w-7xl mx-auto px-6 lg:px-8">
            <blockquote className="font-serif text-[clamp(1.875rem,4.6vw,3.5rem)] leading-[1.15] tracking-[-0.01em] text-primary-on max-w-5xl [text-wrap:balance]">
              “{lead.quote}”
            </blockquote>
            <figcaption className="font-sans text-sm text-primary-on/70 mt-8">
              <span className="font-bold text-primary-on">{lead.name}</span>, {lead.place}
              <Link
                href={`/community/${lead.slug}`}
                className="block mt-3 font-bold text-accent-dark hover:underline underline-offset-4"
              >
                Read Susan’s story →
              </Link>
            </figcaption>
          </figure>
        </section>
      )}

      {/* ── In their own words ── */}
      {stories.length > 0 && (
        <section className="py-20 lg:py-24 bg-bg">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <h2 className="font-serif text-display-sm text-on-surface mb-10">In their own words</h2>
            <div className="border-t border-outline-variant">
              {stories.map(s => (
                <figure
                  key={s.slug}
                  className="grid md:grid-cols-[1fr_2.4fr] gap-x-10 gap-y-4 py-8 lg:py-10 border-b border-outline-variant"
                >
                  <blockquote className="md:order-2 font-serif text-[clamp(1.375rem,2.5vw,1.875rem)] leading-[1.3] text-on-surface">
                    “{s.quote}”
                  </blockquote>
                  <figcaption className="md:order-1 font-sans text-sm text-on-surface-variant">
                    <span className="block font-bold text-on-surface">{s.name}</span>
                    {s.place}
                    <Link
                      href={`/community/${s.slug}`}
                      aria-label={`Read the story: ${s.name}`}
                      className="block mt-2 font-bold text-accent-text hover:underline underline-offset-4"
                    >
                      Read the story →
                    </Link>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── What the network does for teachers ── */}
      <section className="py-20 lg:py-24 bg-surface-low">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <h2 className="font-serif text-display-sm text-on-surface max-w-2xl mb-12 [text-wrap:balance]">
            They teach. We help people find them.
          </h2>
          <div className="grid md:grid-cols-3 gap-x-10 gap-y-8">
            {FOR_TEACHERS.map(item => (
              <div key={item.title} className="border-t border-on-surface/25 pt-5">
                <h3 className="font-serif text-2xl text-on-surface mb-2">{item.title}</h3>
                <p className="font-sans text-base text-on-surface-variant leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 lg:py-28 bg-bg">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <h2 className="font-serif text-[clamp(2.25rem,5.5vw,3.875rem)] leading-[1.08] tracking-[-0.01em] text-on-surface max-w-2xl [text-wrap:balance]">
            Do you teach yoga?{" "}
            <em className="text-accent-text">Come and be found.</em>
          </h2>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-5 mt-9">
            <Link
              href="/submit"
              className="inline-flex items-center px-7 py-3.5 rounded-[2px] font-sans text-sm font-bold bg-primary text-primary-on hover:bg-primary-container transition-colors duration-300"
            >
              Add your listing, free
            </Link>
            <Link
              href="/yogateacher"
              className="font-sans text-sm font-bold text-accent-text hover:underline underline-offset-4"
            >
              Find a teacher →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

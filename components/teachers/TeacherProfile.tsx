import Link from "next/link";
import type { Listing } from "@/lib/types";
import { SITE } from "@/lib/config/site";
import TeacherCard from "@/components/teachers/TeacherCard";
import TeacherPhoto from "@/components/teachers/TeacherPhoto";
import { teacherFirstName, teacherFocus, teacherPhoto } from "@/lib/config/teachers";

export type OtherTeacher = Pick<Listing, "slug" | "name" | "city" | "country" | "images" | "yoga_styles" | "is_verified">;

interface Props {
  listing: Listing;
  /** Their own words from a published Member Spotlight. */
  quote: string | null;
  storySlug: string | null;
  others: OtherTeacher[];
  othersInCity: boolean;
}

const LINK = "text-accent-text underline underline-offset-4";

/** A teacher's page: the person first, then how to reach them. */
export default function TeacherProfile({ listing, quote, storySlug, others, othersInCity }: Props) {
  const first = teacherFirstName(listing.name);
  const place = [listing.city, listing.country].filter(Boolean).join(", ");
  const about = (listing.long_description ?? listing.description ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const social: [string, string | null | undefined][] = [
    ["Instagram", listing.social_instagram],
    ["Facebook", listing.social_facebook],
    ["YouTube", listing.social_youtube],
    ["TikTok", listing.social_tiktok],
  ];
  const links = social.filter(([, url]) => !!url);

  const facts: [string, React.ReactNode][] = [];
  if (listing.address) facts.push(["Where", [listing.address, listing.city].filter(Boolean).join(", ")]);
  if (listing.phone) facts.push(["Phone", <a key="p" href={`tel:${listing.phone}`} className={LINK}>{listing.phone}</a>]);
  if (listing.languages?.length) facts.push(["Languages", listing.languages.join(", ")]);
  if (listing.experience_levels?.length) facts.push(["Levels", listing.experience_levels.join(", ")]);
  if (listing.yoga_alliance_id) facts.push(["Yoga Alliance", listing.yoga_alliance_id]);
  if (listing.price_range) facts.push(["Prices", listing.price_range]);
  if (links.length) {
    facts.push(["Follow", (
      <span key="s" className="flex flex-wrap gap-x-4">
        {links.map(([label, url]) => (
          <a key={label} href={url!} target="_blank" rel="noopener noreferrer" className={LINK}>{label}</a>
        ))}
      </span>
    )]);
  }
  facts.push(["Is this you?", <a key="c" href={`mailto:${SITE.email}?subject=${encodeURIComponent(`Change to ${listing.name}`)}`} className={LINK}>Email us a change</a>]);

  return (
    <>
      <section className="pt-24 lg:pt-28 pb-16 lg:pb-20 bg-bg">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid md:grid-cols-[minmax(0,480px)_1fr] gap-8 md:gap-12 lg:gap-16 items-start">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-surface-low">
            <TeacherPhoto src={teacherPhoto(listing.images)} alt={listing.name} focus={teacherFocus(listing.slug)} sizes="(max-width: 768px) 100vw, 480px" priority />
          </div>
          <div className="min-w-0">
            <h1 className={`font-serif leading-[1.02] tracking-[-0.01em] text-on-surface break-words [text-wrap:balance] ${
              listing.name.length > 32 ? "text-[clamp(2.25rem,4vw,3.25rem)]" : "text-[clamp(3rem,6vw,5.25rem)]"
            }`}>
              {listing.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-4">
              {place && <p className="font-sans text-lg text-on-surface">{listing.city === "Online" ? "Teaches online" : `Teaches in ${place}`}</p>}
              {listing.is_verified && (
                <span className="px-3 py-0.5 rounded-full border border-accent-text font-sans text-xs font-bold text-accent-text">Verified</span>
              )}
            </div>
            {!!listing.yoga_styles?.length && (
              <p className="font-sans text-base text-on-surface-variant mt-1">{listing.yoga_styles.join(", ")}</p>
            )}

            {quote ? (
              <blockquote className="font-serif text-[clamp(1.5rem,2.6vw,2.125rem)] leading-[1.2] text-on-surface border-l-2 border-accent pl-5 mt-8 [text-wrap:balance]">
                “{quote}”
              </blockquote>
            ) : listing.tagline ? (
              <p className="font-serif text-[clamp(1.375rem,2.2vw,1.75rem)] leading-[1.25] text-on-surface mt-8">{listing.tagline}</p>
            ) : null}
            {storySlug && (
              <Link href={`/community/${storySlug}`} className={`inline-block font-sans text-base mt-4 ${quote ? "ml-[22px]" : ""} ${LINK}`}>
                {first ? `Read ${first}’s story` : "Read the story"}
              </Link>
            )}

            <div className="flex flex-wrap gap-3 mt-9">
              {listing.website && (
                <a href={listing.website} target="_blank" rel="noopener noreferrer"
                  className="flex-1 sm:flex-none text-center px-7 py-3.5 rounded-[2px] border border-primary bg-primary font-sans text-sm font-bold text-primary-on hover:bg-primary-container transition-colors duration-300">
                  Visit website
                </a>
              )}
              {listing.email && (
                <a href={`mailto:${listing.email}`}
                  className={`flex-1 sm:flex-none text-center px-7 py-3.5 rounded-[2px] border border-primary font-sans text-sm font-bold transition-colors duration-300 ${
                    listing.website ? "text-on-surface hover:bg-surface-low" : "bg-primary text-primary-on hover:bg-primary-container"
                  }`}>
                  {first ? `Email ${first}` : "Send an email"}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-20 bg-bg border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid lg:grid-cols-[1.6fr_1fr] gap-12 lg:gap-16 items-start">
          <div className="min-w-0">
            {about.length > 0 && (
              <>
                <h2 className="font-serif text-display-sm text-on-surface mb-5">{first ? `About ${first}` : "About"}</h2>
                <div className="font-sans text-base text-on-surface leading-relaxed space-y-4 max-w-2xl break-words">
                  {about.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
                </div>
              </>
            )}
            {/* Photos: the images after the cover, only where the row asks for it (same rule as the listing page) */}
            {listing.gallery && listing.images?.length > 1 && (
              <div className="mt-10 max-w-2xl">
                <h2 className="font-serif text-display-sm text-on-surface mb-5">Photos</h2>
                <div className="columns-2 gap-3">
                  {listing.images.slice(1).map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={src}
                      src={src}
                      alt={`${listing.name}, photo ${i + 2}`}
                      loading="lazy"
                      decoding="async"
                      className="mb-3 w-full break-inside-avoid rounded-[2px] border border-outline-variant/40"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
          {facts.length > 0 && (
            <dl className="border-t border-outline-variant font-sans text-[15px]">
              {facts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-3 py-3.5 border-b border-outline-variant">
                  <dt className="text-on-surface-variant">{label}</dt>
                  <dd className="text-on-surface min-w-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {others.length > 0 && (
        <section className="py-14 lg:py-20 bg-bg border-t border-outline-variant">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 mb-8">
              <h2 className="font-serif text-display-sm text-on-surface">
                {othersInCity ? `More teachers in ${listing.city}` : "More teachers"}
              </h2>
              <Link href="/yogateacher" className={`font-sans text-base ${LINK}`}>See all yoga teachers</Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-9">
              {others.map((t) => <TeacherCard key={t.slug} {...t} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

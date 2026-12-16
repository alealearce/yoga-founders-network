import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import type { Listing, Review } from "@/lib/supabase/types";
import { MapPin, Globe, Mail, Phone, BadgeCheck, Star, Instagram, Facebook, Youtube, ArrowRight } from "lucide-react";
import { guideForCity } from "@/lib/cityGuides";
import { SITE, DEFAULT_OG_IMAGE } from "@/lib/config/site";
import { getListingUrl } from "@/lib/utils/listingUrl";
import YogaSilhouette from "@/components/ui/YogaSilhouette";
import CoverImage from "@/components/ui/CoverImage";
import TeacherProfile, { type OtherTeacher } from "@/components/teachers/TeacherProfile";
import { FEATURED_TEACHERS, LEAD_STORY, teacherPhoto } from "@/lib/config/teachers";
import ReviewForm from "@/components/reviews/ReviewForm";
import ListingJsonLd from "@/components/directory/ListingJsonLd";
import { PUBLIC_LISTING_COLUMNS } from "@/lib/supabase/public-columns";

// lucide-react has no TikTok brand mark — small inline glyph, same sizing API.
function TikTokIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
    </svg>
  );
}

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase  = await createClient();

  const { data } = await supabase
    .from("listings")
    .select("name, description, tagline, images, city, country, type")
    .eq("slug", slug)
    .single();

  if (!data) return { title: "Listing Not Found" };

  const location = [data.city, data.country].filter(Boolean).join(", ");
  const canonical = `${SITE.url}${getListingUrl(data.type, slug)}`;

  return {
    title: data.name,
    description: data.tagline ?? data.description ?? `${data.name} — ${SITE.name}`,
    alternates: { canonical },
    openGraph: {
      title: `${data.name}${location ? ` — ${location}` : ""}`,
      description: data.tagline ?? data.description ?? "",
      url: canonical,
      images: data.images?.[0] ? [{ url: data.images[0] }] : [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function ListingPage({ params }: Props) {
  const { slug } = await params;
  const supabase  = await createClient();

  const [listingRes, reviewsRes] = await Promise.all([
    supabase
      .from("listings")
      .select<string, Listing>(PUBLIC_LISTING_COLUMNS)
      .eq("slug", slug)
      .eq("status", "approved")
      .single(),
    supabase
      .from("reviews")
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const listing: Listing | null = listingRes.data;
  if (!listing) notFound();

  // Filter reviews for this listing
  const allReviews: Review[] = reviewsRes.data ?? [];
  const reviews = allReviews.filter(r => r.listing_id === listing.id);

  // Member Spotlight — only when a Journal post exists for this listing AND is published.
  let spotlightPost: { slug: string; title: string; pull_quote: string | null } | null = null;
  if (listing.story_post_id) {
    const { data: sp } = await supabase
      .from("blog_posts")
      .select("slug, title, is_published, pull_quote")
      .eq("id", listing.story_post_id)
      .single();
    if (sp?.is_published) spotlightPost = { slug: sp.slug, title: sp.title, pull_quote: sp.pull_quote };
  }
  const firstName = listing.name.split(" ")[0];

  if (listing.type === "teacher") {
    const { data } = await supabase
      .from("listings")
      .select<string, OtherTeacher>("slug, name, city, country, images, yoga_styles, is_verified")
      .eq("status", "approved")
      .eq("type", "teacher")
      .neq("slug", listing.slug)
      .limit(500);
    const withPhoto = (data ?? []).filter(t => teacherPhoto(t.images));
    const sameCity = withPhoto.filter(t => t.city === listing.city);
    const rank = new Map(FEATURED_TEACHERS.map((t, i) => [t.slug, i]));
    const byPick = (a: OtherTeacher, b: OtherTeacher) => (rank.get(a.slug) ?? 99) - (rank.get(b.slug) ?? 99);
    const othersInCity = sameCity.length >= 2;

    return (
      <>
        <ListingJsonLd listing={listing} reviews={reviews} />
        <TeacherProfile
          listing={listing}
          quote={spotlightPost ? (spotlightPost.slug === LEAD_STORY.slug ? LEAD_STORY.quote : spotlightPost.pull_quote) : null}
          storySlug={spotlightPost?.slug ?? null}
          reviews={reviews.length > 0 && (
            <div className="mt-12 max-w-2xl">
              <h2 className="font-serif text-2xl text-on-surface mb-5">Reviews</h2>
              <div className="space-y-4">{reviews.map(r => <ReviewCard key={r.id} review={r} />)}</div>
            </div>
          )}
          others={(othersInCity ? sameCity : withPhoto).sort(byPick).slice(0, 4)}
          othersInCity={othersInCity}
        />
      </>
    );
  }

  const location   = [listing.city, listing.country].filter(Boolean).join(", ");
  const coverImage = listing.images?.[0] ?? listing.logo_url ?? null;

  const TYPE_LABELS: Record<string, string> = {
    studio: "Studio", teacher: "Teacher", school: "School",
    retreat: "Retreat", product: "Product", workshop: "Workshop",
  };

  // Canonical category-hub URL + keyword-rich anchor text. Points at the
  // canonical hub (e.g. /yogastudio), NOT the /studios alias, so link equity
  // from every listing flows straight to the page we want to rank.
  const HUBS: Record<string, { url: string; label: string }> = {
    studio:   { url: "/yogastudio",    label: "Browse all Yoga Studios" },
    teacher:  { url: "/yogateacher",   label: "Browse all Yoga Teachers" },
    school:   { url: "/yogaschool",    label: "Browse Yoga Teacher Training" },
    retreat:  { url: "/retreatcenter", label: "Browse all Yoga Retreats" },
    product:  { url: "/yogaproducts",  label: "Browse all Yoga Products" },
    workshop: { url: "/yogaworkshops", label: "Browse Yoga Workshops & Events" },
  };
  const hub = HUBS[listing.type] ?? HUBS.studio;

  return (
    <>
      <ListingJsonLd listing={listing} reviews={reviews} />

      {/* Hero — only when there's a real image; otherwise a slim brand band */}
      {coverImage ? (
        <div className="pt-16 bg-bg">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-8 pb-0">
            <div
              className="relative w-full overflow-hidden"
              style={{
                height: "clamp(240px, 40vw, 480px)",
                borderRadius: "1.5rem 1.5rem 1.5rem 0",
              }}
            >
              <CoverImage src={coverImage} alt={listing.name} priority />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      ) : (
        <div className="pt-16 bg-bg">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-8 pb-0">
            <div className="relative w-full overflow-hidden bg-secondary-container/40 flex items-center justify-center" style={{ height: "140px", borderRadius: "1.5rem 1.5rem 1.5rem 0" }}>
              <YogaSilhouette pose="tree" size={64} color="#1118" />
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-3 gap-12">

          {/* Main */}
          <div className="lg:col-span-2 space-y-10">
            {/* Header */}
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="px-3 py-1 rounded-full bg-secondary-container font-sans text-xs font-bold text-primary tracking-wide uppercase">
                  {TYPE_LABELS[listing.type] ?? listing.type}
                </span>
                {listing.is_verified && (
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 font-sans text-xs font-bold text-primary">
                    <BadgeCheck size={12} /> Verified
                  </span>
                )}
                {listing.yoga_alliance_id && (
                  <span
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 font-sans text-xs font-bold text-amber-800"
                    title={`Yoga Alliance: ${listing.yoga_alliance_id}`}
                  >
                    <BadgeCheck size={12} /> Yoga Alliance · {listing.yoga_alliance_id}
                  </span>
                )}
                {listing.is_featured && (
                  <span className="px-3 py-1 rounded-full bg-primary text-white font-sans text-xs font-bold">
                    Featured
                  </span>
                )}
              </div>

              <h1 className="font-serif text-display-sm text-on-surface mb-3">
                {listing.name}
              </h1>

              {listing.tagline && (
                <p className="font-sans text-lg text-on-surface-variant leading-relaxed mb-4">
                  {listing.tagline}
                </p>
              )}

              {(location || listing.address) && (
                <p className="flex items-start gap-2 font-sans text-sm text-on-surface-variant">
                  <MapPin size={14} className="text-primary mt-0.5 flex-shrink-0" />
                  <span>
                    {listing.address && (
                      <>
                        {listing.address}
                        {location && <span className="text-on-surface-variant/50"> · </span>}
                      </>
                    )}
                    {location}
                  </span>
                </p>
              )}

              {/* The city guide, when one covers this city. A listing page is a
                  dead end; the guide is the page built to be found, so every
                  listing should point at it. */}
              {(() => {
                const guide = listing.type === "studio" ? guideForCity(listing.city) : undefined;
                if (!guide) return null;
                return (
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="mt-4 inline-flex items-center gap-2 border-b border-accent pb-0.5 font-sans text-sm text-accent-text"
                  >
                    All {guide.studioCount} yoga studios in {guide.city}
                    <ArrowRight size={14} aria-hidden />
                  </Link>
                );
              })()}

            </div>

            {/* Yoga Styles */}
            {listing.yoga_styles?.length > 0 && (
              <div>
                <h2 className="font-serif text-xl text-on-surface mb-4">
                  Yoga Styles
                </h2>
                <div className="flex flex-wrap gap-2">
                  {listing.yoga_styles.map(style => (
                    <span
                      key={style}
                      className="px-4 py-1.5 rounded-full bg-secondary-container text-primary font-sans text-sm font-medium"
                    >
                      {style}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {(listing.long_description || listing.description) && (
              <div>
                <h2 className="font-serif text-xl text-on-surface mb-4">
                  About
                </h2>
                <div className="prose prose-sm max-w-none text-on-surface-variant leading-relaxed font-sans">
                  {(listing.long_description ?? listing.description ?? "")
                    .split("\n\n")
                    .map((para, i) => (
                      <p key={i} className="mb-4">
                        {para}
                      </p>
                    ))}
                </div>
              </div>
            )}

            {/* Member Spotlight cross-link */}
            {spotlightPost && (
              <Link
                href={`/community/${spotlightPost.slug}`}
                className="group flex items-center justify-between gap-4 rounded-[2px] border border-outline-variant/40 bg-surface-card p-6 hover:border-accent-text/40 transition-colors duration-300"
              >
                <div>
                  <p className="font-sans text-xs font-bold text-accent-text uppercase tracking-[0.15em] mb-2">
                    Member Spotlight
                  </p>
                  <p className="font-serif text-lg text-on-surface">
                    Read {firstName}&apos;s welcome feature in The Journal
                  </p>
                </div>
                <ArrowRight
                  size={18}
                  className="flex-shrink-0 text-accent-text group-hover:translate-x-1 transition-transform duration-300"
                />
              </Link>
            )}

            {/* Experience & Languages */}
            <div className="grid sm:grid-cols-2 gap-8">
              {listing.experience_levels?.length > 0 && (
                <div>
                  <h3 className="font-sans text-xs font-bold tracking-widest text-on-surface-variant uppercase mb-3">
                    Experience Levels
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {listing.experience_levels.map(level => (
                      <span key={level} className="px-3 py-1 rounded-full bg-surface-low text-on-surface-variant font-sans text-sm">
                        {level}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {listing.languages?.length > 0 && (
                <div>
                  <h3 className="font-sans text-xs font-bold tracking-widest text-on-surface-variant uppercase mb-3">
                    Languages
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {listing.languages.map(lang => (
                      <span key={lang} className="px-3 py-1 rounded-full bg-surface-low text-on-surface-variant font-sans text-sm">
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Reviews */}
            {reviews.length > 0 && (
              <div>
                <h2 className="font-serif text-xl text-on-surface mb-6">
                  Reviews
                </h2>
                <div className="space-y-4">
                  {reviews.map(review => (
                    <ReviewCard key={review.id} review={review} />
                  ))}
                </div>
              </div>
            )}

            {/* Review Form */}
            <ReviewForm listingId={listing.id} listingName={listing.name} />
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Card */}
            <div className="bg-surface-card rounded-2xl shadow-card p-6 space-y-4">
              <h3 className="font-serif text-lg text-on-surface">
                Get in Touch
              </h3>

              {listing.website && (
                <a
                  href={listing.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 w-full px-5 py-3 rounded-[2px] font-sans text-sm font-semibold text-white transition-all duration-400 hover:opacity-90"
                  style={{ background: "#231E17" }}
                >
                  <Globe size={14} />
                  Visit Website
                </a>
              )}

              {listing.email && (
                <a
                  href={`mailto:${listing.email}`}
                  className="flex items-center gap-3 w-full px-5 py-3 rounded-[2px] font-sans text-sm font-semibold text-primary bg-secondary-container hover:bg-secondary-container/80 transition-all duration-400"
                >
                  <Mail size={14} />
                  Send Email
                </a>
              )}

              {listing.phone && (
                <a
                  href={`tel:${listing.phone}`}
                  className="flex items-center gap-3 w-full px-5 py-3 rounded-[2px] font-sans text-sm font-medium text-on-surface-variant bg-surface-low hover:bg-secondary-container hover:text-primary transition-all duration-400"
                >
                  <Phone size={14} />
                  {listing.phone}
                </a>
              )}
            </div>

            {/* Details */}
            <div className="bg-surface-card rounded-2xl shadow-card p-6 space-y-4">
              <h3 className="font-serif text-lg text-on-surface">
                Details
              </h3>

              {listing.address && (
                <div>
                  <p className="font-sans text-xs text-on-surface-variant uppercase tracking-wider mb-1">Address</p>
                  <p className="font-sans text-sm text-on-surface">{listing.address}</p>
                </div>
              )}

              {location && (
                <div>
                  <p className="font-sans text-xs text-on-surface-variant uppercase tracking-wider mb-1">Location</p>
                  <p className="font-sans text-sm text-on-surface">{location}</p>
                </div>
              )}

              {listing.price_range && (
                <div>
                  <p className="font-sans text-xs text-on-surface-variant uppercase tracking-wider mb-1">Price Range</p>
                  <p className="font-sans text-sm text-on-surface">{listing.price_range}</p>
                </div>
              )}
            </div>

            {/* Claim — only when the listing is unowned */}
            {!listing.owner_id && (
              <div className="bg-surface-low rounded-2xl p-6 space-y-3">
                <h3 className="font-serif text-sm text-on-surface">
                  Is this your listing?
                </h3>
                <p className="font-sans text-xs text-on-surface-variant leading-relaxed">
                  Claim it to manage details, add photos, and (optionally) display a Yoga Alliance credential.
                </p>
                <Link
                  href={`/claim/${listing.slug}`}
                  className="inline-flex items-center justify-center w-full px-5 py-2.5 rounded-[2px] font-sans text-xs font-semibold text-on-surface border border-outline-variant/40 hover:bg-surface-card transition-all duration-300"
                >
                  Claim this listing
                </Link>
              </div>
            )}

            {/* Social */}
            {(listing.social_instagram || listing.social_facebook || listing.social_youtube || listing.social_tiktok) && (
              <div className="bg-surface-card rounded-2xl shadow-card p-6">
                <h3 className="font-serif text-lg text-on-surface mb-4">
                  Follow Along
                </h3>
                <div className="flex gap-3">
                  {listing.social_instagram && (
                    <a
                      href={listing.social_instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 rounded-full bg-surface-low text-on-surface-variant hover:text-primary hover:bg-secondary-container transition-all duration-300"
                    >
                      <Instagram size={16} />
                    </a>
                  )}
                  {listing.social_facebook && (
                    <a
                      href={listing.social_facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 rounded-full bg-surface-low text-on-surface-variant hover:text-primary hover:bg-secondary-container transition-all duration-300"
                    >
                      <Facebook size={16} />
                    </a>
                  )}
                  {listing.social_youtube && (
                    <a
                      href={listing.social_youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-10 h-10 rounded-full bg-surface-low text-on-surface-variant hover:text-primary hover:bg-secondary-container transition-all duration-300"
                    >
                      <Youtube size={16} />
                    </a>
                  )}
                  {listing.social_tiktok && (
                    <a
                      href={listing.social_tiktok}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="TikTok"
                      className="flex items-center justify-center w-10 h-10 rounded-full bg-surface-low text-on-surface-variant hover:text-primary hover:bg-secondary-container transition-all duration-300"
                    >
                      <TikTokIcon size={16} />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Back link — canonical hub URL + keyword-rich anchor text */}
            <Link
              href={hub.url}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-[2px] font-sans text-sm text-on-surface-variant hover:text-on-surface bg-surface-low hover:bg-secondary-container transition-all duration-300"
            >
              ← {hub.label}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="bg-surface-card rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <p className="font-sans text-sm font-semibold text-on-surface">
            {review.user_name}
          </p>
          <p className="font-sans text-xs text-on-surface-variant">
            {new Date(review.created_at).toLocaleDateString("en-US", {
              year: "numeric", month: "long", day: "numeric",
            })}
          </p>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              size={12}
              className={i < review.rating
                ? "text-amber-500 fill-amber-500"
                : "text-outline-variant"
              }
            />
          ))}
        </div>
      </div>
      <p className="font-sans text-sm text-on-surface-variant leading-relaxed">
        {review.body}
      </p>
    </div>
  );
}

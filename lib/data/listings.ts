// The directory, read from a file. The site has no database since 2026-12:
// every listing lives in data/listings.json and its own photos in public/media/.
// To add or change a listing, edit that file and push. Server code only.
import raw from "@/data/listings.json";
import type { Listing, ListingCardData, ListingType } from "@/lib/types";

const ALL = raw as unknown as Listing[];
const BY_SLUG = new Map(ALL.map((l) => [l.slug, l]));

export function allListings(): Listing[] {
  return ALL;
}

export function getListing(slug: string): Listing | null {
  return BY_SLUG.get(slug) ?? null;
}

const time = (s: string) => new Date(s).getTime();
const byId = (a: Listing, b: Listing) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Every listing of one type: featured first, then by rating (or newest), then id. */
export function listingsByType(type: ListingType, sortBy: "rating_avg" | "created_at" = "rating_avg"): Listing[] {
  return ALL.filter((l) => l.type === type).sort(
    (a, b) =>
      Number(b.is_featured) - Number(a.is_featured) ||
      (sortBy === "created_at" ? time(b.created_at) - time(a.created_at) : b.rating_avg - a.rating_avg) ||
      byId(a, b),
  );
}

export function toCard(l: Listing): ListingCardData {
  return {
    id: l.id, slug: l.slug, type: l.type, name: l.name, tagline: l.tagline, city: l.city, country: l.country,
    logo_url: l.logo_url, images: l.images.slice(0, 3), latitude: l.latitude, longitude: l.longitude,
    yoga_styles: l.yoga_styles, experience_levels: l.experience_levels, price_range: l.price_range,
    is_featured: l.is_featured, is_verified: l.is_verified, rating_avg: l.rating_avg, rating_count: l.rating_count,
  };
}

export function countries(): string[] {
  return Array.from(new Set(ALL.map((l) => l.country).filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b));
}

/** Plain text match on name, description, tagline and city. */
export function searchListings(q: string, type: string, country: string, limit = 48): ListingCardData[] {
  const needle = q.trim().toLowerCase();
  return ALL.filter(
    (l) =>
      (!type || l.type === type) &&
      (!country || l.country === country) &&
      (!needle || [l.name, l.description, l.tagline, l.city].some((t) => (t ?? "").toLowerCase().includes(needle))),
  )
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured))
    .slice(0, limit)
    .map(toCard);
}

// What AI agents can read: the MCP server at /mcp and the JSON routes under
// /api/agent/ both call these functions, so the two cannot drift. Read-only,
// from the same data/listings.json the pages use, and only fields a public
// listing page shows. A field with no value is left out, never filled in.
// Ratings are left out because no page shows them. Server code only.
import { allListings, getListing as findListing, listingsByType } from "@/lib/data/listings";
import { LISTING_TYPES, SITE } from "@/lib/config/site";
import { CITY_GUIDES, guideForCity } from "@/lib/cityGuides";
import { getListingUrl } from "@/lib/utils/listingUrl";
import type { Listing, ListingType } from "@/lib/types";

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 25;
export const MAX_QUERY = 200;
const MAX_SUMMARY = 500;
const MAX_LOCATIONS = 200;

export const TYPE_IDS = LISTING_TYPES.map((t) => t.id);

const TYPE_NAMES: Record<string, string> = {
  studio: "Studio", teacher: "Teacher", school: "School",
  retreat: "Retreat", product: "Product", workshop: "Workshop",
};

export interface AgentListing {
  slug: string;
  name: string;
  type: ListingType;
  type_name: string;
  summary?: string;
  url: string;
  address?: { street?: string; city?: string; country?: string };
  geo?: { lat: number; lng: number };
  phone?: string;
  email?: string;
  website?: string;
  price_range?: string;
  languages?: string[];
  verified?: true;
  details?: {
    yoga_styles?: string[];
    experience_levels?: string[];
    yoga_alliance_id?: string;
    social?: { instagram?: string; facebook?: string; youtube?: string; tiktok?: string };
  };
  updated_at?: string;
}

/** A mistake in what the caller asked for. The message is safe to show. */
export class AgentInputError extends Error {}

/** Drops keys with no value; returns undefined when nothing is left. */
function clean<T extends Record<string, unknown>>(o: T): T | undefined {
  const kept = Object.entries(o).filter(
    ([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0),
  );
  return kept.length ? (Object.fromEntries(kept) as T) : undefined;
}

// No rating or review count that came from Google may leave through the API,
// including one written into a listing's own text. The whole sentence goes.
const STATES_A_RATING = new RegExp(
  [
    String.raw`\d(\.\d)?\s*(\/|out of)\s*5\b`,
    String.raw`\brated\s+\d`,
    String.raw`\brating\s+(of\s+)?\d`,
    String.raw`\d\.\d[\s-]*(star\s+)?(stars?|rating)\b`,
    String.raw`\d[\s-]*stars\b`,
    String.raw`\d[\d,]*\+?\s+(google\s+|(five|5)[\s-]star\s+)?reviews?\b`,
    String.raw`\b(five|5)[\s-]star\s+(reviews?|rating)\b`,
    String.raw`\bgoogle\s+(reviews?|rating)\b`,
    String.raw`\b(reviews?|rating)\s+on\s+google\b`,
  ].join("|"),
  "i",
);

/** The text with every sentence that states a rating removed, on one line. */
export function withoutRatings(value: string | null | undefined): string {
  return (value ?? "")
    .split(/\n+|(?<=[.!?]["'\u201d\u2019)]?)\s+/)
    .filter((sentence) => !STATES_A_RATING.test(sentence))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function summarise(l: Listing): string | undefined {
  const s =
    withoutRatings(l.description) || withoutRatings(l.tagline) || withoutRatings(l.long_description);
  if (!s) return undefined;
  return s.length <= MAX_SUMMARY ? s : `${s.slice(0, MAX_SUMMARY - 3).trimEnd()}...`;
}

function toAgentListing(l: Listing): AgentListing {
  const hasGeo = typeof l.latitude === "number" && typeof l.longitude === "number";
  return clean({
    slug: l.slug,
    name: l.name,
    type: l.type,
    type_name: TYPE_NAMES[l.type] ?? l.type,
    summary: summarise(l),
    url: `${SITE.url}${getListingUrl(l.type, l.slug)}`,
    address: clean({ street: l.address ?? undefined, city: l.city ?? undefined, country: l.country ?? undefined }),
    geo: hasGeo ? { lat: l.latitude as number, lng: l.longitude as number } : undefined,
    phone: l.phone ?? undefined,
    email: l.email ?? undefined,
    website: l.website ?? undefined,
    price_range: l.price_range ?? undefined,
    languages: l.languages,
    verified: l.is_verified ? true : undefined,
    details: clean({
      yoga_styles: l.yoga_styles,
      experience_levels: l.experience_levels,
      yoga_alliance_id: l.yoga_alliance_id ?? undefined,
      social: clean({
        instagram: l.social_instagram ?? undefined,
        facebook: l.social_facebook ?? undefined,
        youtube: l.social_youtube ?? undefined,
        tiktok: l.social_tiktok ?? undefined,
      }),
    }),
    updated_at: l.updated_at || undefined,
  }) as unknown as AgentListing;
}

function text(value: unknown, name: string, max = MAX_QUERY): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new AgentInputError(`"${name}" must be a string.`);
  const s = value.trim();
  if (s.length > max) throw new AgentInputError(`"${name}" is too long; the most is ${max} characters.`);
  return s;
}

function whole(value: unknown, name: string, fallback: number, min: number): number {
  if (value === undefined || value === null) return fallback;
  const n = typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < min) throw new AgentInputError(`"${name}" must be a whole number, ${min} or more.`);
  return n;
}

export interface SearchInput {
  query?: unknown;
  type?: unknown;
  city?: unknown;
  region?: unknown;
  country?: unknown;
  limit?: unknown;
  offset?: unknown;
}

export const SEARCH_KEYS = ["query", "type", "city", "region", "country", "limit", "offset"] as const;

export function searchListings(input: SearchInput = {}) {
  const query = text(input.query, "query").toLowerCase();
  const type = text(input.type, "type").toLowerCase();
  const city = text(input.city, "city").toLowerCase();
  const region = text(input.region, "region");
  const country = text(input.country, "country").toLowerCase();
  const limit = Math.min(whole(input.limit, "limit", DEFAULT_LIMIT, 1), MAX_LIMIT);
  const offset = whole(input.offset, "offset", 0, 0);

  if (type && !(TYPE_IDS as readonly string[]).includes(type)) {
    throw new AgentInputError(`Unknown type "${type}". Use one of: ${TYPE_IDS.join(", ")}.`);
  }

  // The data has no region column, so a region is looked for as a whole word in
  // the street address, where many North American listings carry it ("BC", "CA").
  const regionWord = region
    ? new RegExp(`(^|[^\\p{L}\\p{N}])${region.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`, "iu")
    : null;

  // The order of the type's hub page; with no type, the site search's order.
  const ordered = type
    ? listingsByType(type as ListingType, type === "workshop" ? "created_at" : "rating_avg")
    : [...allListings()].sort((a, b) => Number(b.is_featured) - Number(a.is_featured));

  const matches = ordered.filter(
    (l) =>
      (!city || (l.city ?? "").toLowerCase() === city) &&
      (!country || (l.country ?? "").toLowerCase() === country) &&
      (!regionWord || regionWord.test(l.address ?? "")) &&
      (!query ||
        [l.name, l.type, l.city, l.tagline, l.description].some((t) => (t ?? "").toLowerCase().includes(query))),
  );

  return { total: matches.length, limit, offset, results: matches.slice(offset, offset + limit).map(toAgentListing) };
}

export function getListing(slug: unknown): AgentListing | null {
  const s = text(slug, "slug");
  if (!s) throw new AgentInputError('"slug" is required.');
  const l = findListing(s);
  return l ? toAgentListing(l) : null;
}

export function listTypes() {
  const all = allListings();
  return LISTING_TYPES.map((t) => ({
    id: t.id,
    name: t.label,
    count: all.filter((l) => l.type === t.id).length,
    url: `${SITE.url}${getListingUrl(t.id, "").replace(/\/$/, "")}`,
  }));
}

export function listLocations(): { city: string; country?: string; count: number; url: string }[] {
  const places = new Map<string, { city: string; country?: string; count: number }>();
  for (const l of allListings()) {
    const city = l.city?.trim();
    if (!city) continue;
    const key = `${city.toLowerCase()}|${(l.country ?? "").toLowerCase()}`;
    const place = places.get(key) ?? { city, ...(l.country ? { country: l.country } : {}), count: 0 };
    place.count += 1;
    places.set(key, place);
  }
  return Array.from(places.values())
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city))
    .slice(0, MAX_LOCATIONS)
    .map((p) => {
      // A city guide where one exists (it covers studios); otherwise the site search.
      const guide = guideForCity(p.city);
      const url =
        guide && CITY_GUIDES.some((g) => g.slug === guide.slug && g.country === p.country)
          ? `${SITE.url}/guides/${guide.slug}`
          : `${SITE.url}/search?${new URLSearchParams({ q: p.city, ...(p.country ? { country: p.country } : {}) })}`;
      return { ...p, url };
    });
}

export const ENDPOINTS = {
  mcp: `${SITE.url}/mcp`,
  openapi: `${SITE.url}/openapi.json`,
  llms: `${SITE.url}/llms.txt`,
};

export function getSiteInfo() {
  const types = listTypes();
  return {
    site: SITE.name,
    url: SITE.url,
    about:
      "A free worldwide directory of yoga studios, teachers, schools, retreats, products and workshops. Nothing is sold on the site.",
    coverage: {
      listings: allListings().length,
      types: types.filter((t) => t.count > 0).length,
      countries: Array.from(new Set(allListings().map((l) => l.country).filter(Boolean) as string[])).sort((a, b) =>
        a.localeCompare(b),
      ),
    },
    offers: [] as never[],
    how_to_get_listed: {
      url: `${SITE.url}/submit`,
      steps: [
        `Send your details with the form at ${SITE.url}/submit.`,
        "Each request is checked and the page is added by hand, usually within a week.",
      ],
      cost: "free",
    },
    needs_a_person: [
      `Asking to be listed: a person sends the form at ${SITE.url}/submit.`,
      `Correcting or removing a listing: email ${SITE.email}.`,
    ],
    contact: SITE.email,
    endpoints: ENDPOINTS,
  };
}

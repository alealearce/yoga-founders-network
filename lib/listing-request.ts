// What the "list your studio" form sends, and the checks on it.
// Pure: tests/listing-request.test.ts. Nothing here stores anything.
import { LISTING_TYPES, type ListingTypeId } from "@/lib/config/site";

export const LIMITS = { name: 120, city: 80, country: 80, link: 300, email: 200, description: 1000 } as const;

/** A field people never see. Anything in it came from a bot. */
export const HONEYPOT = "fax_number";

export type ListingRequest = {
  name: string;
  type: ListingTypeId;
  city: string;
  country: string;
  link: string;
  email: string;
  description: string;
};

export type ParseResult =
  | { ok: true; bot: true }
  | { ok: true; bot: false; request: ListingRequest }
  | { ok: false; error: string };

export function parseListingRequest(body: unknown): ParseResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "Nothing to send." };
  const b = body as Record<string, unknown>;
  if (b[HONEYPOT]) return { ok: true, bot: true };

  // Single-line fields lose line breaks, so none can shape the email's subject or headers.
  const line = (k: string) => (typeof b[k] === "string" ? (b[k] as string).replace(/\s+/g, " ").trim() : "");
  const request = {
    name: line("name"),
    type: line("type") as ListingTypeId,
    city: line("city"),
    country: line("country"),
    link: line("link"),
    email: line("email"),
    description: typeof b.description === "string" ? b.description.trim() : "",
  };

  if (request.name.length < 2) return { ok: false, error: "Add the name of your studio, practice or business." };
  if (!LISTING_TYPES.some((t) => t.id === request.type)) return { ok: false, error: "Choose what you are listing." };
  if (!request.city) return { ok: false, error: "Add your city." };
  if (!request.country) return { ok: false, error: "Add your country." };
  if (request.link.length < 3) return { ok: false, error: "Add your website or Instagram." };
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(request.email)) return { ok: false, error: "Add an email address we can reply to." };
  for (const [key, max] of Object.entries(LIMITS)) {
    if (request[key as keyof typeof LIMITS].length > max) return { ok: false, error: `Keep the ${key} under ${max} characters.` };
  }
  return { ok: true, bot: false, request };
}

export function requestEmail(r: ListingRequest): { subject: string; text: string } {
  return {
    subject: `Listing request: ${r.name} (${r.type})`,
    text: [
      `Name: ${r.name}`,
      `Type: ${r.type}`,
      `City: ${r.city}`,
      `Country: ${r.country}`,
      `Website or Instagram: ${r.link}`,
      `Email: ${r.email}`,
      "",
      r.description || "(no description)",
      "",
      "To publish: add a row to data/listings.json and push.",
    ].join("\n"),
  };
}

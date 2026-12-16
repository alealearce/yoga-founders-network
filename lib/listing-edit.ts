// What an owner may change on their own listing, and the checks that run first.
// Pure functions with no server imports so tests/listing-edit.test.ts can run
// them directly. The route (app/api/business/update/route.ts) does the I/O.

import { z } from 'zod';
import { LISTING_LIMITS } from '@/lib/utils/listing-limits';
import { YOGA_CATEGORIES } from '@/lib/config/categories';
import { screenListing } from '@/lib/moderation/screen';

export const MAX_IMAGES = 6;
const STYLE_LABELS: string[] = YOGA_CATEGORIES.map((c) => c.label);

// Empty string becomes null; anything else must be an http(s) address.
const urlField = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? null : typeof v === 'string' ? v.trim() : v),
  z
    .string()
    .max(300)
    .refine((s) => /^https?:\/\//i.test(s) && URL.canParse(s), 'Must be a web address starting with http:// or https://')
    .nullable()
    .optional()
);

// Short text an owner may clear: an empty box is stored as null, never "".
// (The listing page's meta description is `tagline ?? description`; an empty
// string there would blank it.)
const textField = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : typeof v === 'string' ? v.trim() : v),
    z.string().max(max).nullable().optional()
  );

// zod strips unknown keys by default, so name, slug, type, city, country,
// status, owner_id, plan, is_featured, is_verified, email and invite_token
// can never reach the update through this schema.
export const ListingEditSchema = z.object({
  tagline: textField(160),
  description: z.string().trim().max(LISTING_LIMITS.description).optional(),
  website: urlField,
  phone: textField(40),
  address: textField(200),
  yoga_styles: z
    .array(z.string().refine((s) => STYLE_LABELS.includes(s), 'Unknown yoga style'))
    .max(12)
    .optional(),
  experience_levels: z.array(z.string().max(60)).max(20).optional(),
  languages: z.array(z.string().max(40)).max(40).optional(),
  yoga_alliance_id: textField(60),
  social_instagram: urlField,
  social_facebook: urlField,
  social_youtube: urlField,
  social_tiktok: urlField,
  images: z.array(z.string().max(500)).max(MAX_IMAGES).optional(),
});

export type ListingEdit = z.infer<typeof ListingEditSchema>;

/** Keeps a requested photo only if it is already on the listing or in our own bucket. */
export function allowedImages(requested: string[], existing: string[], storageBase: string): string[] {
  const base = storageBase.trim();
  const prefix = `${base}/storage/v1/object/public/listing-images/`;
  const out: string[] = [];
  for (const url of requested) {
    const ok = existing.includes(url) || (!!base && url.startsWith(prefix));
    if (ok && !out.includes(url)) out.push(url);
    if (out.length >= MAX_IMAGES) break;
  }
  return out;
}

export type EditableListing = {
  name: string;
  type: string;
  email: string;
  website?: string | null;
  description?: string | null;
  tagline?: string | null;
};

/** Reasons to refuse the edit. Empty = clean. Uses the same screen as new listings. */
export function editReasons(listing: EditableListing, edit: ListingEdit): string[] {
  return screenListing(
    {
      name: listing.name,
      type: listing.type,
      email: listing.email,
      website: edit.website !== undefined ? edit.website : listing.website,
      description: edit.description !== undefined ? edit.description : listing.description,
      tagline: edit.tagline !== undefined ? edit.tagline : listing.tagline,
    },
    { submissionsLast24h: 0, related: [] }
  );
}

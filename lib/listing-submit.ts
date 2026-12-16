// What a new listing may contain, and how it becomes a database row.
// Pure (no server imports) so tests/listing-submit.test.ts can prove that
// every answer the form asks for is kept: until 2026-12-16 the form asked for
// certification hours, product categories and notes, and the server threw all
// three away without an error.

import { z } from 'zod';
import { LISTING_LIMITS } from '@/lib/utils/listing-limits';

/** The form's starting state. A field added here must be kept by the server. */
export const EMPTY_SUBMISSION = {
  name:              '',
  type:              '',
  email:             '',
  website:           '',
  phone:             '',
  address:           '',
  city:              '',
  country:           '',
  description:       '',
  yoga_styles:       [] as string[],
  experience_levels: [] as string[],
  languages:         [] as string[],
  yoga_alliance_id:  '',
  images:            [] as string[],
  price_range:       '',
  social_instagram:  '',
  social_facebook:   '',
  social_youtube:    '',
  social_tiktok:     '',
  notes:             '',
  founder_story:     {} as Record<string, string>,
  story_opt_out:     false,
};

export type Submission = typeof EMPTY_SUBMISSION;

// "yoursite.com" is how people type it; store it as a full address.
const website = z.preprocess(
  (v) => {
    if (typeof v !== 'string') return v;
    const s = v.trim();
    return s && !/^[a-z][a-z0-9+.-]*:/i.test(s) ? `https://${s}` : s;
  },
  z
    .string()
    .max(300)
    .refine((s) => s === '' || (/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(s) && URL.canParse(s)), 'bad address')
    .optional()
);

export const SubmitSchema = z.object({
  name:        z.string().trim().min(2).max(LISTING_LIMITS.name),
  type:        z.enum(['studio', 'teacher', 'school', 'retreat', 'product', 'workshop']),
  email:       z.string().trim().email(),
  website,
  phone:       z.string().max(30).optional(),
  address:     z.string().max(200).optional(),
  city:        z.string().trim().min(2).max(100),
  country:     z.string().min(2).max(100),
  description: z.string().max(LISTING_LIMITS.description).optional(),
  yoga_styles: z.array(z.string().max(60)).max(20).optional(),
  experience_levels: z.array(z.string().max(60)).max(20).optional(),
  languages:   z.array(z.string().max(40)).max(40).optional(),
  tagline:     z.string().max(200).optional(),
  yoga_alliance_id: z.string().max(60).optional(),
  images:      z.array(z.string().url().max(500)).max(6).optional(),
  price_range: z.enum(['$', '$$', '$$$']).optional().or(z.literal('')),
  social_instagram: z.string().max(300).optional(),
  social_facebook:  z.string().max(300).optional(),
  social_youtube:   z.string().max(300).optional(),
  social_tiktok:    z.string().max(300).optional(),
  notes:       z.string().max(2000).optional(),
  founder_story: z.object({
    origin:     z.string().max(1000).optional(),
    leap:       z.string().max(1000).optional(),
    hard_truth: z.string().max(1000).optional(),
    feeling:    z.string().max(1000).optional(),
    advice:     z.string().max(1000).optional(),
  }).optional(),
  founder_images: z.array(z.string().url().max(500)).max(3).optional(),
  story_opt_out:  z.boolean().optional().default(false),
});

export type ParsedSubmission = z.infer<typeof SubmitSchema>;

const FIELD_MESSAGES: Record<string, string> = {
  name:        'Please add a name (at least 2 letters).',
  type:        'Please choose what you are listing.',
  email:       'That email address does not look right. Please check it.',
  website:     'That website address does not look right. Please check it.',
  city:        'Please add your city, or “Online” if you only teach online.',
  country:     'Please choose your country.',
  description: `Please keep the description under ${LISTING_LIMITS.description} characters.`,
  phone:       'Please keep the phone number under 30 characters.',
  notes:       'Please keep your note under 2000 characters.',
};

/** A sentence a person can act on, never a raw validation error. */
export function submitErrorMessage(error: z.ZodError): string {
  const field = String(error.issues[0]?.path?.[0] ?? '');
  return FIELD_MESSAGES[field] ?? `Please check this part of the form: ${field.replace(/_/g, ' ') || 'your answers'}.`;
}

// Accept full URLs or bare handles ("@mystudio" / "mystudio") and normalize
// to a URL, since the listing page renders these as plain hrefs.
function normalizeSocial(input: string | undefined, kind: 'instagram' | 'facebook' | 'youtube' | 'tiktok'): string | null {
  const v = input?.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (new RegExp(`^(www\\.|m\\.)?${kind}\\.com/`, 'i').test(v)) return `https://${v}`;
  const handle = v.replace(/^@/, '').replace(/^\/+/, '');
  if (kind === 'youtube') return `https://youtube.com/@${handle}`;
  if (kind === 'tiktok')  return `https://tiktok.com/@${handle}`;
  return `https://${kind}.com/${handle}`;
}

/** Blank answers dropped; null if nothing was answered. */
export function cleanFounderStory(story: ParsedSubmission['founder_story']): Record<string, string> | null {
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(story ?? {})) {
    const trimmed = value?.trim();
    if (trimmed) cleaned[key] = trimmed;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : null;
}

/**
 * The row to insert. `notes` has no column: the route puts it in the email to
 * the team. `storageBase` is trimmed because the Vercel value carries a
 * trailing newline (untrimmed it dropped every photo, 2026-08-07).
 */
export function submissionRow(s: ParsedSubmission, slug: string, storageBase: string) {
  const base = storageBase.trim();
  const own = (url: string) => !!base && url.startsWith(`${base}/storage/v1/object/public/listing-images/`);
  return {
    name:          s.name,
    slug,
    type:          s.type,
    email:         s.email,
    website:       s.website || null,
    phone:         s.phone || null,
    address:       s.address || null,
    city:          s.city,
    country:       s.country,
    description:   s.description || null,
    tagline:       s.tagline || null,
    yoga_styles:   s.yoga_styles ?? [],
    experience_levels: s.experience_levels ?? [],
    languages:     s.languages ?? [],
    yoga_alliance_id: s.yoga_alliance_id || null,
    price_range:   s.price_range || null,
    social_instagram: normalizeSocial(s.social_instagram, 'instagram'),
    social_facebook:  normalizeSocial(s.social_facebook,  'facebook'),
    social_youtube:   normalizeSocial(s.social_youtube,   'youtube'),
    social_tiktok:    normalizeSocial(s.social_tiktok,    'tiktok'),
    images:        (s.images ?? []).filter(own),
    founder_story:  cleanFounderStory(s.founder_story),
    founder_images: (s.founder_images ?? []).filter(own),
    story_opt_out:  s.story_opt_out,
    status:        'pending' as const,
    is_featured:   false,
    is_verified:   false,
    owner_id:      null,
    plan:          'free' as const,
  };
}

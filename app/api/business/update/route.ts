import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { sendAdminAutoEmail, escapeHtml } from '@/lib/email/resend';
import { getListingUrl } from '@/lib/utils/listingUrl';
import { SITE } from '@/lib/config/site';
import { ListingEditSchema, allowedImages, editReasons } from '@/lib/listing-edit';

// Owner edit. Two ways in: the emailed invite_token (no account) or a
// signed-in owner. Only the fields in ListingEditSchema can be written.

const COLUMNS =
  'id, name, slug, type, email, status, website, description, tagline, phone, address, yoga_styles, experience_levels, languages, yoga_alliance_id, ' +
  'social_instagram, social_facebook, social_youtube, social_tiktok, images';

const AuthSchema = z.object({
  token: z.string().uuid().optional(),
  slug: z.string().min(1).max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const auth = AuthSchema.safeParse(body);
    if (!auth.success) {
      return NextResponse.json({ error: 'Invalid input: token — not a valid link' }, { status: 400 });
    }
    const { token, slug } = auth.data;
    const admin = createAdminClient();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let listing: any = null;
    if (token) {
      const { data } = await admin.from('listings').select(COLUMNS).eq('invite_token', token).maybeSingle();
      listing = data;
    } else {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !slug) {
        return NextResponse.json({ error: 'Please sign in to edit this listing.' }, { status: 401 });
      }
      const { data } = await admin
        .from('listings').select(COLUMNS).eq('slug', slug).eq('owner_id', user.id).maybeSingle();
      listing = data;
    }
    if (!listing) {
      return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
    }
    if (listing.status !== 'approved' && listing.status !== 'pending') {
      return NextResponse.json({ error: 'This listing cannot be edited right now.' }, { status: 403 });
    }

    const parsed = ListingEditSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.join('.') ?? 'unknown';
      return NextResponse.json(
        { error: `Invalid input: ${field} — ${issue?.message ?? 'Invalid input'}` },
        { status: 400 }
      );
    }
    const edit = parsed.data;

    const reasons = editReasons(listing, edit);
    if (reasons.length) {
      return NextResponse.json({ error: 'We could not save this yet.', reasons }, { status: 400 });
    }

    const update: Record<string, unknown> = { ...edit };
    if (edit.images !== undefined) {
      update.images = allowedImages(
        edit.images,
        listing.images ?? [],
        process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
      );
    }
    const changed = Object.keys(update).filter(
      (k) => JSON.stringify(update[k] ?? null) !== JSON.stringify(listing[k] ?? null)
    );

    const { error: updateError } = await admin.from('listings').update(update).eq('id', listing.id);
    if (updateError) {
      console.error('[business/update] update error:', updateError);
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }

    const url = `${SITE.url}${getListingUrl(listing.type, listing.slug)}`;

    // Awaited: Vercel kills un-awaited promises. A failed email must not fail the save.
    try {
      await sendAdminAutoEmail({
        needsReview: false,
        subject: `Live, no action needed: ${listing.name} edited by its owner`,
        heading: 'Listing edited',
        intro: `The owner of <strong>${escapeHtml(listing.name)}</strong> changed their listing (${token ? 'through the emailed edit link' : 'signed in as the owner'}). <a href="${url}">${url}</a>`,
        reasons: [changed.length ? `Changed: ${changed.join(', ')}.` : 'Saved with no changes.'],
        ctaUrl: url,
        ctaLabel: 'View listing',
      });
    } catch (err) {
      console.error('[business/update] admin email failed:', err);
    }

    return NextResponse.json({ ok: true, url });
  } catch (err) {
    console.error('[business/update] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

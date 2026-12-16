import { NextRequest, NextResponse, after } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { sendWelcomeEmail, sendApprovalEmail, sendAdminAutoEmail, escapeHtml } from '@/lib/email/resend';
import { decideListing, autoSpotlight, listingPublicUrl } from '@/lib/moderation/auto';
import { SITE } from '@/lib/config/site';
import { SubmitSchema, submissionRow, submitErrorMessage } from '@/lib/listing-submit';

// The spotlight for an auto-approved listing is written after the response is
// sent (after()); it needs the same room the admin approve route has.
export const maxDuration = 300;

function slugify(name: string, city: string): string {
  const base = `${name}-${city}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SubmitSchema.safeParse(body);

    if (!parsed.success) {
      console.warn('[business/submit] refused:', parsed.error.issues[0]?.path?.join('.'), parsed.error.issues[0]?.message);
      return NextResponse.json({ error: submitErrorMessage(parsed.error) }, { status: 400 });
    }

    const { name, type, email, city, country, notes } = parsed.data;

    const supabase = createAdminClient();
    const slug = slugify(name, city ?? '');

    const row = submissionRow(parsed.data, slug, process.env.NEXT_PUBLIC_SUPABASE_URL ?? '');
    const { data: inserted, error: insertError } = await supabase
      .from('listings')
      .insert(row)
      .select('id, invite_token')
      .single();

    if (insertError || !inserted) {
      console.error('[business/submit] insert error:', insertError);
      return NextResponse.json(
        { error: 'We could not save your listing. Please try again in a minute.' },
        { status: 500 }
      );
    }

    // Auto-approve: a clean submission goes live now; a doubtful one stays
    // pending and Alejandro gets the reasons. See lib/moderation/.
    const holdReasons = await decideListing(inserted.id, {
      name, type, email, city, country,
      website: row.website, description: row.description, tagline: row.tagline, founder_story: row.founder_story,
    });
    let live = holdReasons.length === 0;
    if (live) {
      const { error: approveError } = await supabase
        .from('listings')
        .update({ status: 'approved' })
        .eq('id', inserted.id);
      if (approveError) {
        console.error('[business/submit] auto-approve update error:', approveError);
        holdReasons.push('It passed the check but could not be set live.');
        live = false;
      }
    }

    const listingUrl = listingPublicUrl(type, slug);
    const safeName = escapeHtml(name);
    const noteLines = notes?.trim() ? [`Their note: ${notes.trim()}`] : [];
    const who = `${safeName} (${type}, ${escapeHtml(city)}, ${escapeHtml(country)}), sent by ${escapeHtml(email)}`;

    // Await both (in parallel) so Vercel doesn't kill the sends; .catch keeps a failure from failing the request
    await Promise.all([
      (live ? sendApprovalEmail(email, name, listingUrl, {
        token: inserted.invite_token,
        askForStory: !row.founder_story && !row.story_opt_out,
      }) : sendWelcomeEmail(email, name)).catch((err) =>
        console.error('[business/submit] member email error:', err)
      ),
      sendAdminAutoEmail(
        live
          ? {
              needsReview: false,
              subject: `Live, no action needed: ${name}`,
              heading: 'New Listing Is Live',
              intro: `${who}. It passed the spam check and is live.`,
              reasons: noteLines,
              ctaUrl: listingUrl,
              ctaLabel: 'View the Listing',
            }
          : {
              needsReview: true,
              subject: `Needs your review: ${name}`,
              heading: 'New Listing Waiting',
              intro: `${who}. It was not put live.`,
              reasons: [...holdReasons, ...noteLines],
              ctaUrl: `${SITE.url}/admin`,
              ctaLabel: 'Review in Admin',
            }
      ).catch((err) => console.error('[business/submit] admin email error:', err)),
    ]);

    // Member Spotlight for a listing that just went live: written, checked and
    // published after the response. Skips itself when the listing does not
    // qualify; the daily pending-check retries one that failed.
    if (live) {
      after(() =>
        autoSpotlight(inserted.id).then(
          (outcome) => console.log('[business/submit] spotlight:', outcome.status, outcome.detail ?? ''),
          (err) => console.error('[business/submit] spotlight error:', err)
        )
      );
    }

    return NextResponse.json(
      {
        ok: true,
        slug,
        live,
        ...(live ? { url: listingUrl } : {}),
        // The private edit link, for the person who just made this listing. Never cache it.
        token: inserted.invite_token,
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[business/submit] error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

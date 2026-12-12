// Columns the public pages may read from `listings` with the public key.
// Since 2026-12-12 the database grants SELECT on exactly these columns to the
// anon and authenticated roles. Left out on purpose: invite_token, stripe_customer_id, stripe_subscription_id.
// invite_token is the owner's edit link: select('*') on the type pages put
// every listing's token into the page HTML, and anyone could read it through
// the public API. Never select('*') on listings with the public client.
//
// Use it as .select<string, Listing>(PUBLIC_LISTING_COLUMNS): the rows have
// every Listing field the public pages use, but not the ones left out above.
//
// Adding a column: add it here AND run in the SQL editor
//   grant select (<column>) on public.listings to anon, authenticated;
// or every page that reads listings fails with "permission denied".
export const PUBLIC_LISTING_COLUMNS =
  "id, created_at, updated_at, name, slug, type, tagline, description, " +
  "long_description, logo_url, images, website, email, phone, address, " +
  "city, country, latitude, longitude, yoga_styles, experience_levels, " +
  "languages, price_range, social_instagram, social_facebook, " +
  "social_youtube, status, is_featured, is_verified, owner_id, view_count, " +
  "rating_avg, rating_count, plan, plan_expires_at, yoga_alliance_id, " +
  "last_featured_at, social_tiktok, founder_story, founder_images, " +
  "story_opt_out, story_post_id, outreach_opt_out";

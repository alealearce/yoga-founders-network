# Yoga Founders Network

Directory of yoga studios, teachers, schools, retreats, products and workshops, plus The Journal.
[yogafoundersnetwork.com](https://yogafoundersnetwork.com), Vercel, auto-deploys from GitHub main.

**Standalone since 2026-12:** no database, no accounts, no AI calls, no scheduled jobs.

## Where the content is
- `data/listings.json`: every listing. Add or change a row and push.
- `data/posts.json`: every Journal post.
- `data/city-guides/`: rebuild with `node scripts/build-city-guides.mjs --write` after listings change.
- `public/media/`: listing and post photos.

## The one live feature
`/submit` sends a listing request to the owner by email (`app/api/list-request`).
It needs `RESEND_API_KEY` in Vercel. Nothing is stored. Add the listing by hand.

## Guards
`scripts/check-standalone.mjs` fails the build if a database, a paid service, a cron or a new API route comes back.
`npm test` checks the form's validation and the content files. `GET /api/health` checks the content and, in production, the email key.

## Design: binding
"The Warm Register": warm paper `#FAF6EF` / ink `#231E17` / violet `#5B2BB8` (lines and text only), Instrument Serif (never bold) + Manrope, 2px radius, hairline borders. Full rules in the `tailwind.config.ts` header.

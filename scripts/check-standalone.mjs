// Runs before every build (npm "prebuild"). Yoga Founders Network went
// standalone in December 2026: no database, no accounts, no AI calls, no
// scheduled jobs. The one live feature is the listing request form, which sends
// the owner one email. This check fails the build if anything else comes back
// by accident, so a monthly bill cannot return without someone deciding it.
// To bring a service back on purpose, edit the lists below in the same change.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";

const BANNED_PACKAGES = ["@supabase/", "@anthropic-ai/", "resend", "stripe", "openai", "@vercel/postgres", "@vercel/kv"];
const BANNED_IN_CODE = [
  [/(from\s+|import\(\s*|require\(\s*)["']@supabase\//, "imports Supabase"],
  [/(from\s+|import\(\s*|require\(\s*)["']@anthropic-ai\//, "imports the Anthropic SDK"],
  [/(from\s+|import\(\s*|require\(\s*)["'](resend|stripe|openai)["']/, "imports a paid service"],
  [/process\.env\.[A-Z_]*(SUPABASE|ANTHROPIC|STRIPE|OPENAI|BLOTATO)/, "reads a service key"],
  [/supabase\.co|api\.anthropic\.com|api\.stripe\.com|api\.openai\.com/, "calls a service by address"],
];
// Email is allowed in one place: the request form's route.
const EMAIL_ONLY = [/process\.env\.RESEND|api\.resend\.com/, "uses the email service outside app/api/list-request"];
const EMAIL_DIR = join("app", "api", "list-request") + sep;
const ALLOWED_API = new Set(["health", "stats", "list-request", "agent"]);

const problems = [];

function walk(dir, fn) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, fn);
    else fn(p);
  }
}

function checkFile(p) {
  if (!/\.(m|c)?(t|j)sx?$/.test(p)) return;
  const src = readFileSync(p, "utf8");
  for (const [re, why] of p.startsWith(EMAIL_DIR) ? BANNED_IN_CODE : [...BANNED_IN_CODE, EMAIL_ONLY]) {
    const m = src.match(re);
    if (m) problems.push(`${p}:${src.slice(0, m.index).split("\n").length} ${why}`);
  }
}
for (const root of ["app", "components", "lib"]) walk(root, checkFile);
for (const p of ["middleware.ts", "next.config.mjs"]) if (existsSync(p)) checkFile(p);

if (existsSync("app/api")) {
  for (const name of readdirSync("app/api")) {
    if (!ALLOWED_API.has(name)) problems.push(`app/api/${name} is a new API route; the site has only health, stats, list-request and agent (read-only)`);
  }
}

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
  if (BANNED_PACKAGES.some((b) => (b.endsWith("/") ? dep.startsWith(b) : dep === b))) problems.push(`package.json lists ${dep}`);
}

if (existsSync("vercel.json")) {
  const crons = JSON.parse(readFileSync("vercel.json", "utf8")).crons ?? [];
  if (crons.length) problems.push(`vercel.json has ${crons.length} scheduled job(s); the site has none`);
}

// The content files must be there, and every local image they name must exist.
function load(file) {
  const rows = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  if (!rows.length) problems.push(`${file} is missing or empty`);
  return rows;
}
const listings = load("data/listings.json");
const posts = load("data/posts.json");
load("data/city-guides/index.json");

// Deleted listings keep a redirect (data/removed-listings.json, read by the
// listing page). One that is back in listings.json would never show: its link
// still works but the redirect is dead weight, and a typo there hides a real row.
const removed = existsSync("data/removed-listings.json") ? JSON.parse(readFileSync("data/removed-listings.json", "utf8")) : {};
const live = new Set(listings.map((l) => l.slug));
for (const [slug, to] of Object.entries(removed)) {
  if (live.has(slug)) problems.push(`removed-listings.json: ${slug} is still in data/listings.json`);
  if (typeof to !== "string" || !to.startsWith("/")) problems.push(`removed-listings.json: ${slug} has no path to go to`);
}

function checkImages(label, fields) {
  for (const value of fields) {
    if (typeof value !== "string") continue;
    const found = value.startsWith("/") ? [value] : [];
    for (const m of value.matchAll(/(?:src=["']|\]\()(\/media\/[^"')\s]+)/g)) found.push(m[1]);
    for (const u of found) {
      if (/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(u) && !existsSync(join("public", decodeURIComponent(u)))) {
        problems.push(`${label}: image ${u} is not in public/`);
      }
    }
  }
}
for (const l of listings) checkImages(`listing ${l.slug}`, [l.logo_url, ...(l.images ?? [])]);
for (const p of posts) checkImages(`post ${p.slug}`, [p.cover_image, p.content]);

if (problems.length) {
  console.error("Yoga Founders Network is a standalone site (see scripts/check-standalone.mjs):\n" + problems.join("\n"));
  process.exit(1);
}
console.log(`standalone check: ok (${listings.length} listings, ${posts.length} posts, no database)`);

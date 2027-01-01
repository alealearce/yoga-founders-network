// Runs before every build (npm "prebuild"). Fails when a piece AI agents rely
// on has gone missing: the MCP tools, the REST routes, openapi.json, the health
// check, the robots lines, or a search that returns nothing. No network.
import { existsSync, readFileSync } from "node:fs";
import { require } from "tsx/cjs/api";

const problems = [];

function needs(file, ...patterns) {
  if (!existsSync(file)) return problems.push(`${file} is missing`);
  const src = readFileSync(file, "utf8");
  for (const p of patterns) if (!src.includes(p)) problems.push(`${file} no longer has ${p}`);
}

const TOOLS = ["search_listings", "get_listing", "list_types", "list_locations", "get_site_info"];
needs("app/mcp/route.ts", "export async function POST", ...TOOLS.map((t) => `name: "${t}"`));
for (const route of ["listings", "listings/[slug]", "types", "locations", "site"]) {
  needs(`app/api/agent/${route}/route.ts`, "export");
}
needs("app/openapi.json/route.ts", '"3.1.0"');
needs("app/.well-known/mcp.json/route.ts", "streamable-http");
needs("app/api/health/route.ts", "agent:", "searchListings({ limit: 1 })");
needs("app/robots.ts", "'/api/agent/'", "'/mcp'", "'/openapi.json'");
needs("middleware.ts", "|mcp|");

// The data itself: a search must return a listing.
try {
  // tsx's require form is the one that resolves the "@/" paths here.
  const { searchListings } = require("../lib/agent/index.ts", import.meta.url);
  if (!searchListings({ limit: 1 }).results.length) problems.push("searchListings returns nothing");
} catch (e) {
  problems.push(`lib/agent cannot run: ${e.message}`);
}

if (problems.length) {
  console.error("Agent access is broken (see scripts/check-agent.mjs):\n" + problems.join("\n"));
  process.exit(1);
}
console.log("agent check: ok");

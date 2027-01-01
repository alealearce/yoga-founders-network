// OpenAPI description of the public read-only routes under /api/agent/.
import { DEFAULT_LIMIT, MAX_LIMIT, MAX_QUERY, TYPE_IDS } from "@/lib/agent";
import { publicJson } from "@/lib/agent/http";
import { SITE } from "@/lib/config/site";

export const dynamic = "force-static";

const string = { type: "string" };
const integer = { type: "integer" };
const uri = { type: "string", format: "uri" };
const strings = { type: "array", items: string };
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const object = (properties: Record<string, unknown>, required?: string[]) => ({
  type: "object",
  properties,
  ...(required ? { required } : {}),
});
const ok = (description: string, schema: unknown) => ({
  description,
  content: { "application/json": { schema } },
});
const query = (name: string, schema: unknown, description: string) => ({ name, in: "query", required: false, schema, description });

export function GET() {
  return publicJson({
    openapi: "3.1.0",
    info: {
      title: `${SITE.name} directory`,
      version: "1.0.0",
      description: "Public, read-only yoga directory data. No key needed. The same data is served by MCP at /mcp.",
      contact: { email: SITE.email },
    },
    servers: [{ url: SITE.url }],
    paths: {
      "/api/agent/listings": {
        get: {
          operationId: "searchListings",
          summary: "Search listings",
          parameters: [
            query("query", { type: "string", maxLength: MAX_QUERY }, "One phrase matched against name, type, city, tagline and description."),
            query("type", { type: "string", enum: TYPE_IDS }, "Listing type."),
            query("city", string, "Exact city name."),
            query("region", string, "State or province as written in street addresses. Few listings record a state or province, so this finds only a few; prefer city and country."),
            query("country", string, "Full country name in English."),
            query("limit", { type: "integer", minimum: 1, maximum: MAX_LIMIT, default: DEFAULT_LIMIT }, "Page size."),
            query("offset", { type: "integer", minimum: 0, default: 0 }, "Rows to skip."),
          ],
          responses: {
            "200": ok("Matching listings", object({ total: integer, limit: integer, offset: integer, results: { type: "array", items: ref("Listing") } }, ["total", "limit", "offset", "results"])),
            "400": ok("A parameter is wrong", ref("Error")),
          },
        },
      },
      "/api/agent/listings/{slug}": {
        get: {
          operationId: "getListing",
          summary: "One listing",
          parameters: [{ name: "slug", in: "path", required: true, schema: string }],
          responses: { "200": ok("The listing", ref("Listing")), "404": ok("No such listing", ref("Error")) },
        },
      },
      "/api/agent/types": {
        get: {
          operationId: "listTypes",
          summary: "Listing types",
          responses: { "200": ok("Types with counts", object({ types: { type: "array", items: object({ id: string, name: string, count: integer, url: uri }, ["id", "name", "count", "url"]) } }, ["types"])) },
        },
      },
      "/api/agent/locations": {
        get: {
          operationId: "listLocations",
          summary: "Cities covered (top 200 by count)",
          responses: { "200": ok("Cities with counts", object({ locations: { type: "array", items: object({ city: string, country: string, count: integer, url: uri }, ["city", "count", "url"]) } }, ["locations"])) },
        },
      },
      "/api/agent/site": {
        get: {
          operationId: "getSiteInfo",
          summary: "About the site and how to get listed",
          responses: { "200": ok("Site information", ref("SiteInfo")) },
        },
      },
    },
    components: {
      schemas: {
        Error: object({ error: string }, ["error"]),
        Listing: object(
          {
            slug: string,
            name: string,
            type: { type: "string", enum: TYPE_IDS },
            type_name: string,
            summary: { type: "string", maxLength: 500 },
            url: uri,
            address: object({ street: string, city: string, country: string }),
            geo: object({ lat: { type: "number" }, lng: { type: "number" } }, ["lat", "lng"]),
            phone: string,
            email: string,
            website: string,
            price_range: string,
            languages: strings,
            verified: { type: "boolean" },
            details: object({
              yoga_styles: strings,
              experience_levels: strings,
              yoga_alliance_id: string,
              social: object({ instagram: string, facebook: string, youtube: string, tiktok: string }),
            }),
            updated_at: { type: "string", format: "date-time" },
          },
          ["slug", "name", "type", "type_name", "url"],
        ),
        SiteInfo: object(
          {
            site: string,
            url: uri,
            about: string,
            coverage: object({ listings: integer, types: integer, countries: strings }),
            offers: { type: "array", items: object({ name: string, price: { type: "number" }, currency: string, billing: string, url: uri, includes: strings }) },
            how_to_get_listed: object({ url: uri, steps: strings, cost: string }),
            needs_a_person: strings,
            contact: string,
            endpoints: object({ mcp: uri, openapi: uri, llms: uri }),
          },
          ["site", "url", "about", "coverage", "offers"],
        ),
      },
    },
  });
}

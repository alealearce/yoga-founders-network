// The MCP server: Streamable HTTP, stateless, plain JSON replies, written by
// hand so it needs no package. It serves both generations of the protocol:
// 2026-07-28 (each request carries its version in _meta, no handshake) and the
// earlier initialize handshake. https://modelcontextprotocol.io/specification
// Read-only and public: no cookies, no sign-in, no writes.
import {
  AgentInputError, getListing, getSiteInfo, listLocations, listTypes, searchListings,
  MAX_LIMIT, MAX_QUERY, SEARCH_KEYS, TYPE_IDS,
} from "@/lib/agent";
import { ALL_VERSIONS, LEGACY_VERSIONS, MODERN_VERSIONS, SERVER_INFO } from "@/lib/agent/card";

export const dynamic = "force-dynamic";

const INSTRUCTIONS =
  "Read-only directory of yoga studios, teachers, schools, retreat centers, products and workshops worldwide. " +
  "Use search_listings (filter by type, city, country) then get_listing for one entry. list_types and " +
  "list_locations show what is covered. get_site_info explains how a business gets listed (free, by a person).";

const ANNOTATIONS = { readOnlyHint: true, openWorldHint: false };
const NO_ARGS = { type: "object", properties: {}, additionalProperties: false };

const str = (description: string) => ({ type: "string", maxLength: MAX_QUERY, description });

const TOOLS = [
  {
    name: "search_listings",
    title: "Search yoga listings",
    description:
      "Returns { total, limit, offset, results } of yoga studios, teachers, schools, retreats, products and " +
      "workshops. Use it to find listings by place, type or words. query is one plain phrase matched against " +
      "name, type, city, tagline and description, so put places in city or country, not in query. " +
      'Example: {"type":"studio","city":"Vancouver","limit":5}',
    inputSchema: {
      type: "object",
      properties: {
        query: str("Words to find, as one phrase, e.g. \"prenatal\"."),
        type: { type: "string", enum: TYPE_IDS, description: "Listing type." },
        city: str("Exact city name, e.g. \"Toronto\"."),
        region: str("State or province as written in street addresses, e.g. \"BC\". Few listings record a state or province, so this finds only a few; prefer city and country."),
        country: str("Full country name in English, e.g. \"Canada\"."),
        limit: { type: "integer", minimum: 1, maximum: MAX_LIMIT, default: 10 },
        offset: { type: "integer", minimum: 0, default: 0 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_listing",
    title: "Get one listing",
    description:
      "Returns one listing by slug: summary, address, coordinates, contact details, website, price range, " +
      "languages, yoga styles and page URL, where the listing has them. Get the slug from search_listings. " +
      'Example: {"slug":"susan-horning-unity-yoga-vancouver"}',
    inputSchema: {
      type: "object",
      properties: { slug: str("The listing's slug.") },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "list_types",
    title: "List listing types",
    description:
      "Returns the listing types with the number of listings and the directory page of each. Use it to see " +
      "what can be searched. Example: {}",
    inputSchema: NO_ARGS,
  },
  {
    name: "list_locations",
    title: "List cities covered",
    description:
      "Returns up to 200 cities with country, number of listings and a page URL, most listings first. Use it " +
      "to check whether a place is covered and how it is spelled. Example: {}",
    inputSchema: NO_ARGS,
  },
  {
    name: "get_site_info",
    title: "About this directory",
    description:
      "Returns what the site is, its coverage, how to get listed (free), which steps need a person, the " +
      "contact email and the other endpoints. Nothing is for sale. Example: {}",
    inputSchema: NO_ARGS,
  },
].map((t) => ({ ...t, annotations: ANNOTATIONS }));

type Args = Record<string, unknown>;

/** Runs one tool. Returns undefined for a name we do not have. */
function run(name: string, args: Args): Record<string, unknown> | undefined {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return undefined;
  const allowed = Object.keys(tool.inputSchema.properties ?? {});
  const extra = Object.keys(args).find((k) => !allowed.includes(k));
  if (extra) {
    throw new AgentInputError(`${name} has no argument "${extra}". Allowed: ${allowed.join(", ") || "none"}.`);
  }
  switch (name) {
    case "search_listings":
      return searchListings(Object.fromEntries(SEARCH_KEYS.map((k) => [k, args[k]])));
    case "get_listing": {
      const listing = getListing(args.slug);
      if (!listing) throw new AgentInputError(`No listing has the slug "${String(args.slug)}". Find one with search_listings.`);
      return { ...listing };
    }
    case "list_types":
      return { types: listTypes() };
    case "list_locations":
      return { locations: listLocations() };
    case "get_site_info":
      return getSiteInfo();
    default:
      return undefined;
  }
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Max-Age": "86400",
};

interface Reply {
  status: number;
  body: Record<string, unknown> | null;
}

const isObject = (v: unknown): v is Args => typeof v === "object" && v !== null && !Array.isArray(v);

const fail = (id: unknown, code: number, message: string, status = 200, data?: unknown): Reply => ({
  status,
  body: { jsonrpc: "2.0", id: id ?? null, error: { code, message, ...(data ? { data } : {}) } },
});

const unsupported = (id: unknown, requested: string) =>
  fail(id, -32022, "Unsupported protocol version", 400, { supported: ALL_VERSIONS, requested });

/** Header values that are not plain ASCII arrive as =?base64?...?= */
function decodeHeader(value: string): string {
  const m = value.match(/^=\?base64\?(.*)\?=$/);
  return m ? Buffer.from(m[1], "base64").toString("utf8") : value;
}

function handle(message: unknown, headers: Headers): Reply {
  if (!isObject(message) || message.jsonrpc !== "2.0") return fail(null, -32600, "Invalid request", 400);
  const { method, id } = message;
  // A notification, or a reply from the client: accepted, nothing to say.
  if (typeof method !== "string") {
    return "result" in message || "error" in message ? { status: 202, body: null } : fail(id, -32600, "Invalid request", 400);
  }
  if (id === undefined) return { status: 202, body: null };
  if (message.params !== undefined && !isObject(message.params)) return fail(id, -32602, "params must be an object");
  const params: Args = (message.params as Args | undefined) ?? {};

  const meta = isObject(params._meta) ? params._meta : {};
  const metaVersion = meta["io.modelcontextprotocol/protocolVersion"];
  const headerVersion = headers.get("mcp-protocol-version");
  const modern = metaVersion !== undefined || (!!headerVersion && MODERN_VERSIONS.includes(headerVersion)) || method === "server/discover";

  if (modern) {
    if (typeof metaVersion !== "string" || !isObject(meta["io.modelcontextprotocol/clientCapabilities"])) {
      return fail(id, -32602, "params._meta needs io.modelcontextprotocol/protocolVersion and clientCapabilities", 400);
    }
    if (!MODERN_VERSIONS.includes(metaVersion)) return unsupported(id, metaVersion);
    const mirrored: [string, unknown][] = [["mcp-protocol-version", metaVersion], ["mcp-method", method]];
    if (method === "tools/call") mirrored.push(["mcp-name", params.name]);
    for (const [header, expected] of mirrored) {
      const got = headers.get(header);
      if (got === null || decodeHeader(got) !== expected) {
        return fail(id, -32020, `Header mismatch: ${header} is missing or differs from the request body`, 400);
      }
    }
  } else if (headerVersion && method !== "initialize" && !LEGACY_VERSIONS.includes(headerVersion)) {
    return unsupported(id, headerVersion);
  }

  // 2026-07-28 wants resultType on every result and cache hints on discovery and lists.
  const ok = (result: Record<string, unknown>, cached = false): Reply => ({
    status: 200,
    body: {
      jsonrpc: "2.0",
      id,
      result: modern
        ? {
            resultType: "complete",
            ...result,
            ...(cached ? { ttlMs: 300_000, cacheScope: "public" } : {}),
            _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO },
          }
        : result,
    },
  });

  if (method === "initialize" && !modern) {
    const asked = params.protocolVersion;
    if (typeof asked !== "string") return fail(id, -32602, "initialize needs params.protocolVersion");
    return ok({
      protocolVersion: LEGACY_VERSIONS.includes(asked) ? asked : LEGACY_VERSIONS[0],
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
      instructions: INSTRUCTIONS,
    });
  }
  if (method === "server/discover") {
    return ok({ supportedVersions: MODERN_VERSIONS, capabilities: { tools: {} }, instructions: INSTRUCTIONS }, true);
  }
  if (method === "ping") return ok({});
  if (method === "tools/list") return ok({ tools: TOOLS }, true);

  if (method === "tools/call") {
    const { name } = params;
    const args = params.arguments ?? {};
    if (typeof name !== "string") return fail(id, -32602, "tools/call needs params.name");
    if (!isObject(args)) return fail(id, -32602, "params.arguments must be an object");
    try {
      const out = run(name, args);
      if (!out) return fail(id, -32602, `Unknown tool: ${name}`);
      return ok({ content: [{ type: "text", text: JSON.stringify(out) }], structuredContent: out, isError: false });
    } catch (e) {
      if (!(e instanceof AgentInputError)) {
        console.error("mcp tool failed", name, e);
        return fail(id, -32603, "Internal error", modern ? 500 : 200);
      }
      return ok({ content: [{ type: "text", text: e.message }], isError: true });
    }
  }

  return fail(id, -32601, "Method not found", modern ? 404 : 200);
}

function send({ status, body }: Reply | { status: number; body: unknown }) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { ...CORS, "Cache-Control": "no-store", ...(body === null ? {} : { "Content-Type": "application/json" }) },
  });
}

export async function POST(request: Request) {
  let message: unknown;
  try {
    message = await request.json();
  } catch {
    return send(fail(null, -32700, "Parse error", 400));
  }

  // Batches existed in 2025-03-26 only.
  if (Array.isArray(message)) {
    if (message.length === 0 || message.length > 10) return send(fail(null, -32600, "A batch holds 1 to 10 messages", 400));
    const replies = message.map((m) => handle(m, request.headers).body).filter(Boolean);
    return send(replies.length ? { status: 200, body: replies } : { status: 202, body: null });
  }

  return send(handle(message, request.headers));
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

function notAllowed() {
  return new Response(null, { status: 405, headers: { ...CORS, Allow: "POST" } });
}

export const GET = notAllowed;
export const DELETE = notAllowed;

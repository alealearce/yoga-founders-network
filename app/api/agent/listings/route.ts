import { AgentInputError, SEARCH_KEYS, searchListings } from "@/lib/agent";
import { publicJson } from "@/lib/agent/http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    return publicJson(searchListings(Object.fromEntries(SEARCH_KEYS.map((k) => [k, params.get(k) ?? undefined]))));
  } catch (e) {
    if (e instanceof AgentInputError) return publicJson({ error: e.message }, 400);
    throw e;
  }
}

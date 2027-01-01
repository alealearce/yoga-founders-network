// The "For agents" section of llms.txt and llms-full.txt.
import { ENDPOINTS } from "@/lib/agent";
import { TOOL_NAMES } from "@/lib/agent/card";
import { SITE } from "@/lib/config/site";

export const FOR_AGENTS = `## For agents

Read-only, no key needed.

- MCP server (Streamable HTTP, POST): ${ENDPOINTS.mcp}
- MCP tools: ${TOOL_NAMES.join(", ")}
- REST: ${SITE.url}/api/agent/listings, ${SITE.url}/api/agent/listings/{slug}, ${SITE.url}/api/agent/types, ${SITE.url}/api/agent/locations, ${SITE.url}/api/agent/site
- OpenAPI: ${ENDPOINTS.openapi}`;

// Domain-level discovery: an AI Catalog that points at the MCP Server Card.
import { publicJson } from "@/lib/agent/http";
import { SITE } from "@/lib/config/site";

export const dynamic = "force-static";

export function GET() {
  return publicJson(
    {
      specVersion: "1.0",
      entries: [
        {
          identifier: `urn:air:${SITE.domain}:mcp:directory`,
          type: "application/mcp-server-card+json",
          url: `${SITE.url}/mcp/server-card`,
        },
      ],
    },
    200,
    "application/ai-catalog+json",
  );
}

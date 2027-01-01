// MCP Server Card (SEP-2127), at the location it reserves: <mcp-url>/server-card.
import { ENDPOINTS } from "@/lib/agent";
import { ALL_VERSIONS, SERVER_DESCRIPTION, SERVER_INFO } from "@/lib/agent/card";
import { publicJson } from "@/lib/agent/http";
import { SITE } from "@/lib/config/site";

export const dynamic = "force-static";

export function GET() {
  return publicJson(
    {
      $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
      name: "com.yogafoundersnetwork/directory",
      title: SERVER_INFO.title,
      description: SERVER_DESCRIPTION,
      version: SERVER_INFO.version,
      websiteUrl: SITE.url,
      remotes: [{ type: "streamable-http", url: ENDPOINTS.mcp, supportedProtocolVersions: ALL_VERSIONS }],
    },
    200,
    "application/mcp-server-card+json",
  );
}

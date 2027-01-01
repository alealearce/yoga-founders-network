// A small card saying where the MCP server is, at the path many clients try.
import { ENDPOINTS } from "@/lib/agent";
import { SERVER_DESCRIPTION, SERVER_INFO, TOOL_NAMES } from "@/lib/agent/card";
import { publicJson } from "@/lib/agent/http";

export const dynamic = "force-static";

export function GET() {
  return publicJson({
    name: SERVER_INFO.title,
    description: SERVER_DESCRIPTION,
    endpoint: ENDPOINTS.mcp,
    transport: "streamable-http",
    tools: TOOL_NAMES,
    openapi: ENDPOINTS.openapi,
  });
}

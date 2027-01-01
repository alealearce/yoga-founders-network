// Who the MCP server is. Read by /mcp and by the discovery files.
import { SITE } from "@/lib/config/site";

export const MODERN_VERSIONS = ["2026-07-28"];
export const LEGACY_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
export const ALL_VERSIONS = [...MODERN_VERSIONS, ...LEGACY_VERSIONS];

export const SERVER_INFO = { name: "yoga-founders-network", title: SITE.name, version: "1.0.0" };
export const SERVER_DESCRIPTION = "Search yoga studios, teachers, schools, retreats, products and workshops. Read-only.";
export const TOOL_NAMES = ["search_listings", "get_listing", "list_types", "list_locations", "get_site_info"] as const;

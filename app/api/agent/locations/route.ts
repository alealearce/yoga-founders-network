import { listLocations } from "@/lib/agent";
import { publicJson } from "@/lib/agent/http";

export const dynamic = "force-static";

export function GET() {
  return publicJson({ locations: listLocations() });
}

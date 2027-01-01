import { AgentInputError, getListing } from "@/lib/agent";
import { publicJson } from "@/lib/agent/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const listing = getListing(slug);
    return listing ? publicJson(listing) : publicJson({ error: "No listing has that slug." }, 404);
  } catch (e) {
    if (e instanceof AgentInputError) return publicJson({ error: e.message }, 400);
    throw e;
  }
}

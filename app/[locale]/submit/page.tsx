import type { Metadata } from "next";
import { SITE, DEFAULT_OG_IMAGE, LISTING_TYPES } from "@/lib/config/site";
import RequestForm from "./RequestForm";

const DESCRIPTION =
  "Ask to have your yoga studio, teaching practice, school, retreat, product or workshop listed. Free. Requests are checked and added by hand.";

export const metadata: Metadata = {
  title: "List Your Studio or Practice",
  description: DESCRIPTION,
  alternates: { canonical: `${SITE.url}/submit` },
  openGraph: {
    title: `List Your Studio or Practice — ${SITE.name}`,
    description: DESCRIPTION,
    url: `${SITE.url}/submit`,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const initialType = LISTING_TYPES.some((t) => t.id === type) ? type! : "";

  return (
    <div className="bg-bg">
      <div className="max-w-xl mx-auto px-6 pt-32 pb-24">
        <h1 className="font-serif text-display-sm text-on-surface mb-4">List your studio or practice</h1>
        <p className="font-sans text-base text-on-surface-variant leading-relaxed mb-10">
          Send us the details. We check each request and add the page by hand, usually within a week. It is free.
        </p>
        <RequestForm initialType={initialType} />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/server";
import { SITE } from "@/lib/config/site";
import EditListingForm from "@/components/listing/EditListingForm";
import { toEditableValues, EDIT_COLUMNS } from "@/components/listing/editListingValues";

export const metadata: Metadata = {
  title: "Edit your listing",
  robots: { index: false, follow: false },
};

export default async function EditListingPage(props: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await props.searchParams;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let listing: any = null;
  if (token) {
    const { data } = await createAdminClient()
      .from("listings")
      .select(EDIT_COLUMNS)
      .eq("invite_token", token)
      .maybeSingle();
    listing = data;
  }

  if (!token || !listing) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-6">
        <div className="max-w-md text-center py-20">
          <h1 className="font-serif text-display-sm text-on-surface mb-4">This link is invalid</h1>
          <p className="font-sans text-base text-on-surface-variant leading-relaxed">
            We could not find a listing for this link. It may have been copied incorrectly. Email us at{" "}
            <a href={`mailto:${SITE.email}`} className="text-primary underline">{SITE.email}</a>{" "}
            and we will sort it out.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg px-6 py-24">
      <div className="max-w-2xl mx-auto">
        <EditListingForm token={token} name={listing.name} type={listing.type} initial={toEditableValues(listing)} />
      </div>
    </div>
  );
}

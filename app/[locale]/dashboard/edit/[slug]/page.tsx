import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditListingForm from "@/components/listing/EditListingForm";
import { toEditableValues, EDIT_COLUMNS } from "@/components/listing/editListingValues";

export const metadata = {
  title: "Edit your listing",
  robots: { index: false },
};

export default async function DashboardEditPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=/dashboard/edit/${encodeURIComponent(slug)}`);

  const { data } = await supabase
    .from("listings")
    .select(EDIT_COLUMNS)
    .eq("slug", slug)
    .eq("owner_id", user.id)
    .maybeSingle();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const listing = data as any;

  if (!listing) notFound();

  return (
    <div className="min-h-screen bg-bg px-6 py-24">
      <div className="max-w-2xl mx-auto">
        <EditListingForm slug={listing.slug} name={listing.name} type={listing.type} initial={toEditableValues(listing)} />
      </div>
    </div>
  );
}

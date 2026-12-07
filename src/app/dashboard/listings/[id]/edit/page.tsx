import { ListingForm } from "@/components/dashboard/ListingForm";

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ListingForm listingId={id} />;
}

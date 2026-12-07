import { RoommateListingForm } from "@/components/roommates/RoommateListingForm";

export default async function EditRoommateListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RoommateListingForm listingId={id} />;
}

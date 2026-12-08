import { ListingForm } from "@/components/dashboard/ListingForm";

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<{ duplicate?: string | string[] }>;
}) {
  const params = await searchParams;
  const duplicateListingId = Array.isArray(params.duplicate) ? params.duplicate[0] : params.duplicate;
  return <ListingForm duplicateListingId={duplicateListingId} />;
}

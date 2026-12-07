import { notFound } from "next/navigation";
import { ListingDetails } from "@/components/listings/ListingDetails";
import { getListing, getReviews } from "@/lib/api";

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) notFound();
  const reviews = await getReviews(id);
  return <ListingDetails listing={listing} reviews={reviews} />;
}

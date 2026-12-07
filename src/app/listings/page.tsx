import { parseListingFilters } from "@/lib/listing-filters";
import { ListingsView } from "@/components/listings/ListingsView";

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseListingFilters(await searchParams);
  return <ListingsView initialFilters={filters} />;
}

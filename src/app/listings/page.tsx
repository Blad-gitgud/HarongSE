import { parseListingFilters } from "@/lib/listing-filters";
import { isListingSort, type ListingSort } from "@/lib/sort";
import { ListingsView } from "@/components/listings/ListingsView";

export default async function ListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseListingFilters(params);
  const requestedSort = Array.isArray(params.sort) ? params.sort[0] : params.sort;
  const initialSort: ListingSort = isListingSort(requestedSort) ? requestedSort : "closest";
  return <ListingsView initialFilters={filters} initialSort={initialSort} />;
}

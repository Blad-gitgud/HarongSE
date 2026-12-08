import { distanceInKm } from "@/lib/api";
import type { Listing } from "@/types";

export type ListingSort =
  | "closest"
  | "price-asc"
  | "price-desc"
  | "top-rated"
  | "recently-updated";

export const LISTING_SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "closest", label: "Closest to NCF" },
  { value: "price-asc", label: "Price low to high" },
  { value: "price-desc", label: "Price high to low" },
  { value: "top-rated", label: "Top rated" },
  { value: "recently-updated", label: "Recently updated" },
];

export function isListingSort(value: string | undefined): value is ListingSort {
  return LISTING_SORT_OPTIONS.some((option) => option.value === value);
}

export function sortListings(
  listings: Listing[],
  sort: ListingSort = "closest",
): Listing[] {
  return listings
    .map((listing, index) => ({ listing, index }))
    .sort((a, b) => {
      let difference = 0;
      if (sort === "closest") {
        difference =
          distanceInKm(a.listing.lat, a.listing.lng) -
          distanceInKm(b.listing.lat, b.listing.lng);
      } else if (sort === "price-asc") {
        difference = a.listing.price - b.listing.price;
      } else if (sort === "price-desc") {
        difference = b.listing.price - a.listing.price;
      } else if (sort === "top-rated") {
        difference = b.listing.rating - a.listing.rating;
      } else {
        const aTime = Date.parse(a.listing.updatedAt ?? "");
        const bTime = Date.parse(b.listing.updatedAt ?? "");
        difference = Number.isNaN(aTime)
          ? Number.isNaN(bTime) ? 0 : 1
          : Number.isNaN(bTime) ? -1 : bTime - aTime;
      }
      return difference || a.index - b.index;
    })
    .map(({ listing }) => listing);
}

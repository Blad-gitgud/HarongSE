import { describe, expect, it } from "vitest";
import { sortListings, type ListingSort } from "@/lib/sort";
import type { Listing } from "@/types";

function listing(
  id: string,
  price: number,
  rating: number,
  lat: number,
  updatedAt: string,
): Listing {
  return {
    id,
    ownerId: "owner",
    name: id,
    description: "",
    type: "Room",
    street: "Peñafrancia Ave",
    price,
    roomSharing: ["Private"],
    facilities: [],
    safety: [],
    vacancy: "Available",
    rating,
    ratingCount: 0,
    updatedAt,
    lat,
    lng: 123.195,
    contact: "",
  };
}

const listings = [
  listing("middle", 4000, 4, 13.623, "2026-12-02T00:00:00.000Z"),
  listing("cheap", 2000, 3, 13.624, "2026-12-03T00:00:00.000Z"),
  listing("top", 4000, 5, 13.622, "2026-12-01T00:00:00.000Z"),
];

describe("sortListings", () => {
  it.each([
    ["closest", ["top", "middle", "cheap"]],
    ["price-asc", ["cheap", "middle", "top"]],
    ["price-desc", ["middle", "top", "cheap"]],
    ["top-rated", ["top", "middle", "cheap"]],
    ["recently-updated", ["cheap", "middle", "top"]],
  ] satisfies [ListingSort, string[]][])("sorts by %s", (sort, expected) => {
    expect(sortListings(listings, sort).map(({ id }) => id)).toEqual(expected);
  });

  it("preserves input order for ties and does not mutate the input", () => {
    const tied = [listings[1], listings[0]];
    expect(sortListings(tied, "price-asc")).toEqual(tied);
    expect(tied.map(({ id }) => id)).toEqual(["cheap", "middle"]);
  });
});

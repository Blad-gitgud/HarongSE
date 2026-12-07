import { describe, expect, it } from "vitest";
import { LISTINGS } from "@/data/demo";
import { filterListings } from "@/lib/api";

describe("listing filters", () => {
  it("filters by street and inclusive price range", () => {
    const results = filterListings(LISTINGS, {
      street: "Peñafrancia Ave",
      minPrice: 3000,
      maxPrice: 5000,
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((listing) =>
      listing.street === "Peñafrancia Ave" &&
      listing.price >= 3000 &&
      listing.price <= 5000,
    )).toBe(true);
  });

  it("requires every selected facility and can limit to available places", () => {
    const results = filterListings(LISTINGS, {
      facilities: ["Water", "Kitchen"],
      availableOnly: true,
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((listing) =>
      listing.vacancy === "Available" &&
      listing.facilities.includes("Water") &&
      listing.facilities.includes("Kitchen"),
    )).toBe(true);
  });

  it("does not include hidden listings", () => {
    expect(filterListings(LISTINGS).some((listing) => listing.hidden)).toBe(false);
  });
});

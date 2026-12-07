import { describe, expect, it } from "vitest";
import { LISTINGS } from "@/data/demo";
import { evaluateListingFlags, newFlagReasons } from "@/lib/flags";
import type { Listing, User } from "@/types";

const now = new Date("2026-12-01T00:00:00.000Z");
const owner: User = {
  id: "test-owner",
  name: "Sample Owner",
  email: "owner@example.test",
  role: "owner",
  createdAt: "2026-11-30T00:00:00.000Z",
};

function listing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: "candidate",
    ownerId: owner.id,
    name: "Sample rooms",
    description: "A normal sample listing.",
    type: "Dormitory",
    street: "Jacob St.",
    price: 4000,
    roomSharing: ["Shared 2"],
    facilities: ["Water"],
    safety: [],
    vacancy: "Available",
    rating: 0,
    ratingCount: 0,
    lat: 13.6218,
    lng: 123.1948,
    contact: "09170000000",
    ...overrides,
  };
}

describe("system listing flags", () => {
  it("flags prices outside 50%-200% of at least three comparable listings", () => {
    const comparable = [3500, 4000, 4500].map((price, index) =>
      listing({ id: `existing-${index}`, ownerId: "other", price }),
    );
    expect(evaluateListingFlags(listing({ price: 1000 }), comparable, [owner], now))
      .toContain("Price is less than 50% of the median for the same street and type.");
    expect(evaluateListingFlags(listing({ price: 10000 }), comparable, [owner], now))
      .toContain("Price is more than 200% of the median for the same street and type.");
  });

  it("flags a reused phone number belonging to a different owner", () => {
    const otherOwnerListing = listing({
      id: "other-listing",
      ownerId: "different-owner",
      contact: "0917 000 0000",
    });
    expect(evaluateListingFlags(listing(), [otherOwnerListing], [owner], now))
      .toContain("Contact number is also used by a different owner's listing.");
  });

  it("flags an owner younger than seven days after their third listing", () => {
    const existing = [0, 1].map((index) =>
      listing({ id: `existing-${index}`, ownerId: owner.id }),
    );
    expect(evaluateListingFlags(listing(), existing, [owner], now))
      .toContain("A recently created owner account has posted 3 or more listings.");
  });

  it("flags payment-first phrases once even if they occur in both name and description", () => {
    const result = evaluateListingFlags(
      listing({ name: "Pay first rooms", description: "Pay first before viewing." }),
      [],
      [owner],
      now,
    );
    expect(result).toEqual(["Name or description contains payment-first wording."]);
  });

  it("does not create duplicate open flags for a rule already recorded", () => {
    const reason = "Name or description contains payment-first wording.";
    expect(newFlagReasons([reason, reason], [reason])).toEqual([]);
    expect(newFlagReasons([reason, reason])).toEqual([reason]);
  });

  it("does not flag normal listings", () => {
    expect(evaluateListingFlags(listing(), [], [owner], now)).toEqual([]);
    expect(evaluateListingFlags(LISTINGS[0], LISTINGS.filter((item) => item.id !== LISTINGS[0].id), [], now)).toEqual([]);
  });
});

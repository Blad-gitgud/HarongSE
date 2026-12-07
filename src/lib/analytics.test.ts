import { describe, expect, it } from "vitest";
import { aggregate, MIN_GROUP, toAnalyticsCsv } from "@/lib/analytics";
import { LISTINGS } from "@/data/demo";
import type { Listing, Report } from "@/types";

function listing(index: number, vacancy: "Available" | "Full", price: number): Listing {
  return {
    ...LISTINGS[0],
    id: `test-${index}`,
    name: `Private sample name ${index}`,
    contact: `555-${index}`,
    street: "Peñafrancia Ave",
    type: "Room",
    price,
    vacancy,
    hidden: false,
  };
}

const reports: Report[] = [
  {
    id: "report-a",
    targetType: "listing",
    targetId: "test-0",
    listingId: "test-0",
    source: "user",
    reason: ["Scam"],
    status: "open",
    details: "Private message contents",
    reporterId: "charlie",
    createdAt: "2026-12-01",
  },
];

describe("analytics aggregation", () => {
  it("suppresses any group with fewer than MIN_GROUP listings", () => {
    const result = aggregate([listing(1, "Available", 4000)], reports, {}, MIN_GROUP);
    expect(result.averagePricePerStreet[0].suppressed).toBe(true);
    expect(result.averagePricePerStreet[0].value).toBeNull();
    expect(result.averagePricePerStreet[0].count).toBe(1);
    expect(result.suppressed).toBe(true);
    expect(result.activeListings).toBe(0);
    expect(MIN_GROUP).toBe(5);
  });

  it("computes listing averages and vacancy rates from visible filtered listings", () => {
    const listings = [
      listing(1, "Available", 3000),
      listing(2, "Available", 4000),
      listing(3, "Full", 5000),
      listing(4, "Available", 6000),
      listing(5, "Full", 7000),
    ];
    const result = aggregate(listings, reports, { type: "Room" });
    expect(result.averagePrice).toBe(5000);
    expect(result.vacancyRate).toBe(0.6);
    expect(result.activeListings).toBe(5);
    expect(result.suppressed).toBe(false);
    expect(result.averagePricePerStreet[0].value).toBe(5000);
    expect(result.vacancyRatePerStreet[0].value).toBe(0.6);
  });

  it("exports aggregate columns only and suppresses small categories", () => {
    const result = aggregate([listing(1, "Available", 4000)], reports);
    const csv = toAnalyticsCsv(result);
    expect(csv).toContain('"n<5"');
    expect(csv).not.toContain("Private sample name");
    expect(csv).not.toContain("555-");
    expect(csv).not.toContain("Private message contents");
  });
});

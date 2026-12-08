import { describe, expect, it } from "vitest";
import { LISTINGS } from "@/data/demo";
import { simulateReply } from "@/lib/simulateReply";

describe("automated demo replies", () => {
  const listing = LISTINGS.find((item) => item.vacancy === "Available")!;

  it.each([
    ["Is it vacant?", /available/i],
    ["What are the rules and curfew?", /curfew/i],
    ["How much is the rate?", /₱/],
    ["Can I come for a viewing?", /visit/i],
    ["Should I pay a deposit first?", /visit first/i],
    ["Do you have Wi-Fi?", /Wi-Fi/i],
  ])("routes %s to a relevant reply", (message, expected) => {
    expect(simulateReply(message, listing)).toMatch(expected);
  });

  it("uses the listing data and gives full listings a consistent reply", () => {
    expect(simulateReply("How much?", listing)).toContain(listing.price.toLocaleString());
    const fullListing = LISTINGS.find((item) => item.vacancy === "Full")!;
    expect(simulateReply("Is it available?", fullListing)).toMatch(/full/i);
  });
});

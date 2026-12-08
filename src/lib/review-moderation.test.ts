import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LISTINGS } from "@/data/demo";
import { getModerationState, getReviews, makeModerationDecision, saveUserReport } from "@/lib/api";
import { DEMO_STORAGE_KEYS } from "@/lib/storage";
import type { Review } from "@/types";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();
  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  getItem(key: string) { return this.values.get(key) ?? null; }
  key(index: number) { return Array.from(this.values.keys())[index] ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

describe("review moderation persistence", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { localStorage: new MemoryStorage(), dispatchEvent: vi.fn() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("removes a review, updates the public average, and writes one moderation log", async () => {
    const listing = { ...LISTINGS[0], rating: 3, ratingCount: 2, photos: undefined };
    const reviews: Review[] = [
      { id: "review-a", listingId: listing.id, author: "A", rating: 5, comment: "Good", createdAt: "2026-12-01" },
      { id: "review-b", listingId: listing.id, author: "B", rating: 1, comment: "Reported", createdAt: "2026-12-02" },
    ];
    window.localStorage.setItem(DEMO_STORAGE_KEYS.listings, JSON.stringify([listing]));
    window.localStorage.setItem(DEMO_STORAGE_KEYS.reviews, JSON.stringify(reviews));
    expect(await saveUserReport("review", "review-b", listing.id, "charlie", "Spam", "")).toBe(true);
    const report = getModerationState().reports.find((item) => item.kind === "review")!;
    expect(report.kind).toBe("review");
    expect(report.quotedReview).toBe("Reported");

    await makeModerationDecision(report.id, "remove_review", "Removed spam review.", "ava");

    const state = getModerationState();
    expect(state.reviews?.find((review) => review.id === "review-b")?.hidden).toBe(true);
    expect(state.listings[0].rating).toBe(5);
    expect(state.listings[0].ratingCount).toBe(1);
    expect(state.reports.find((item) => item.id === report.id)?.status).toBe("resolved");
    expect(state.log).toHaveLength(1);
    expect(await getReviews(listing.id)).toEqual([reviews[0]]);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findOrCreateThread, getOwnerListings, recordListingView, removeListing } from "@/lib/api";
import { DEMO_STORAGE_KEYS, loadListingPhotos, saveListingPhotos } from "@/lib/storage";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();
  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  getItem(key: string) { return this.values.get(key) ?? null; }
  key(index: number) { return Array.from(this.values.keys())[index] ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

describe("owner listing insights", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { localStorage: new MemoryStorage(), dispatchEvent: vi.fn() });
    window.localStorage.setItem(DEMO_STORAGE_KEYS.threads, JSON.stringify([]));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("counts student views and only counts a new inquiry once", async () => {
    await recordListingView("green-door", "charlie");
    await recordListingView("green-door", "charlie");
    await findOrCreateThread("charlie", "green-door");
    await findOrCreateThread("charlie", "green-door");

    const listing = (await getOwnerListings("tim")).find((item) => item.id === "green-door");
    expect(listing?.views).toBe(2);
    expect(listing?.inquiries).toBe(1);
  });

  it("cleans per-listing photos and counters when an owner removes a listing", async () => {
    expect(saveListingPhotos("green-door", ["data:image/jpeg;base64,AAAA"])).toBe("saved");
    await recordListingView("green-door", "charlie");

    await removeListing("green-door", "tim");

    expect(loadListingPhotos("green-door")).toEqual([]);
    expect(JSON.parse(window.localStorage.getItem(DEMO_STORAGE_KEYS.listingInsights) ?? "{}"))
      .not.toHaveProperty("green-door");
    expect((await getOwnerListings("tim")).some((listing) => listing.id === "green-door")).toBe(false);
  });
});

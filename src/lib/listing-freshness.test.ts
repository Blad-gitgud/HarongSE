import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LISTINGS, USERS } from "@/data/demo";
import { getOwnerListings, saveListing } from "@/lib/api";
import { DEMO_STORAGE_KEYS } from "@/lib/storage";
import { formatListingUpdatedAt, isListingStale } from "@/lib/listing-freshness";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();
  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  getItem(key: string) { return this.values.get(key) ?? null; }
  key(index: number) { return Array.from(this.values.keys())[index] ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

describe("listing freshness", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { localStorage: new MemoryStorage(), dispatchEvent: vi.fn() });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("marks listings stale at the 30-day boundary", () => {
    expect(isListingStale("2026-11-08T12:00:00.000Z")).toBe(true);
    expect(isListingStale("2026-11-08T12:00:01.000Z")).toBe(false);
    expect(isListingStale(undefined)).toBe(true);
  });

  it("formats listing update age for cards and details", () => {
    expect(formatListingUpdatedAt("2026-12-05T12:00:00.000Z")).toBe("Updated 3 days ago");
    expect(formatListingUpdatedAt("2026-12-08T11:00:00.000Z")).toBe("Updated today");
  });

  it("refreshes updatedAt when an owner saves an edited listing", async () => {
    const listing = { ...LISTINGS[0], updatedAt: "2026-10-01T00:00:00.000Z", photos: [] };
    const owner = USERS.find((user) => user.id === listing.ownerId);
    if (!owner) throw new Error("Owner fixture is missing.");
    window.localStorage.setItem(DEMO_STORAGE_KEYS.listings, JSON.stringify([listing]));

    await saveListing({ ...listing, vacancy: "Full" }, owner);
    const saved = await getOwnerListings(owner.id);
    expect(saved[0].updatedAt).toBe("2026-12-08T12:00:00.000Z");
  });
});

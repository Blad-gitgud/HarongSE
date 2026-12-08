import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadSavedListingIds, toggleSavedListing } from "@/lib/storage";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length() { return this.values.size; }
  clear() { this.values.clear(); }
  getItem(key: string) { return this.values.get(key) ?? null; }
  key(index: number) { return Array.from(this.values.keys())[index] ?? null; }
  removeItem(key: string) { this.values.delete(key); }
  setItem(key: string, value: string) { this.values.set(key, value); }
}

describe("saved listings persistence", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { localStorage: new MemoryStorage() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("toggles saved IDs independently for each user and reloads them from storage", () => {
    expect(toggleSavedListing("charlie", "ncf-nest")).toBe(true);
    expect(toggleSavedListing("mark", "ncf-nest")).toBe(true);
    expect(toggleSavedListing("charlie", "green-door")).toBe(true);
    expect(toggleSavedListing("charlie", "ncf-nest")).toBe(true);

    expect(loadSavedListingIds("charlie")).toEqual(["green-door"]);
    expect(loadSavedListingIds("mark")).toEqual(["ncf-nest"]);
  });
});

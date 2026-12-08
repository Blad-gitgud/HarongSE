import { describe, expect, it } from "vitest";
import { updateRecentlyViewed } from "@/lib/recently-viewed";

describe("updateRecentlyViewed", () => {
  it("adds the latest listing first, de-duplicates it, and keeps only five", () => {
    expect(updateRecentlyViewed(["a", "b", "c", "d", "e"], "c")).toEqual(["c", "a", "b", "d", "e"]);
    expect(updateRecentlyViewed(["a", "b", "c", "d", "e"], "f")).toEqual(["f", "a", "b", "c", "d"]);
  });
});

import { describe, expect, it } from "vitest";
import { LISTINGS, MESSAGE_THREADS, REPORTS, REVIEWS, USERS } from "@/data/demo";
import { validateData } from "@/lib/validateData";

describe("demo data references", () => {
  it("validates the sample listings, threads, messages, reports, and reviews", () => {
    expect(() => validateData({
      users: USERS,
      listings: LISTINGS,
      threads: MESSAGE_THREADS,
      reports: REPORTS,
      reviews: REVIEWS,
    })).not.toThrow();
  });

  it("rejects a thread owner that differs from the listing owner", () => {
    const mismatchedThreads = MESSAGE_THREADS.map((thread, index) =>
      index === 0 ? { ...thread, ownerId: "rosa" } : thread);
    expect(() => validateData({
      users: USERS,
      listings: LISTINGS,
      threads: mismatchedThreads,
      reports: REPORTS,
      reviews: REVIEWS,
    })).toThrow(/does not match listing/);
  });
});

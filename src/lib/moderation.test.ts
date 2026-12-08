import { describe, expect, it } from "vitest";
import { LISTINGS, USERS } from "@/data/demo";
import { applyAccountDecision, applyDecision, markReportUnderReview, restoreHiddenListing, type ModerationState } from "@/lib/moderation";
import type { Report, Review } from "@/types";

function fixture(): ModerationState {
  const listing = { ...LISTINGS[0] };
  const report: Report = {
    id: "report-1",
    targetType: "listing",
    targetId: listing.id,
    listingId: listing.id,
    source: "user",
    reason: ["Wrong or outdated information"],
    status: "open",
    details: "",
    reporterId: "charlie",
    createdAt: "2026-12-01T00:00:00.000Z",
  };
  return {
    listings: [listing],
    reports: [report],
    users: USERS.map((user) => ({ ...user })),
    log: [],
  };
}

describe("moderation decisions", () => {
  it("hides a listing, resolves its report, and appends a reasoned log entry", () => {
    const result = applyDecision(fixture(), "report-1", "hide_listing", "Details need checking.", "ava");
    expect(result.listings[0].hidden).toBe(true);
    expect(result.listings[0].hiddenReason).toBe("Details need checking.");
    expect(result.reports[0].status).toBe("resolved");
    expect(result.log).toHaveLength(1);
    expect(result.log[0].action).toBe("hide_listing");
  });

  it("restores a hidden listing and appends a restore log", () => {
    const hidden = { ...fixture().listings[0], hidden: true, hiddenReason: "Review complete.", moderatedHidden: true };
    const result = restoreHiddenListing({ ...fixture(), listings: [hidden] }, hidden.id, "Verified details.", "ava");
    expect(result.listings[0].hidden).toBe(false);
    expect(result.listings[0].hiddenReason).toBeUndefined();
    expect(result.log).toHaveLength(1);
    expect(result.log[0].action).toBe("restore_listing");
  });

  it("removes the selected listing photo and appends one moderation log entry", () => {
    const state = fixture();
    const photos = ["cover-photo", "reported-photo", "another-photo"];
    state.listings[0] = { ...state.listings[0], photos };
    const result = applyDecision(state, "report-1", "remove_photo", "Removed reported content.", "ava", 1);
    expect(result.listings[0].photos).toEqual(["cover-photo", "another-photo"]);
    expect(result.reports[0].status).toBe("resolved");
    expect(result.log).toHaveLength(1);
    expect(result.log[0].action).toBe("remove_photo");
    expect(result.log[0].listingId).toBe(state.listings[0].id);
  });

  it("removes a reported review, recalculates the listing average, and logs once", () => {
    const state = fixture();
    const listingId = state.listings[0].id;
    const reviews: Review[] = [
      { id: "review-a", listingId, author: "A", rating: 5, comment: "Great", createdAt: "2026-12-01" },
      { id: "review-b", listingId, author: "B", rating: 1, comment: "Reported", createdAt: "2026-12-02" },
      { id: "review-c", listingId, author: "C", rating: 4, comment: "Good", createdAt: "2026-12-03" },
    ];
    state.reviews = reviews;
    state.listings[0] = { ...state.listings[0], rating: 10 / 3, ratingCount: 3 };
    state.reports[0] = {
      ...state.reports[0],
      targetType: "review",
      kind: "review",
      targetId: "review-b",
      reviewId: "review-b",
      quotedReview: "Reported",
    };

    const result = applyDecision(state, "report-1", "remove_review", "Removed inappropriate review.", "ava");
    expect(result.reviews?.find((item) => item.id === "review-b")?.hidden).toBe(true);
    expect(result.listings[0].rating).toBe(4.5);
    expect(result.listings[0].ratingCount).toBe(2);
    expect(result.reports[0].status).toBe("resolved");
    expect(result.log).toHaveLength(1);
    expect(result.log[0].action).toBe("remove_review");
    expect(result.log[0].targetId).toBe("review-b");
  });

  it("suspends and reactivates an owner, hiding and restoring moderated listings", () => {
    const state = fixture();
    const suspended = applyDecision(state, "report-1", "suspend_account", "Repeated misleading details.", "ava");
    expect(suspended.users.find((user) => user.id === "tim")?.suspended).toBe(true);
    expect(suspended.listings[0].hidden).toBe(true);
    expect(suspended.log).toHaveLength(1);
    const reactivated = applyAccountDecision(suspended, "tim", "reactivate_account", "Review complete.", "ava");
    expect(reactivated.users.find((user) => user.id === "tim")?.suspended).toBe(false);
    expect(reactivated.listings[0].hidden).toBe(false);
    expect(reactivated.log).toHaveLength(2);
    expect(reactivated.log[1].action).toBe("reactivate_account");
  });

  it("suspends the directly reported user account and logs the decision", () => {
    const state = fixture();
    state.reports[0] = {
      ...state.reports[0],
      targetType: "user",
      kind: "user",
      targetId: "charlie",
      listingId: undefined,
    };

    const result = applyDecision(state, "report-1", "suspend_account", "Reported account behavior.", "ava");
    expect(result.users.find((user) => user.id === "charlie")?.suspended).toBe(true);
    expect(result.reports[0].status).toBe("resolved");
    expect(result.log[0]).toMatchObject({
      action: "suspend_account",
      targetType: "account",
      targetId: "charlie",
    });
  });

  it("dismisses a report and marks reports under review with append-only log entries", () => {
    const reviewState = markReportUnderReview(fixture(), "report-1", "ava");
    expect(reviewState.reports[0].status).toBe("under_review");
    expect(reviewState.log).toHaveLength(1);
    const dismissed = applyDecision(reviewState, "report-1", "dismiss", "No issue found.", "ava");
    expect(dismissed.reports[0].status).toBe("dismissed");
    expect(dismissed.log).toHaveLength(2);
    expect(typeof dismissed.log.push).toBe("function");
    expect("update" in dismissed.log).toBe(false);
    expect("delete" in dismissed.log).toBe(false);
  });
});

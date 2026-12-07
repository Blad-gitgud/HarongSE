import { describe, expect, it } from "vitest";
import { LISTINGS, MESSAGE_THREADS, USERS } from "@/data/demo";
import { canMessageListing, clearUnreadForUser, findThreadForListing } from "@/lib/messages";

describe("message thread rules", () => {
  it("finds one thread per student and listing", () => {
    const current = MESSAGE_THREADS[0];
    expect(findThreadForListing(MESSAGE_THREADS, current.studentId, current.listingId)?.id).toBe(current.id);
    expect(findThreadForListing(MESSAGE_THREADS, current.studentId, "missing")).toBeUndefined();
  });

  it("does not allow owners to message their own listing", () => {
    const listing = LISTINGS.find((item) => item.ownerId === "tim");
    const owner = USERS.find((item) => item.id === "tim");
    expect(listing && owner ? canMessageListing(owner, listing) : true).toBe(false);
    expect(listing ? canMessageListing(USERS[0], listing) : false).toBe(true);
  });

  it("clears only the opened user's unread marker without mutating the thread", () => {
    const thread = MESSAGE_THREADS.find((item) => item.unreadFor.includes("charlie"));
    expect(thread).toBeDefined();
    const updated = clearUnreadForUser(thread!, "charlie");
    expect(updated.unreadFor).not.toContain("charlie");
    expect(thread?.unreadFor).toContain("charlie");
  });
});

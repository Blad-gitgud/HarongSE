import { describe, expect, it } from "vitest";
import { LISTINGS, MESSAGE_THREADS, USERS } from "@/data/demo";
import {
  canMessageListing,
  clearUnreadForUser,
  findThreadForListing,
  hasUnreadMessage,
  isThreadParticipant,
  messageValidationError,
} from "@/lib/messages";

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

  it("tracks unread state per participant and clears only the opened participant", () => {
    const thread = MESSAGE_THREADS.find((item) => hasUnreadMessage(item, "charlie"));
    expect(thread).toBeDefined();
    const updated = clearUnreadForUser(thread!, "charlie", Date.now() + 1000);
    expect(hasUnreadMessage(updated, "charlie")).toBe(false);
    expect(thread && hasUnreadMessage(thread, "charlie")).toBe(true);
    expect(thread && hasUnreadMessage(thread, thread.ownerId)).toBe(true);
  });

  it("enforces access, non-empty text, the length limit, and one message per second", () => {
    const thread = MESSAGE_THREADS[0];
    const senderId = thread.studentId;
    expect(isThreadParticipant(thread, "admin")).toBe(false);
    expect(messageValidationError(thread, "admin", "Hello", Date.now())).toMatch(/not available/);
    expect(messageValidationError(thread, senderId, "  ", Date.now())).toMatch(/Write a message/);
    expect(messageValidationError(thread, senderId, "x".repeat(501), Date.now())).toMatch(/500 characters/);

    const recentThread = {
      ...thread,
      messages: [{
        id: "just-sent",
        threadId: thread.id,
        senderId,
        text: "Hello",
        sentAt: new Date(9_000).toISOString(),
      }],
    };
    expect(messageValidationError(recentThread, senderId, "Again", 9_999)).toMatch(/wait a moment/);
    expect(messageValidationError(recentThread, senderId, "Again", 10_000)).toBeNull();
  });
});

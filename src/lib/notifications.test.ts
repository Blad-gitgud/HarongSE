import { describe, expect, it } from "vitest";
import { buildNotifications, type NotificationState } from "./notifications";
import type { Listing, Message, MessageThread, Report } from "@/types";

const listing: Listing = {
  id: "listing-1",
  ownerId: "owner-1",
  name: "Sample home",
  description: "",
  type: "Room",
  street: "Jacob St.",
  price: 4000,
  roomSharing: [],
  facilities: [],
  safety: [],
  vacancy: "Available",
  rating: 0,
  ratingCount: 0,
  lat: 0,
  lng: 0,
  contact: "",
};
const emptyState: NotificationState = {
  listings: [listing],
  messages: [],
  threads: [],
  reports: [],
  reviews: [],
  log: [],
};

describe("notification event builder", () => {
  it("creates an unread notification for a new message recipient", () => {
    const thread: MessageThread = {
      id: "thread-1",
      listingId: listing.id,
      studentId: "student-1",
      ownerId: "owner-1",
      createdAt: new Date(0).toISOString(),
      messages: [],
      readAt: {},
    };
    const message: Message = {
      id: "message-1",
      threadId: thread.id,
      senderId: thread.studentId,
      text: "Hello",
      sentAt: new Date(1).toISOString(),
    };
    const result = buildNotifications(
      emptyState,
      { ...emptyState, threads: [thread], messages: [message] },
      2,
    );
    expect(result).toMatchObject([{
      kind: "new_message",
      userId: thread.ownerId,
      href: `/messages/${thread.id}`,
    }]);
  });

  it("includes the reason when a listing is hidden or restored", () => {
    const hidden = { ...listing, hidden: true, hiddenReason: "Verify the entrance details." };
    const hiddenEvent = buildNotifications(emptyState, { ...emptyState, listings: [hidden] }, 1)[0];
    expect(hiddenEvent).toMatchObject({
      kind: "listing_hidden",
      userId: "owner-1",
      body: "Reason: Verify the entrance details.",
    });

    const restored = buildNotifications(
      { ...emptyState, listings: [hidden] },
      {
        ...emptyState,
        log: [{
          id: "restore-log",
          adminId: "admin-secret",
          targetType: "listing",
          targetId: listing.id,
          action: "restore_listing",
          note: "The updated details were checked.",
          createdAt: new Date(2).toISOString(),
        }],
      },
      2,
    )[0];
    expect(restored).toMatchObject({
      kind: "listing_restored",
      body: "Reason: The updated details were checked.",
    });
  });

  it("uses generic report outcome wording without including administrator names", () => {
    const report: Report = {
      id: "report-1",
      targetType: "listing",
      targetId: listing.id,
      reporterId: "student-1",
      source: "user",
      reason: ["Scam"],
      status: "under_review",
      details: "",
      createdAt: new Date(0).toISOString(),
    };
    const result = buildNotifications(
      { ...emptyState, reports: [report] },
      {
        ...emptyState,
        reports: [{ ...report, status: "resolved" }],
        log: [{
          id: "moderation",
          adminId: "Administrator Ava",
          targetType: "report",
          targetId: report.id,
          action: "dismiss",
          note: "Handled by Administrator Ava",
          createdAt: new Date(1).toISOString(),
        }],
      },
      1,
    );
    expect(result[0].body).toBe("Your report was reviewed. Thank you for helping keep HARONG safe.");
    expect(JSON.stringify(result)).not.toContain("Administrator");
  });
});

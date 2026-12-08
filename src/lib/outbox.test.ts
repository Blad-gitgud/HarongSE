import { describe, expect, it } from "vitest";
import { buildOutboxEntries, createPasswordResetEntry, type OutboxState } from "./outbox";
import type { Listing, Message, User } from "@/types";

const user: User = { id: "owner-1", name: "Owner", email: "owner@example.test", role: "owner" };
const listing: Listing = {
  id: "listing-1",
  ownerId: user.id,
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
const empty: OutboxState = { users: [user], listings: [listing], messages: [], threads: [], log: [] };

describe("simulated email outbox events", () => {
  it("creates entries for new confirmation, message, and hidden listing events", () => {
    const student: User = {
      id: "student-1",
      name: "Student",
      email: "student@example.test",
      role: "student",
      confirmed: false,
    };
    const thread = {
      id: "thread-1",
      listingId: listing.id,
      studentId: student.id,
      ownerId: user.id,
      createdAt: new Date(0).toISOString(),
      messages: [],
      readAt: {},
    };
    const message: Message = {
      id: "message-1",
      threadId: thread.id,
      senderId: student.id,
      text: "Hello",
      sentAt: new Date(1).toISOString(),
    };
    const entries = buildOutboxEntries(
      empty,
      {
        users: [...empty.users, student],
        listings: [{ ...listing, hidden: true, hiddenReason: "Check listing details." }],
        messages: [message],
        threads: [thread],
        log: [],
      },
      1,
    );
    expect(entries.map((item) => item.kind)).toEqual(["confirmation", "new_message", "listing_hidden"]);
    expect(entries[0].recipient).toBe(student.email);
    expect(entries[1].recipient).toBe(user.email);
    expect(entries[2].body).toContain("Reason: Check listing details.");
    expect(entries.every((item) => item.createdAt === new Date(1).toISOString())).toBe(true);
  });

  it("creates a reset entry only as local demo data", () => {
    const reset = createPasswordResetEntry(user.email, 5);
    expect(reset).toMatchObject({
      kind: "password_reset",
      recipient: user.email,
      createdAt: new Date(5).toISOString(),
    });
    expect(reset.body).toContain("No email was sent");
  });
});

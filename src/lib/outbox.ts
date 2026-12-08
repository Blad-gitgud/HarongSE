import type { Listing, Message, MessageThread, ModerationLog, OutboxEntry, User } from "@/types";

export interface OutboxState {
  users: User[];
  listings: Listing[];
  messages: Message[];
  threads: MessageThread[];
  log?: ModerationLog[];
}

function entry(
  kind: OutboxEntry["kind"],
  eventId: string,
  recipient: string,
  subject: string,
  body: string,
  createdAt: string,
): OutboxEntry {
  return {
    id: `${kind}-${eventId}-${createdAt}`,
    kind,
    createdAt,
    recipient,
    subject,
    body,
  };
}

export function createPasswordResetEntry(recipient: string, now: number = Date.now()): OutboxEntry {
  const createdAt = new Date(now).toISOString();
  return entry(
    "password_reset",
    recipient,
    recipient,
    "HARONG demo password reset",
    "A password reset link was prepared for this demo account. No email was sent and no password was changed.",
    createdAt,
  );
}

export function buildOutboxEntries(
  previous: OutboxState,
  next: OutboxState,
  now: number = Date.now(),
): OutboxEntry[] {
  const createdAt = new Date(now).toISOString();
  const result: OutboxEntry[] = [];
  const oldUserIds = new Set(previous.users.map((user) => user.id));
  for (const user of next.users) {
    if (oldUserIds.has(user.id) || user.confirmed !== false) continue;
    result.push(entry(
      "confirmation",
      user.id,
      user.email,
      "Confirm your HARONG demo account",
      `Demo confirmation link prepared: /confirmed?email=${encodeURIComponent(user.email)}. No email was sent.`,
      createdAt,
    ));
  }

  const oldMessageIds = new Set(previous.messages.map((message) => message.id));
  for (const message of next.messages) {
    if (oldMessageIds.has(message.id)) continue;
    const thread = next.threads.find((item) => item.id === message.threadId);
    if (!thread) throw new Error(`Cannot create an outbox entry for message "${message.id}" without its thread.`);
    const recipientId = message.senderId === thread.studentId ? thread.ownerId : thread.studentId;
    const recipient = next.users.find((user) => user.id === recipientId);
    if (!recipient) continue;
    const listing = next.listings.find((item) => item.id === thread.listingId);
    result.push(entry(
      "new_message",
      message.id,
      recipient.email,
      "New HARONG demo message",
      `A new message was sent${listing ? ` about ${listing.name}` : ""}. Open /messages/${message.threadId}.`,
      createdAt,
    ));
  }

  const oldListings = new Map(previous.listings.map((item) => [item.id, item]));
  for (const listing of next.listings) {
    const oldListing = oldListings.get(listing.id);
    if (!oldListing || oldListing.hidden || !listing.hidden) continue;
    const recipient = next.users.find((user) => user.id === listing.ownerId);
    if (!recipient) continue;
    const moderationNote = [...(next.log ?? [])]
      .reverse()
      .find((log) => log.targetId === listing.id && log.action === "hide_listing")?.note;
    result.push(entry(
      "listing_hidden",
      `${listing.id}-${listing.hiddenAt ?? createdAt}`,
      recipient.email,
      "Your HARONG demo listing was hidden",
      `Reason: ${listing.hiddenReason || moderationNote || "This listing needs review."} No email was sent.`,
      createdAt,
    ));
  }
  return result;
}

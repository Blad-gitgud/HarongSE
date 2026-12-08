import type {
  Listing,
  Message,
  MessageThread,
  ModerationLog,
  Report,
  Review,
  DemoNotification,
} from "@/types";

export interface NotificationState {
  listings: Listing[];
  messages: Message[];
  threads: MessageThread[];
  reports: Report[];
  reviews: Review[];
  log?: ModerationLog[];
}

function notification(
  userId: string,
  id: string,
  kind: DemoNotification["kind"],
  title: string,
  body: string,
  href: string,
  createdAt: string,
): DemoNotification {
  return { id: `${kind}-${id}-${userId}`, userId, kind, title, body, href, createdAt };
}

export function buildNotifications(
  previous: NotificationState,
  next: NotificationState,
  now: number = Date.now(),
): DemoNotification[] {
  const createdAt = new Date(now).toISOString();
  const events: DemoNotification[] = [];
  const oldMessageIds = new Set(previous.messages.map((item) => item.id));
  for (const message of next.messages) {
    if (oldMessageIds.has(message.id)) continue;
    const thread = next.threads.find((item) => item.id === message.threadId);
    if (!thread) throw new Error(`Cannot notify about message "${message.id}" without its thread.`);
    const recipientId = message.senderId === thread.studentId ? thread.ownerId : thread.studentId;
    const listing = next.listings.find((item) => item.id === thread.listingId);
    events.push(notification(
      recipientId,
      message.id,
      "new_message",
      "New message",
      `You received a new message${listing ? ` about ${listing.name}` : ""}.`,
      `/messages/${message.threadId}`,
      createdAt,
    ));
  }

  const oldListings = new Map(previous.listings.map((item) => [item.id, item]));
  for (const listing of next.listings) {
    const oldListing = oldListings.get(listing.id);
    if (!oldListing || oldListing.hidden === listing.hidden) continue;
    if (listing.hidden) {
      events.push(notification(
        listing.ownerId,
        `${listing.id}-${listing.hiddenAt ?? createdAt}`,
        "listing_hidden",
        "Your listing was hidden",
        `Reason: ${listing.hiddenReason || "This listing needs review."}`,
        "/dashboard",
        createdAt,
      ));
    } else if (oldListing.hidden) {
      const restoreLog = [...(next.log ?? [])]
        .reverse()
        .find((entry) => entry.targetId === listing.id && entry.action === "restore_listing");
      events.push(notification(
        listing.ownerId,
        `${listing.id}-${restoreLog?.id ?? createdAt}`,
        "listing_restored",
        "Your listing was restored",
        `Reason: ${restoreLog?.note || "The listing is available again after review."}`,
        "/dashboard",
        createdAt,
      ));
    }
  }

  const oldReports = new Map(previous.reports.map((item) => [item.id, item]));
  for (const report of next.reports) {
    const oldReport = oldReports.get(report.id);
    if (!oldReport || oldReport.status === report.status) continue;
    if (report.reporterId && (report.status === "resolved" || report.status === "dismissed")) {
      events.push(notification(
        report.reporterId,
        `${report.id}-${report.status}`,
        "report_reviewed",
        "Report reviewed",
        "Your report was reviewed. Thank you for helping keep HARONG safe.",
        "/notifications",
        createdAt,
      ));
    }
  }

  const oldReviewIds = new Set(previous.reviews.map((item) => item.id));
  for (const review of next.reviews) {
    if (oldReviewIds.has(review.id) || review.hidden) continue;
    const listing = next.listings.find((item) => item.id === review.listingId);
    if (!listing) continue;
    events.push(notification(
      listing.ownerId,
      review.id,
      "new_rating",
      "New rating",
      `A new rating was added to ${listing.name}.`,
      `/listings/${listing.id}`,
      createdAt,
    ));
  }

  return events.filter((item) => item.userId);
}

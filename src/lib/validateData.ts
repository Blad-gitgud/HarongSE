import type { Listing, MessageThread, Report, Review, User } from "@/types";

export interface DemoDataReferences {
  users: User[];
  listings: Listing[];
  threads: MessageThread[];
  reports: Report[];
  reviews: Review[];
}

export function validateData(data: DemoDataReferences): void {
  const errors: string[] = [];
  const users = new Map(data.users.map((user) => [user.id, user]));
  const listings = new Map(data.listings.map((listing) => [listing.id, listing]));
  const reviews = new Map(data.reviews.map((review) => [review.id, review]));
  const messages = new Map<string, { thread: MessageThread; text: string }>();
  const studentListingPairs = new Set<string>();

  for (const listing of data.listings) {
    if (!users.has(listing.ownerId)) {
      errors.push(`Listing "${listing.id}" references missing owner "${listing.ownerId}".`);
    }
  }

  for (const thread of data.threads) {
    const pair = `${thread.studentId}:${thread.listingId}`;
    if (studentListingPairs.has(pair)) {
      errors.push(`More than one thread exists for student "${thread.studentId}" and listing "${thread.listingId}".`);
    }
    studentListingPairs.add(pair);
    const listing = listings.get(thread.listingId);
    if (!listing) {
      errors.push(`Thread "${thread.id}" references missing listing "${thread.listingId}".`);
    } else if (listing.ownerId !== thread.ownerId) {
      errors.push(`Thread "${thread.id}" owner "${thread.ownerId}" does not match listing "${listing.id}" owner "${listing.ownerId}".`);
    }
    if (!users.has(thread.studentId)) {
      errors.push(`Thread "${thread.id}" references missing student "${thread.studentId}".`);
    } else if (users.get(thread.studentId)?.role !== "student") {
      errors.push(`Thread "${thread.id}" participant "${thread.studentId}" is not a student.`);
    }
    if (!users.has(thread.ownerId)) {
      errors.push(`Thread "${thread.id}" references missing owner "${thread.ownerId}".`);
    } else if (users.get(thread.ownerId)?.role !== "owner") {
      errors.push(`Thread "${thread.id}" participant "${thread.ownerId}" is not an owner.`);
    }
    for (const participantId of Object.keys(thread.readAt)) {
      if (participantId !== thread.studentId && participantId !== thread.ownerId) {
        errors.push(`Thread "${thread.id}" read state references non-participant "${participantId}".`);
      }
    }
    for (const message of thread.messages) {
      if (message.threadId !== thread.id) {
        errors.push(`Message "${message.id}" points to thread "${message.threadId}" instead of "${thread.id}".`);
      }
      if (!users.has(message.senderId)) {
        errors.push(`Message "${message.id}" references missing sender "${message.senderId}".`);
      } else if (message.senderId !== thread.studentId && message.senderId !== thread.ownerId) {
        errors.push(`Message "${message.id}" sender is not a participant in thread "${thread.id}".`);
      }
      if (messages.has(message.id)) errors.push(`Message id "${message.id}" is duplicated.`);
      messages.set(message.id, { thread, text: message.text });
    }
  }

  for (const report of data.reports) {
    if (report.targetType === "message" && !messages.has(report.messageId ?? report.targetId)) {
      errors.push(`Report "${report.id}" references missing message "${report.messageId ?? report.targetId}".`);
    }
    if (report.targetType === "message" && report.listingId) {
      const message = messages.get(report.messageId ?? report.targetId);
      if (message && message.thread.listingId !== report.listingId) {
        errors.push(`Report "${report.id}" listing does not match its reported message thread.`);
      }
    }
    if (report.targetType === "listing" && !listings.has(report.targetId)) {
      errors.push(`Report "${report.id}" references missing listing "${report.targetId}".`);
    }
    if (report.targetType === "review" && !reviews.has(report.reviewId ?? report.targetId)) {
      errors.push(`Report "${report.id}" references missing review "${report.reviewId ?? report.targetId}".`);
    }
    if (report.listingId && !listings.has(report.listingId)) {
      errors.push(`Report "${report.id}" references missing listing "${report.listingId}".`);
    }
    if (report.targetType === "user" && !users.has(report.targetId)) {
      errors.push(`Report "${report.id}" references missing user "${report.targetId}".`);
    }
    if (report.reporterId && !users.has(report.reporterId)) {
      errors.push(`Report "${report.id}" references missing reporter "${report.reporterId}".`);
    }
  }

  for (const review of data.reviews) {
    if (!listings.has(review.listingId)) {
      errors.push(`Review "${review.id}" references missing listing "${review.listingId}".`);
    }
  }

  if (errors.length) throw new Error(`Invalid HARONG demo data:\n- ${errors.join("\n- ")}`);
}

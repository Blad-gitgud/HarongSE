import type { Listing, MessageThread, User } from "@/types";

export function findThreadForListing(
  threads: MessageThread[],
  studentId: string,
  listingId: string,
): MessageThread | undefined {
  return threads.find((thread) => thread.studentId === studentId && thread.listingId === listingId);
}

export function canMessageListing(student: User, listing: Listing): boolean {
  return student.role === "student" && !student.suspended && listing.ownerId !== student.id && !listing.hidden;
}

export function clearUnreadForUser(thread: MessageThread, userId: string): MessageThread {
  return {
    ...thread,
    unreadFor: thread.unreadFor.filter((id) => id !== userId),
  };
}

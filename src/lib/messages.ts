import type { Listing, MessageThread, User } from "@/types";

export function findThreadForListing(
  threads: MessageThread[],
  studentId: string,
  listingId: string,
): MessageThread | undefined {
  return threads.find((thread) => thread.studentId === studentId && thread.listingId === listingId);
}

export function isThreadParticipant(thread: MessageThread, userId: string): boolean {
  return thread.studentId === userId || thread.ownerId === userId;
}

export function canMessageListing(student: User, listing: Listing): boolean {
  return student.role === "student" && !student.suspended && listing.ownerId !== student.id && !listing.hidden;
}

export function hasUnreadMessage(thread: MessageThread, userId: string): boolean {
  const readAt = thread.readAt[userId];
  return thread.messages.some((message) =>
    message.senderId !== userId && (!readAt || Date.parse(message.sentAt) > Date.parse(readAt)));
}

export function unreadMessageCount(thread: MessageThread, userId: string): number {
  const readAt = thread.readAt[userId];
  return thread.messages.filter((message) =>
    message.senderId !== userId && (!readAt || Date.parse(message.sentAt) > Date.parse(readAt))).length;
}

export function clearUnreadForUser(
  thread: MessageThread,
  userId: string,
  now: number = Date.now(),
): MessageThread {
  return {
    ...thread,
    readAt: { ...thread.readAt, [userId]: new Date(now).toISOString() },
  };
}

export function messageValidationError(
  thread: MessageThread,
  senderId: string,
  text: string,
  now: number = Date.now(),
): string | null {
  if (!isThreadParticipant(thread, senderId)) {
    return "This conversation is not available to your account.";
  }
  const trimmed = text.trim();
  if (!trimmed) return "Write a message before sending.";
  if (text.length > 500) return "Messages can be up to 500 characters.";

  const lastSentAt = [...thread.messages]
    .reverse()
    .find((message) => message.senderId === senderId && !message.automated)?.sentAt;
  if (lastSentAt && now - Date.parse(lastSentAt) < 1000) {
    return "Please wait a moment before sending another message.";
  }
  return null;
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Avatar } from "@/components/roommates/RoommateDirectory";
import { useAppState } from "@/components/ui/AppState";
import { Card, EmptyState, Skeleton, useToast } from "@/components/ui";
import { getDemoUsers, getListing, getThreadMessages, getThreadsForUser } from "@/lib/api";
import { hasUnreadMessage } from "@/lib/messages";
import type { Listing, Message, MessageThread, User } from "@/types";

interface Conversation {
  thread: MessageThread;
  listing: Listing;
  otherUser: User;
  lastMessage: Message | null;
}

export function MessageInbox() {
  const { user } = useAppState();
  const showToast = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (user.role === "admin") {
      return () => { active = false; };
    }
    getThreadsForUser(user.id)
      .then(async (threads) => {
        const users = getDemoUsers();
        const visibleThreads = threads.filter((thread) =>
          user.role === "student" ? thread.studentId === user.id : thread.ownerId === user.id);
        const records = await Promise.all(visibleThreads.map(async (thread) => {
          const [listing, messages] = await Promise.all([
            getListing(thread.listingId),
            getThreadMessages(thread.id),
          ]);
          const otherUserId = thread.studentId === user.id ? thread.ownerId : thread.studentId;
          const otherUser = users.find((item) => item.id === otherUserId);
          if (!listing || !otherUser) return null;
          return {
            thread,
            listing,
            otherUser,
            lastMessage: messages[messages.length - 1] ?? null,
          };
        }));
        if (active) {
          const validRecords = records.filter((item): item is NonNullable<typeof item> => item !== null);
          setConversations(validRecords);
          setLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to load messages.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [showToast, user.id, user.role]);

  const groups = useMemo(() => {
    const byListing = new Map<string, { listing: Listing; conversations: Conversation[] }>();
    for (const conversation of conversations) {
      const group = byListing.get(conversation.listing.id) ?? {
        listing: conversation.listing,
        conversations: [],
      };
      group.conversations.push(conversation);
      byListing.set(conversation.listing.id, group);
    }
    return [...byListing.values()];
  }, [conversations]);

  return (
    <main className="content-container messages-page">
      <div className="page-heading-row">
        <div><p className="eyebrow">Demo conversations</p><h1>Messages</h1><p className="page-intro">Questions and replies about sample listings. Messages stay in this browser.</p></div>
      </div>
      {user.role === "admin" ? (
        <EmptyState title="Messaging is for students and owners" description="Switch to a student or owner demo account to view listing conversations." />
      ) : loading ? (
        <div className="message-list">{[0, 1, 2].map((item) => <Skeleton className="message-skeleton card" key={item} />)}</div>
      ) : groups.length ? (
        <div className="message-list">
          {groups.map(({ listing, conversations: listingConversations }) => (
            <section className="message-listing-group" key={listing.id} aria-labelledby={`message-listing-${listing.id}`}>
              <h2 id={`message-listing-${listing.id}`}>{listing.name}</h2>
              {listingConversations.map(({ thread, otherUser, lastMessage }) => (
                <Link className="conversation-link" href={`/messages/${thread.id}`} key={thread.id}>
                  <Card className="conversation-card">
                    <Avatar name={otherUser.name} />
                    <div className="conversation-main">
                      <div className="conversation-title-row">
                        <h3>{otherUser.name}</h3>
                        {lastMessage && <time dateTime={lastMessage.sentAt}>{formatRelativeTime(lastMessage.sentAt)}</time>}
                      </div>
                      <p className="conversation-person">{otherUser.role === "student" ? "Student inquiry" : "Listing owner"}</p>
                      <p className="conversation-preview">{lastMessage ? `${lastMessage.senderId === user.id ? "You: " : ""}${lastMessage.text}` : "No messages yet"}</p>
                    </div>
                    {hasUnreadMessage(thread, user.id) && <span className="unread-dot" aria-label="Unread messages" />}
                    <ArrowRight className="conversation-arrow" size={17} />
                  </Card>
                </Link>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No messages yet"
          description="Message an owner from a listing to ask about availability."
          action={<Link className="button button-primary" href="/listings"><MessageCircle size={16} /> Browse listings</Link>}
        />
      )}
      <p className="prototype-note">Demo only. Conversations are fictional sample data stored only in this browser.</p>
    </main>
  );
}

function formatRelativeTime(value: string): string {
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 1000));
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (elapsedSeconds < 60) return formatter.format(-elapsedSeconds, "second");
  if (elapsedSeconds < 3600) return formatter.format(-Math.floor(elapsedSeconds / 60), "minute");
  if (elapsedSeconds < 86400) return formatter.format(-Math.floor(elapsedSeconds / 3600), "hour");
  return formatter.format(-Math.floor(elapsedSeconds / 86400), "day");
}

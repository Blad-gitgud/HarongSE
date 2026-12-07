"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Avatar } from "@/components/roommates/RoommateDirectory";
import { useAppState } from "@/components/ui/AppState";
import { Card, EmptyState, Skeleton, useToast } from "@/components/ui";
import { getDemoUsers, getListing, getThreadMessages, getThreadsForUser } from "@/lib/api";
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
    getThreadsForUser(user.id)
      .then(async (threads) => {
        const users = getDemoUsers();
        const records = await Promise.all(threads.map(async (thread) => {
          const [listing, messages] = await Promise.all([
            getListing(thread.listingId),
            getThreadMessages(thread.id),
          ]);
          const otherUserId = thread.studentId === user.id ? thread.ownerId : thread.studentId;
          const otherUser = users.find((item) => item.id === otherUserId);
          if (!listing || !otherUser) return null;
          const lastMessage = messages.length ? messages[messages.length - 1] : null;
          return {
            thread,
            listing,
            otherUser,
            lastMessage,
          };
        }));
        if (active) {
          setConversations(records.filter((item): item is Conversation => item !== null));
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
  }, [showToast, user.id]);

  return (
    <main className="content-container messages-page">
      <div className="page-heading-row">
        <div><p className="eyebrow">Conversations</p><h1>Messages</h1><p className="page-intro">Questions and replies about sample listings.</p></div>
      </div>
      {loading ? (
        <div className="message-list">{[0, 1, 2].map((item) => <Skeleton className="message-skeleton card" key={item} />)}</div>
      ) : conversations.length ? (
        <div className="message-list">
          {conversations.map(({ thread, listing, otherUser, lastMessage }) => (
            <Link className="conversation-link" href={`/messages/${thread.id}`} key={thread.id}>
              <Card className="conversation-card">
                <Avatar name={otherUser.name} />
                <div className="conversation-main">
                  <div className="conversation-title-row"><h2>{listing.name}</h2><time dateTime={thread.updatedAt}>{formatTime(thread.updatedAt)}</time></div>
                  <p className="conversation-person">{otherUser.name} · {otherUser.role}</p>
                  <p className="conversation-preview">{lastMessage ? `${lastMessage.senderId === user.id ? "You: " : ""}${lastMessage.body}` : "No messages yet"}</p>
                </div>
                {thread.unreadFor.includes(user.id) && <span className="unread-dot" aria-label="Unread messages" />}
                <ArrowRight className="conversation-arrow" size={17} />
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No messages yet"
          description="Message an owner from a listing to ask about availability."
          action={<Link className="button button-primary" href="/listings"><MessageCircle size={16} /> Browse listings</Link>}
        />
      )}
      <p className="prototype-note">Messages are fictional sample data stored only in this browser.</p>
    </main>
  );
}

function formatTime(value: string): string {
  return new Date(value).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

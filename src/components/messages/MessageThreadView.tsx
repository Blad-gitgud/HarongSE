"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ArrowLeft, Flag, Send } from "lucide-react";
import { Avatar } from "@/components/roommates/RoommateDirectory";
import { Banner, Button, Card, EmptyState, Skeleton, VacancyChip, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import {
  getDemoUsers,
  getListing,
  getThread,
  markThreadRead,
  sendThreadMessage,
} from "@/lib/api";
import { containsPaymentFirstWording } from "@/lib/flags";
import { simulateReply } from "@/lib/simulateReply";
import type { Listing, Message, MessageThread, User } from "@/types";
import { MessageReportModal } from "@/components/messages/MessageReportModal";

const STUDENT_SUGGESTIONS = [
  "Is it still available?",
  "Is there a curfew?",
  "Can I visit this weekend?",
  "How much is the deposit?",
];
const OWNER_QUICK_REPLIES = [
  "Yes, it is available",
  "You can visit this weekend",
  "The room is already taken",
];

export function MessageThreadView() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAppState();
  const showToast = useToast();
  const [thread, setThread] = useState<MessageThread | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFoundState, setNotFoundState] = useState(false);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [reportMessage, setReportMessage] = useState<Message | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    let active = true;
    const activeTimers = timers.current;
    getThread(id)
      .then(async (loadedThread) => {
        if (!loadedThread || (loadedThread.studentId !== user.id && loadedThread.ownerId !== user.id)) {
          if (active) {
            setNotFoundState(true);
            setLoading(false);
          }
          return;
        }
        const [loadedListing] = await Promise.all([
          getListing(loadedThread.listingId),
          markThreadRead(id, user.id),
        ]);
        if (!active) return;
        if (!loadedListing) {
          setNotFoundState(true);
          setLoading(false);
          return;
        }
        const otherUserId = loadedThread.studentId === user.id ? loadedThread.ownerId : loadedThread.studentId;
        setThread(await getThread(id));
        setListing(loadedListing);
        setOtherUser(getDemoUsers().find((candidate) => candidate.id === otherUserId) ?? null);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to open this conversation.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
      activeTimers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [id, showToast, user.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread?.messages, typing]);

  if (notFoundState) notFound();
  if (loading) return <main className="content-container thread-page"><Skeleton className="thread-skeleton card" /></main>;
  if (!thread || !listing) {
    return <main className="content-container thread-page"><EmptyState title="Conversation not found" description="This thread is not available to the selected demo account." action={<Link className="button button-outline" href="/messages">Back to messages</Link>} /></main>;
  }

  const send = async (event?: FormEvent, overrideText?: string) => {
    event?.preventDefault();
    const messageText = overrideText ?? text;
    if (!messageText.trim() || sending) return;
    setSending(true);
    try {
      const message = await sendThreadMessage(thread.id, user.id, messageText);
      setThread((current) => current ? {
        ...current,
        messages: [...current.messages, message],
        readAt: { ...current.readAt, [user.id]: message.sentAt },
      } : current);
      setText("");
      if (user.role === "student") scheduleOwnerReply(thread, listing, message.text);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to send message.");
    } finally {
      setSending(false);
    }
  };

  const scheduleOwnerReply = (currentThread: MessageThread, currentListing: Listing, sentText: string) => {
    const typingDelay = 1500;
    const replyDelay = 2500;
    timers.current.push(window.setTimeout(() => setTyping(true), typingDelay));
    timers.current.push(window.setTimeout(() => {
      void (async () => {
        setTyping(false);
        try {
          const reply = await sendThreadMessage(
            currentThread.id,
            currentThread.ownerId,
            simulateReply(sentText, currentListing),
            { automated: true },
          );
          await markThreadRead(currentThread.id, user.id);
          const updated = await getThread(currentThread.id);
          if (updated) setThread(updated);
          else setThread((current) => current
            ? { ...current, messages: [...current.messages, reply] }
            : current);
        } catch (error) {
          showToast(error instanceof Error ? error.message : "Unable to add the sample reply.");
        }
      })();
    }, typingDelay + replyDelay));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  };

  return (
    <main className="content-container thread-page">
      <Link href="/messages" className="back-link"><ArrowLeft size={16} /> Messages</Link>
      <Card className="thread-card">
        <header className="thread-header">
          {otherUser && <Avatar name={otherUser.name} />}
          <div><p className="eyebrow">{otherUser?.name ?? "Conversation"}</p><h1>{listing.name}</h1></div>
          <Link className="thread-listing-link" href={`/listings/${listing.id}`}>View listing</Link>
        </header>
        <Link className="thread-listing-card" href={`/listings/${listing.id}`}>
          <div><strong>{listing.name}</strong><span>₱{listing.price.toLocaleString()} / month · {listing.street}</span></div>
          <VacancyChip vacancy={listing.vacancy} />
        </Link>
        <div className="thread-safety-banner">
          <Banner>Never pay a deposit before visiting. Meet in a safe place.</Banner>
        </div>
        <div className="message-bubbles" aria-live="polite">
          {thread.messages.map((message, index) => {
            const sent = message.senderId === user.id;
            const sender = getDemoUsers().find((candidate) => candidate.id === message.senderId);
            const previous = thread.messages[index - 1];
            const showDate = !previous || new Date(previous.sentAt).toDateString() !== new Date(message.sentAt).toDateString();
            return (
              <div className="message-entry" key={message.id}>
                {showDate && <div className="message-date-separator"><span>{formatDate(message.sentAt)}</span></div>}
                <div className={`message-row ${sent ? "is-sent" : "is-received"}`}>
                  <div className="message-bubble">
                    {!sent && <strong>{sender?.name ?? "Sample user"}</strong>}
                    <p>{message.text}</p>
                    <time dateTime={message.sentAt}>{new Date(message.sentAt).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}</time>
                    {message.automated && <small className="automated-reply-label">Demo: automated sample reply</small>}
                  </div>
                  <button className="report-message-button" type="button" aria-label={`Report message from ${sender?.name ?? "sample user"}`} onClick={() => setReportMessage(message)}><Flag size={14} /></button>
                </div>
                {!sent && containsPaymentFirstWording(message.text) && (
                  <div className="payment-warning-chip">
                    <span>This message mentions payment before a visit. Be careful.</span>
                    <button type="button" onClick={() => setReportMessage(message)}>Report</button>
                  </div>
                )}
              </div>
            );
          })}
          {typing && <div className="typing-indicator" role="status" aria-label="Owner is typing">Typing…</div>}
          <div ref={bottomRef} />
        </div>
        {user.role === "student" && thread.messages.length === 0 && (
          <div className="message-suggestion-list" aria-label="Suggested messages">
            {STUDENT_SUGGESTIONS.map((suggestion) => (
              <button type="button" key={suggestion} onClick={() => setText(suggestion)}>{suggestion}</button>
            ))}
          </div>
        )}
        {user.role === "owner" && (
          <div className="message-suggestion-list" aria-label="Quick replies">
            {OWNER_QUICK_REPLIES.map((reply) => (
              <button type="button" key={reply} disabled={sending} onClick={() => void send(undefined, reply)}>{reply}</button>
            ))}
          </div>
        )}
        <form className="message-composer" onSubmit={(event) => void send(event)}>
          <label className="visually-hidden" htmlFor="message-composer">Write a message</label>
          <textarea
            id="message-composer"
            className="text-input"
            rows={2}
            maxLength={500}
            placeholder="Write a message…"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
          />
          <Button disabled={sending || !text.trim()}><Send size={16} /> Send</Button>
          <p>Demo only. Text stays in this browser. {text.length}/500 characters · Enter sends, Shift+Enter adds a line.</p>
        </form>
      </Card>
      {reportMessage && (
        <MessageReportModal
          message={reportMessage}
          onClose={() => setReportMessage(null)}
        />
      )}
    </main>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" });
}

"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Flag, Send } from "lucide-react";
import { Avatar } from "@/components/roommates/RoommateDirectory";
import { Button, Card, EmptyState, Skeleton, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { getDemoUsers, getListing, getThread, getThreadMessages, markThreadRead, sendThreadMessage } from "@/lib/api";
import type { Listing, Message, MessageThread, User } from "@/types";
import { MessageReportModal } from "@/components/messages/MessageReportModal";

export function MessageThreadView() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAppState();
  const showToast = useToast();
  const [thread, setThread] = useState<MessageThread | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [reportMessage, setReportMessage] = useState<Message | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getThread(id), getThreadMessages(id)])
      .then(async ([loadedThread, loadedMessages]) => {
        if (!loadedThread || (loadedThread.studentId !== user.id && loadedThread.ownerId !== user.id)) {
          if (active) setLoading(false);
          return;
        }
        const [loadedListing] = await Promise.all([
          getListing(loadedThread.listingId),
          markThreadRead(id, user.id),
        ]);
        if (!active) return;
        const otherUserId = loadedThread.studentId === user.id ? loadedThread.ownerId : loadedThread.studentId;
        setThread(loadedThread);
        setListing(loadedListing);
        setOtherUser(getDemoUsers().find((candidate) => candidate.id === otherUserId) ?? null);
        setMessages(loadedMessages);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to open this conversation.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [id, showToast, user.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  if (loading) return <main className="content-container thread-page"><Skeleton className="thread-skeleton card" /></main>;
  if (!thread || !listing) {
    return <main className="content-container thread-page"><EmptyState title="Conversation not found" description="This thread is not available to the selected demo account." action={<Link className="button button-outline" href="/messages">Back to messages</Link>} /></main>;
  }

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const message = await sendThreadMessage(thread.id, user.id, text);
      setMessages((current) => [...current, message]);
      setText("");
      await markThreadRead(thread.id, user.id);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to send message.");
    } finally {
      setSending(false);
    }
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
        <div className="message-bubbles" aria-live="polite">
          {messages.map((message) => {
            const sent = message.senderId === user.id;
            const sender = getDemoUsers().find((candidate) => candidate.id === message.senderId);
            return (
              <div className={`message-row ${sent ? "is-sent" : "is-received"}`} key={message.id}>
                <div className="message-bubble">
                  {!sent && <strong>{sender?.name ?? "Sample user"}</strong>}
                  <p>{message.body}</p>
                  <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}</time>
                </div>
                <button className="report-message-button" type="button" aria-label="Report message" onClick={() => setReportMessage(message)}><Flag size={14} /></button>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
        <form className="message-composer" onSubmit={(event) => void send(event)}>
          <label className="visually-hidden" htmlFor="message-composer">Write a message</label>
          <textarea id="message-composer" className="text-input" rows={2} placeholder="Write a message…" value={text} onChange={(event) => setText(event.target.value)} onKeyDown={handleKeyDown} />
          <Button disabled={sending || !text.trim()}><Send size={16} /> Send</Button>
          <p>Text only. Messages are about the listing.</p>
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

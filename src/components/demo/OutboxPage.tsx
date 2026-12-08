"use client";

import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import { Banner, Card, EmptyState, Skeleton } from "@/components/ui";
import { getOutboxEntries } from "@/lib/api";
import type { OutboxEntry } from "@/types";

export function OutboxPage() {
  const [entries, setEntries] = useState<OutboxEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      if (active) {
        setEntries(getOutboxEntries());
        setLoading(false);
      }
    };
    Promise.resolve().then(refresh);
    window.addEventListener("harong:storage", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      active = false;
      window.removeEventListener("harong:storage", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <main className="content-container outbox-page">
      <div className="outbox-heading">
        <div>
          <p className="eyebrow">Demo email preview</p>
          <h1>Simulated email outbox</h1>
          <p className="page-intro">Messages the app would prepare for demo events.</p>
        </div>
      </div>
      <Banner>Demo only. Nothing is sent.</Banner>
      {loading ? <Skeleton className="outbox-skeleton card" /> : entries.length ? (
        <div className="outbox-list">
          {entries.map((entry) => (
            <Card className="outbox-card" key={entry.id}>
              <div className="outbox-card-heading">
                <span className="outbox-icon"><Mail size={18} aria-hidden="true" /></span>
                <div>
                  <h2>{entry.subject}</h2>
                  <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time>
                </div>
              </div>
              <dl className="outbox-fields">
                <div><dt>Recipient</dt><dd>{entry.recipient}</dd></div>
                <div><dt>Subject</dt><dd>{entry.subject}</dd></div>
                <div><dt>Body</dt><dd>{entry.body}</dd></div>
              </dl>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No demo emails prepared yet" description="Confirmation, password reset, new-message, and hidden-listing previews will appear here." />
      )}
    </main>
  );
}

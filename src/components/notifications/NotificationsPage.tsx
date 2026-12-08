"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Button, Card, EmptyState, Skeleton, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { getUserNotifications, markAllNotificationsAsRead } from "@/lib/api";
import type { DemoNotification } from "@/types";

export function NotificationsPage() {
  const { user } = useAppState();
  const showToast = useToast();
  const [notifications, setNotifications] = useState<DemoNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      if (active) {
        setNotifications(getUserNotifications(user.id));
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
  }, [user.id]);

  const unreadCount = notifications.filter((item) => !item.readAt).length;
  const markAllAsRead = () => {
    try {
      markAllNotificationsAsRead(user.id);
      setNotifications(getUserNotifications(user.id));
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to update notifications.");
    }
  };

  return (
    <main className="content-container notifications-page">
      <div className="notifications-heading">
        <div>
          <p className="eyebrow">Demo activity</p>
          <h1>Notifications</h1>
          <p className="page-intro">Messages, listing updates, report outcomes, and ratings for this demo account.</p>
        </div>
        <Button variant="outline" disabled={!unreadCount} onClick={markAllAsRead}>
          <CheckCheck size={16} aria-hidden="true" /> Mark all as read
        </Button>
      </div>
      {loading ? <Skeleton className="notifications-skeleton card" /> : notifications.length ? (
        <div className="notification-list">
          {notifications.map((item) => (
            <Card className={`notification-card ${item.readAt ? "is-read" : "is-unread"}`} key={item.id}>
              <span className="notification-icon"><Bell size={18} aria-hidden="true" /></span>
              <div className="notification-copy">
                <h2>{item.title}</h2>
                <p>{item.body}</p>
                <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
              </div>
              {!item.readAt && <span className="notification-unread-label">Unread</span>}
              <Link className="review-link" href={item.href}>Open <span className="visually-hidden">{item.title}</span></Link>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="You’re all caught up" description="Demo notifications will appear here when you receive a message or an update." />
      )}
    </main>
  );
}

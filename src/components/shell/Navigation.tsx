"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useSyncExternalStore } from "react";
import { BedDouble, Bell, Heart, House, Mail, Shield, UserRound, Users } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { getUnreadMessageCount, getUnreadNotificationCount } from "@/lib/api";

function useUnreadNotifications(userId: string): number {
  const subscribe = useCallback((listener: () => void) => {
    window.addEventListener("storage", listener);
    window.addEventListener("harong:storage", listener);
    return () => {
      window.removeEventListener("storage", listener);
      window.removeEventListener("harong:storage", listener);
    };
  }, []);
  const getSnapshot = useCallback(() => getUnreadNotificationCount(userId), [userId]);
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}

function useUnreadMessages(userId: string): number {
  const subscribe = useCallback((listener: () => void) => {
    window.addEventListener("storage", listener);
    window.addEventListener("harong:storage", listener);
    return () => {
      window.removeEventListener("storage", listener);
      window.removeEventListener("harong:storage", listener);
    };
  }, []);
  const getSnapshot = useCallback(() => getUnreadMessageCount(userId), [userId]);
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}

function NotificationLink({ userId, mobile = false }: { userId: string; mobile?: boolean }) {
  const pathname = usePathname();
  const unreadCount = useUnreadNotifications(userId);
  const active = pathname === "/notifications";
  return (
    <Link
      href="/notifications"
      className={mobile ? `bottom-nav-item ${active ? "active" : ""}` : `notification-nav-link ${active ? "active" : ""}`}
      aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
      aria-current={active ? "page" : undefined}
    >
      <Bell size={mobile ? 19 : 18} aria-hidden="true" />
      {mobile && <span>Alerts</span>}
      {unreadCount > 0 && <span className="nav-count-badge" aria-hidden="true">{unreadCount}</span>}
    </Link>
  );
}

const STUDENT_ITEMS = [
  { label: "Browse", href: "/listings", icon: House },
  { label: "Saved", href: "/saved", icon: Heart },
  { label: "Roommates", href: "/roommates", icon: Users },
  { label: "Messages", href: "/messages", icon: Mail },
  { label: "Profile", href: "/profile", icon: UserRound },
];
const OWNER_ITEMS = [
  { label: "My listings", href: "/dashboard", icon: BedDouble },
  { label: "Messages", href: "/messages", icon: Mail },
  { label: "Profile", href: "/profile", icon: UserRound },
];
const ADMIN_ITEMS = [
  { label: "Review queue", href: "/admin/queue", icon: Shield },
];

export function TopNav() {
  const { role, savedIds, user } = useAppState();
  const pathname = usePathname();
  const items = role === "student" ? STUDENT_ITEMS : role === "admin" ? ADMIN_ITEMS : OWNER_ITEMS;
  const unreadMessages = useUnreadMessages(user.id);

  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        <Link className="wordmark" href="/" aria-label="Harong home">HARONG<span>.</span></Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {items.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`nav-link ${pathname.startsWith(item.href) ? "active" : ""}`}
            >
              {item.label}
              {item.href === "/messages" && unreadMessages > 0 && (
                <span className="nav-count-badge" aria-label={`${unreadMessages} unread messages`}>{unreadMessages}</span>
              )}
              {item.href === "/saved" && savedIds.length > 0 && (
                <span className="nav-count-badge" aria-label={`${savedIds.length} saved listings`}>{savedIds.length}</span>
              )}
            </Link>
          ))}
        </nav>
        <NotificationLink userId={user.id} />
        <span className="nav-profile" role="img" aria-label={`${role} demo profile`}>
          <UserRound size={18} aria-hidden="true" />
        </span>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { role, savedIds, user } = useAppState();
  const pathname = usePathname();
  const items = role === "student" ? STUDENT_ITEMS : role === "admin" ? ADMIN_ITEMS : OWNER_ITEMS;
  const unreadMessages = useUnreadMessages(user.id);

  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname.startsWith(item.href);
        const content = (
          <>
            <Icon size={19} aria-hidden="true" />
            <span>{item.label}</span>
            {item.href === "/saved" && savedIds.length > 0 && (
              <span className="nav-count-badge" aria-label={`${savedIds.length} saved listings`}>{savedIds.length}</span>
            )}
            {item.href === "/messages" && unreadMessages > 0 && (
              <span className="nav-count-badge" aria-label={`${unreadMessages} unread messages`}>{unreadMessages}</span>
            )}
          </>
        );
        return (
          <Link
            key={item.label}
            href={item.href}
            className={`bottom-nav-item ${active ? "active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {content}
          </Link>
        );
      })}
      <NotificationLink userId={user.id} mobile />
    </nav>
  );
}

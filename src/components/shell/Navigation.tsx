"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BedDouble, Heart, House, Mail, Shield, UserRound, Users } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";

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
  const { role, savedIds } = useAppState();
  const pathname = usePathname();
  const items = role === "student" ? STUDENT_ITEMS : role === "admin" ? ADMIN_ITEMS : OWNER_ITEMS;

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
              {item.href === "/saved" && savedIds.length > 0 && (
                <span className="nav-count-badge" aria-label={`${savedIds.length} saved listings`}>{savedIds.length}</span>
              )}
            </Link>
          ))}
        </nav>
        <span className="nav-profile" aria-label={`${role} demo profile`}>
          <UserRound size={18} />
        </span>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { role, savedIds } = useAppState();
  const pathname = usePathname();
  const items = role === "student" ? STUDENT_ITEMS : role === "admin" ? ADMIN_ITEMS : OWNER_ITEMS;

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
    </nav>
  );
}

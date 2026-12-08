"use client";

import Link from "next/link";
import { useAppState } from "@/components/ui/AppState";
import { EmptyState } from "@/components/ui";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const { role } = useAppState();
  if (role !== "admin") {
    return (
      <main className="content-container admin-page">
        <h1 className="visually-hidden">Administrator tools</h1>
        <EmptyState title="Administrator tools are for admins only." description="Switch to Admin in the demo bar to continue." action={<Link className="button button-outline" href="/">Back home</Link>} />
      </main>
    );
  }
  return (
    <>
      <nav className="admin-shortcuts content-container" aria-label="Administrator sections">
        <Link href="/admin/queue">Review queue</Link>
        <Link href="/admin/hidden">Hidden listings</Link>
        <Link href="/admin/accounts">Accounts</Link>
        <Link href="/admin/log">Moderation log</Link>
        <Link href="/admin/analytics">Analytics</Link>
      </nav>
      {children}
    </>
  );
}

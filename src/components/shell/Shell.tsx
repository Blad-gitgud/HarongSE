"use client";

import type { ReactNode } from "react";
import { DemoBar } from "@/components/shell/DemoBar";
import { BottomNav, TopNav } from "@/components/shell/Navigation";
import Link from "next/link";
import { useAppState } from "@/components/ui/AppState";

export function Shell({ children }: { children: ReactNode }) {
  const { user } = useAppState();
  if (user.suspended) {
    return (
      <>
        <DemoBar />
        <main className="suspended-page">
          <section className="suspended-card card">
            <h1>Your account is suspended.</h1>
            <p>Contact an administrator to ask for a review.</p>
            <Link href="/login" className="button button-outline">Back to login</Link>
          </section>
        </main>
      </>
    );
  }
  return (
    <>
      <DemoBar />
      <TopNav />
      <div className="page-content">{children}</div>
      <footer className="site-footer">Prototype with sample data</footer>
      <BottomNav />
    </>
  );
}

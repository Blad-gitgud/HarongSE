"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DemoBar } from "@/components/shell/DemoBar";
import { BottomNav, TopNav } from "@/components/shell/Navigation";
import Link from "next/link";
import { useAppState } from "@/components/ui/AppState";
import { Button, Modal } from "@/components/ui";
import { getSessionTimeoutStatus, SESSION_TIMEOUT_SECONDS } from "@/lib/session";

export function Shell({ children }: { children: ReactNode }) {
  const { user } = useAppState();
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations()
        .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
        .catch((error: unknown) => {
          console.error("Unable to remove the HARONG service worker in development.", error);
        });
      return;
    }
    navigator.serviceWorker.register("/sw.js?v=2").catch((error: unknown) => {
      console.error("Unable to register the HARONG service worker.", error);
    });
  }, []);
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
      <SessionTimeout />
      <div className="page-content">{children}</div>
      <footer className="site-footer">Prototype with sample data</footer>
      <BottomNav />
    </>
  );
}

function SessionTimeout() {
  const pathname = usePathname();
  const router = useRouter();
  const [lastActivity, setLastActivity] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const expiredRef = useRef(false);
  const excludedRoute = ["/login", "/register", "/forgot-password", "/check-inbox", "/confirmed"]
    .some((route) => pathname === route || pathname.startsWith(`${route}/`));
  const status = getSessionTimeoutStatus(lastActivity, now, SESSION_TIMEOUT_SECONDS);

  useEffect(() => {
    if (excludedRoute) return;
    const markActivity = () => {
      if (status.phase !== "warning") setLastActivity(Date.now());
    };
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    window.addEventListener("pointerdown", markActivity);
    window.addEventListener("keydown", markActivity);
    window.addEventListener("scroll", markActivity, true);
    window.addEventListener("touchstart", markActivity);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pointerdown", markActivity);
      window.removeEventListener("keydown", markActivity);
      window.removeEventListener("scroll", markActivity, true);
      window.removeEventListener("touchstart", markActivity);
    };
  }, [excludedRoute, status.phase]);

  useEffect(() => {
    if (!excludedRoute && status.phase === "expired" && !expiredRef.current) {
      expiredRef.current = true;
      router.replace("/login?notice=session-timeout");
    }
  }, [excludedRoute, router, status.phase]);

  if (excludedRoute || status.phase !== "warning") return null;
  const staySignedIn = (event?: MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault();
    expiredRef.current = false;
    const activityTime = Date.now();
    setLastActivity(activityTime);
    setNow(activityTime);
  };
  const seconds = Math.ceil(status.remainingMs / 1000);
  return (
    <Modal title="Session timeout warning" onClose={staySignedIn}>
      <p>You will be signed out. Stay signed in?</p>
      <p className="muted-copy">Automatic sign-out in {seconds} second{seconds === 1 ? "" : "s"}.</p>
      <div className="modal-actions">
        <Button onClick={staySignedIn}>Stay signed in</Button>
      </div>
    </Modal>
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, Card } from "@/components/ui";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("A HARONG page failed to render.", error);
  }, [error]);

  return (
    <main className="content-container friendly-error-page">
      <Card className="friendly-error-card">
        <p className="eyebrow">Something went wrong</p>
        <h1>We couldn’t open this page.</h1>
        <p>Your local demo data is still here. Try again, or return to the HARONG home page.</p>
        <div className="friendly-error-actions">
          <Button onClick={reset}>Try again</Button>
          <Link className="button button-outline" href="/">Back to home</Link>
        </div>
      </Card>
    </main>
  );
}

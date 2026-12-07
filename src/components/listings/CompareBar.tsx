"use client";

import { ArrowRight, Scale } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";

export function CompareBar() {
  const router = useRouter();
  const { compareIds } = useAppState();
  if (compareIds.length === 0) return null;
  return (
    <aside className="compare-bar" aria-live="polite">
      <div className="compare-bar-copy">
        <Scale size={19} aria-hidden="true" />
        <strong>{compareIds.length} selected</strong>
        <span>Select 2 or 3 places to compare</span>
      </div>
      <Button
        variant="outline"
        disabled={compareIds.length < 2}
        onClick={() => router.push("/compare")}
      >
        Compare <ArrowRight size={16} aria-hidden="true" />
      </Button>
    </aside>
  );
}

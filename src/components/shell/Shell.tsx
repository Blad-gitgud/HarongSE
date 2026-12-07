"use client";

import type { ReactNode } from "react";
import { DemoBar } from "@/components/shell/DemoBar";
import { BottomNav, TopNav } from "@/components/shell/Navigation";

export function Shell({ children }: { children: ReactNode }) {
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

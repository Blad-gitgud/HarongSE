"use client";

import dynamic from "next/dynamic";
import type { Listing } from "@/types";

const LeafletListingsMap = dynamic(
  () => import("@/components/listings/LeafletListingsMap"),
  {
    ssr: false,
    loading: () => <div className="listing-map map-loading" role="status">Loading map…</div>,
  },
);

export function ListingMap({ listings }: { listings: Listing[] }) {
  return <LeafletListingsMap listings={listings} />;
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAppState } from "@/components/ui/AppState";
import { EmptyState, Skeleton, useToast } from "@/components/ui";
import { ListingCard } from "@/components/listings/ListingCard";
import { getListing } from "@/lib/api";
import type { Listing } from "@/types";

export function SavedListingsView() {
  const { role, savedIds } = useAppState();
  const showToast = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const savedIdsKey = JSON.stringify(savedIds);

  useEffect(() => {
    let active = true;
    if (!savedIds.length) return () => { active = false; };
    Promise.all(savedIds.map((id) => getListing(id)))
      .then((results) => {
        if (active) {
          setListings(results.filter((listing): listing is Listing => listing !== null));
          setLoadedFor(savedIdsKey);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to load saved listings.");
          setLoadedFor(savedIdsKey);
        }
      });
    return () => { active = false; };
  }, [savedIds, savedIdsKey, showToast]);

  const loading = savedIds.length > 0 && loadedFor !== savedIdsKey;
  const visibleListings = savedIds.length ? listings : [];

  if (role !== "student") {
    return (
      <main className="content-container saved-page">
        <EmptyState title="Saved listings are for students." description="Switch to a Student account in the demo bar." />
      </main>
    );
  }

  return (
    <main className="content-container saved-page">
      <div className="page-heading-row">
        <div><p className="eyebrow">Keep your options close</p><h1>Saved listings</h1></div>
      </div>
      {loading ? (
        <div className="listing-grid">
          {Array.from({ length: 2 }, (_, index) => <Skeleton className="roommate-skeleton card" key={index} />)}
        </div>
      ) : visibleListings.length ? (
        <div className="listing-grid">
          {visibleListings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
        </div>
      ) : (
        <EmptyState
          title="No saved listings yet"
          description="Use the heart on a place to keep it here for later."
          action={<Link className="button button-primary" href="/listings">Browse listings</Link>}
        />
      )}
    </main>
  );
}

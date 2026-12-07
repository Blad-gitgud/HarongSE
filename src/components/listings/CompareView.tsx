"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, X } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { Button, Chip, EmptyState, PhotoPlaceholder, StarRating, VacancyChip } from "@/components/ui";
import { distanceInKm, getListing } from "@/lib/api";
import type { Listing } from "@/types";

export function CompareView() {
  const router = useRouter();
  const { compareIds, removeCompare } = useAppState();
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all(compareIds.map((id) => getListing(id))).then((results) => {
      if (active) setListings(results.filter((listing): listing is Listing => listing !== null));
    });
    return () => { active = false; };
  }, [compareIds]);

  if (compareIds.length < 2) {
    return (
      <main className="content-container compare-page">
        <Link href="/listings" className="back-link"><ArrowLeft size={16} /> Back to listings</Link>
        <EmptyState
          title="Choose at least 2 places to compare"
          description="Select up to 3 listings and compare their details side by side."
          action={<Link className="button button-primary" href="/listings">Browse listings</Link>}
        />
      </main>
    );
  }

  if (listings.length === 0) {
    return (
      <main className="content-container compare-page">
        <div className="listing-grid">
          {compareIds.map((id) => <div className="skeleton-card card" key={id}><PhotoPlaceholder /></div>)}
        </div>
      </main>
    );
  }

  const cheapest = listings.reduce((best, listing) => listing.price < best.price ? listing : best);
  const nearest = listings.reduce((best, listing) =>
    distanceInKm(listing.lat, listing.lng) < distanceInKm(best.lat, best.lng) ? listing : best,
  );

  return (
    <main className="content-container compare-page">
      <Link href="/listings" className="back-link"><ArrowLeft size={16} /> Back to listings</Link>
      <div className="page-heading-row">
        <div><p className="eyebrow">Side by side</p><h1>Compare places</h1><p className="page-intro">Compare the details and find what fits you best.</p></div>
      </div>
      <div className="comparison-scroll">
        <div className="comparison-grid" style={{ "--comparison-count": listings.length } as CSSProperties}>
          <div className="comparison-label-column">
            <div className="comparison-label-placeholder" />
            {["Price", "Vacancy", "Rating", "Type", "Street", "Room-sharing", "Facilities", "Safety (declared)", "Contact", "Distance from NCF"].map((label) => (
              <strong className="comparison-label" key={label}>{label}</strong>
            ))}
          </div>
          {listings.map((listing) => {
            const distance = distanceInKm(listing.lat, listing.lng);
            return (
              <article className="comparison-column card" key={listing.id}>
                <div className="comparison-place">
                  <button type="button" className="remove-compare" aria-label={`Remove ${listing.name}`} onClick={() => removeCompare(listing.id)}><X size={16} /></button>
                  <Link href={`/listings/${listing.id}`} className="comparison-photo-link"><PhotoPlaceholder className="comparison-photo" /></Link>
                  <Link href={`/listings/${listing.id}`} className="comparison-title">{listing.name}</Link>
                  <div className="comparison-badges">
                    {listing.id === cheapest.id && <Chip className="best-chip"><Check size={13} /> Best price</Chip>}
                    {listing.id === nearest.id && <Chip className="best-chip"><Check size={13} /> Nearest</Chip>}
                  </div>
                </div>
                <div className="comparison-value price-value">₱{listing.price.toLocaleString()} / mo</div>
                <div className="comparison-value"><VacancyChip vacancy={listing.vacancy} /></div>
                <div className="comparison-value"><StarRating rating={listing.rating} count={listing.ratingCount} /></div>
                <div className="comparison-value">{listing.type}</div>
                <div className="comparison-value">{listing.street}</div>
                <div className="comparison-value">{listing.roomSharing.join(", ")}</div>
                <div className="comparison-value">{listing.facilities.join(", ")}</div>
                <div className="comparison-value">{listing.safety.length ? listing.safety.join(", ") : "Not declared"}</div>
                <div className="comparison-value">{listing.contact}</div>
                <div className="comparison-value">{Math.round(distance * 1000)} m</div>
              </article>
            );
          })}
        </div>
      </div>
      <div className="compare-return"><Button variant="outline" onClick={() => router.push("/listings")}>Add another place</Button></div>
    </main>
  );
}

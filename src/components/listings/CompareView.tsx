"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Copy, X } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { Button, Chip, EmptyState, PhotoPlaceholder, StarRating, VacancyChip, useToast } from "@/components/ui";
import { distanceInKm, getListing } from "@/lib/api";
import type { Listing } from "@/types";

type ComparisonRow = {
  key: string;
  label: string;
  compare: (listing: Listing) => string;
  render: (listing: Listing) => ReactNode;
};

const COMPARISON_ROWS: ComparisonRow[] = [
  { key: "price", label: "Price", compare: (listing) => String(listing.price), render: (listing) => `₱${listing.price.toLocaleString()} / mo` },
  { key: "vacancy", label: "Vacancy", compare: (listing) => listing.vacancy, render: (listing) => <VacancyChip vacancy={listing.vacancy} /> },
  { key: "rating", label: "Rating", compare: (listing) => String(listing.rating), render: (listing) => <StarRating rating={listing.rating} count={listing.ratingCount} /> },
  { key: "type", label: "Type", compare: (listing) => listing.type, render: (listing) => listing.type },
  { key: "street", label: "Street", compare: (listing) => listing.street, render: (listing) => listing.street },
  { key: "sharing", label: "Room-sharing", compare: (listing) => listing.roomSharing.join(", "), render: (listing) => listing.roomSharing.join(", ") },
  { key: "facilities", label: "Facilities", compare: (listing) => listing.facilities.join(", "), render: (listing) => listing.facilities.join(", ") },
  { key: "safety", label: "Safety (declared)", compare: (listing) => listing.safety.join(", "), render: (listing) => listing.safety.length ? listing.safety.join(", ") : "Not declared" },
  { key: "contact", label: "Contact", compare: (listing) => listing.contact, render: (listing) => listing.contact },
  { key: "distance", label: "Distance from NCF", compare: (listing) => String(Math.round(distanceInKm(listing.lat, listing.lng) * 1000)), render: (listing) => `${Math.round(distanceInKm(listing.lat, listing.lng) * 1000)} m` },
];

export function CompareView({ initialIds }: { initialIds?: string[] }) {
  const router = useRouter();
  const showToast = useToast();
  const { compareIds, removeCompare } = useAppState();
  const [sharedIds, setSharedIds] = useState(initialIds ?? []);
  const [showDifferencesOnly, setShowDifferencesOnly] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loadedIdsKey, setLoadedIdsKey] = useState<string | null>(null);
  const comparisonIds = initialIds === undefined ? compareIds : sharedIds;
  const comparisonIdsKey = JSON.stringify(comparisonIds);

  useEffect(() => {
    let active = true;
    Promise.all(comparisonIds.map((id) => getListing(id))).then((results) => {
      if (active) {
        setListings(results.filter((listing): listing is Listing => listing !== null));
        setLoadedIdsKey(comparisonIdsKey);
      }
    }).catch((error: unknown) => {
      if (active) {
        showToast(error instanceof Error ? error.message : "Unable to load places to compare.");
        setListings([]);
        setLoadedIdsKey(comparisonIdsKey);
      }
    });
    return () => { active = false; };
  }, [comparisonIds, comparisonIdsKey, showToast]);

  const handleRemove = (listingId: string) => {
    if (initialIds === undefined) {
      removeCompare(listingId);
      return;
    }
    const nextIds = sharedIds.filter((id) => id !== listingId);
    setSharedIds(nextIds);
    if (compareIds.includes(listingId)) removeCompare(listingId);
    const query = nextIds.length ? `?ids=${nextIds.map(encodeURIComponent).join(",")}` : "";
    router.replace(`/compare${query}`, { scroll: false });
  };

  const copyLink = async () => {
    if (comparisonIds.length < 2) return;
    const query = `/compare?ids=${comparisonIds.map(encodeURIComponent).join(",")}`;
    setSharedIds(comparisonIds);
    router.replace(query, { scroll: false });
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${query}`);
      showToast("Compare link copied.");
    } catch (error) {
      showToast(error instanceof Error ? `Could not copy the compare link: ${error.message}` : "Could not copy the compare link.");
    }
  };

  const loading = loadedIdsKey !== comparisonIdsKey;

  if (comparisonIds.length < 2) {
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

  if (loading) {
    return (
      <main className="content-container compare-page">
        <div className="listing-grid">
          {comparisonIds.map((id) => <div className="skeleton-card card" key={id}><PhotoPlaceholder /></div>)}
        </div>
      </main>
    );
  }
  if (listings.length < 2) {
    return (
      <main className="content-container compare-page">
        <Link href="/listings" className="back-link"><ArrowLeft size={16} /> Back to listings</Link>
        <EmptyState
          title="Some selected places are no longer available"
          description="Choose at least two available listings to compare."
          action={<Link className="button button-primary" href="/listings">Browse listings</Link>}
        />
      </main>
    );
  }

  const cheapest = listings.reduce((best, listing) => listing.price < best.price ? listing : best);
  const nearest = listings.reduce((best, listing) =>
    distanceInKm(listing.lat, listing.lng) < distanceInKm(best.lat, best.lng) ? listing : best,
  );
  const visibleRows = showDifferencesOnly
    ? COMPARISON_ROWS.filter((row) => new Set(listings.map((listing) => row.compare(listing))).size > 1)
    : COMPARISON_ROWS;

  return (
    <main className="content-container compare-page">
      <Link href="/listings" className="back-link"><ArrowLeft size={16} /> Back to listings</Link>
      <div className="page-heading-row">
        <div><p className="eyebrow">Side by side</p><h1>Compare places</h1><p className="page-intro">Compare the details and find what fits you best.</p></div>
        <Button variant="outline" onClick={copyLink}><Copy size={16} /> Copy link</Button>
      </div>
      <label className="comparison-differences-toggle">
        <input
          type="checkbox"
          checked={showDifferencesOnly}
          onChange={(event) => setShowDifferencesOnly(event.target.checked)}
        />
        Show differences only
      </label>
      <div className="comparison-scroll">
        <div
          className="comparison-grid"
          style={{
            "--comparison-count": listings.length,
            "--comparison-row-count": visibleRows.length,
          } as CSSProperties}
        >
          <div className="comparison-label-column">
            <div className="comparison-label-placeholder" />
            {visibleRows.map((row) => (
              <strong className="comparison-label" key={row.key}>{row.label}</strong>
            ))}
          </div>
          {listings.map((listing) => {
            return (
              <article className="comparison-column card" key={listing.id}>
                <div className="comparison-place">
                  <button type="button" className="remove-compare" aria-label={`Remove ${listing.name}`} onClick={() => handleRemove(listing.id)}><X size={16} /></button>
                  <Link href={`/listings/${listing.id}`} className="comparison-photo-link"><PhotoPlaceholder className="comparison-photo" /></Link>
                  <Link href={`/listings/${listing.id}`} className="comparison-title">{listing.name}</Link>
                  <div className="comparison-badges">
                    {listing.id === cheapest.id && <Chip className="best-chip"><Check size={13} /> Best price</Chip>}
                    {listing.id === nearest.id && <Chip className="best-chip"><Check size={13} /> Nearest</Chip>}
                  </div>
                </div>
                {visibleRows.map((row) => (
                  <div className={`comparison-value ${row.key === "price" ? "price-value" : ""}`} key={row.key}>
                    {row.render(listing)}
                  </div>
                ))}
              </article>
            );
          })}
        </div>
      </div>
      {showDifferencesOnly && visibleRows.length === 0 && (
        <p className="comparison-no-differences">All compared details are the same.</p>
      )}
      <div className="compare-return"><Button variant="outline" onClick={() => router.push("/listings")}>Add another place</Button></div>
    </main>
  );
}

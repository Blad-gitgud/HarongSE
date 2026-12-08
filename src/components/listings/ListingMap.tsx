"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SimMap } from "@/components/map/SimMap";
import { Card, VacancyChip } from "@/components/ui";
import { listingDirectionLabel } from "@/lib/geo";
import type { Listing } from "@/types";

export function ListingMap({ listings }: { listings: Listing[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(listings[0]?.id ?? null);
  const selectedListing = selectedId === null
    ? null
    : listings.find((listing) => listing.id === selectedId) ?? listings[0] ?? null;

  return (
    <div className="listing-map">
      <SimMap
        listings={listings}
        selectedListingId={selectedListing?.id ?? null}
        onSelectListing={(listing) => setSelectedId(listing?.id ?? null)}
      />
      {selectedListing && (
        <Card className="sim-map-popup">
          <div>
            <p className="eyebrow">{selectedListing.street}</p>
            <h2>{selectedListing.name}</h2>
            <p>₱{selectedListing.price.toLocaleString()} / month</p>
          </div>
          <div className="sim-map-popup-meta">
            <VacancyChip vacancy={selectedListing.vacancy} />
            <span>{listingDirectionLabel(selectedListing)} from NCF</span>
          </div>
          <div className="sim-map-popup-actions">
            <Link className="button button-primary" href={`/listings/${selectedListing.id}`}>View details</Link>
            <a
              className="button button-outline"
              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedListing.lat},${selectedListing.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              Get directions <ArrowUpRight size={15} />
            </a>
          </div>
        </Card>
      )}
    </div>
  );
}

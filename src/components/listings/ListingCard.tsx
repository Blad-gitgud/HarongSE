"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { Checkbox, Chip, PhotoPlaceholder, StarRating, VacancyChip } from "@/components/ui";
import { distanceInKm } from "@/lib/api";
import type { Listing } from "@/types";

export function ListingCard({ listing }: { listing: Listing }) {
  const { compareIds, toggleCompare } = useAppState();
  const distance = Math.round(distanceInKm(listing.lat, listing.lng) * 1000);
  return (
    <article className="listing-card card">
      <Link href={`/listings/${listing.id}`} className="listing-image-link" aria-label={`View ${listing.name}`}>
        <PhotoPlaceholder className="listing-photo" />
      </Link>
      <div className="listing-card-body">
        <div className="listing-card-heading">
          <div className="listing-heading-copy">
            <Link href={`/listings/${listing.id}`} className="listing-title">
              {listing.name}
            </Link>
            <div className="listing-meta">
              <Chip><MapPin size={13} aria-hidden="true" />{listing.street}</Chip>
              <span>{distance} m from NCF</span>
            </div>
          </div>
          <VacancyChip vacancy={listing.vacancy} />
        </div>
        <div className="listing-card-bottom">
          <div>
            <p className="listing-price">₱{listing.price.toLocaleString()}<span> / month</span></p>
            <StarRating rating={listing.rating} count={listing.ratingCount} />
          </div>
          <Checkbox
            id={`compare-${listing.id}`}
            label="Compare"
            checked={compareIds.includes(listing.id)}
            onChange={() => toggleCompare(listing.id)}
            className="compare-checkbox"
          />
        </div>
      </div>
    </article>
  );
}

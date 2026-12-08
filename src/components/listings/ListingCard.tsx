"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, MapPin } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { Checkbox, Chip, PhotoPlaceholder, StarRating, VacancyChip } from "@/components/ui";
import { distanceInKm } from "@/lib/api";
import { formatListingUpdatedAt } from "@/lib/listing-freshness";
import type { Listing } from "@/types";

export function ListingCard({ listing }: { listing: Listing }) {
  const { compareIds, role, savedIds, toggleCompare, toggleSaved } = useAppState();
  const distance = Math.round(distanceInKm(listing.lat, listing.lng) * 1000);
  return (
    <article className="listing-card card">
      <Link href={`/listings/${listing.id}`} className="listing-image-link" aria-label={`View ${listing.name}`}>
        {listing.photos?.[0]
          ? <Image className="listing-photo listing-photo-image" src={listing.photos[0]} alt={listing.name} width={480} height={320} unoptimized />
          : <PhotoPlaceholder className="listing-photo" />}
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
            <p className="listing-updated-at">{formatListingUpdatedAt(listing.updatedAt)}</p>
          </div>
          <VacancyChip vacancy={listing.vacancy} />
        </div>
        <div className="listing-card-bottom">
          <div>
            <p className="listing-price">₱{listing.price.toLocaleString()}<span> / month</span></p>
            <StarRating rating={listing.rating} count={listing.ratingCount} />
          </div>
          <div className="listing-card-actions">
            {role === "student" && (
              <button
                type="button"
                className={`save-listing-button ${savedIds.includes(listing.id) ? "is-saved" : ""}`}
                aria-label={savedIds.includes(listing.id) ? `Remove ${listing.name} from saved listings` : `Save ${listing.name}`}
                aria-pressed={savedIds.includes(listing.id)}
                onClick={() => toggleSaved(listing.id)}
              >
                <Heart size={16} aria-hidden="true" />
              </button>
            )}
            <Checkbox
              id={`compare-${listing.id}`}
              label="Compare"
              checked={compareIds.includes(listing.id)}
              onChange={() => toggleCompare(listing.id)}
              className="compare-checkbox"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

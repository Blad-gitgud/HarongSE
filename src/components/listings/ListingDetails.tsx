"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, MapPin, MessageCircle, Scale, Star } from "lucide-react";
import { Banner, Button, Chip, PhotoPlaceholder, StarRating, VacancyChip, useToast } from "@/components/ui";
import { distanceInKm } from "@/lib/api";
import type { Listing, Review } from "@/types";

export function ListingDetails({
  listing,
  reviews,
}: {
  listing: Listing;
  reviews: Review[];
}) {
  const showToast = useToast();
  const distance = distanceInKm(listing.lat, listing.lng);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${listing.lat},${listing.lng}`;
  const actions = [
    { label: "Message owner", icon: MessageCircle },
    { label: "Rate this place", icon: Star },
  ];

  return (
    <main className="content-container detail-page">
      <Link href="/listings" className="back-link"><ArrowLeft size={16} /> Back to listings</Link>
      <div className="detail-layout">
        <div className="detail-main">
          <div className="detail-gallery">
            <PhotoPlaceholder className="detail-photo detail-photo-main" />
            <PhotoPlaceholder className="detail-photo detail-photo-secondary" />
            <PhotoPlaceholder className="detail-photo detail-photo-secondary" />
          </div>
          <div className="detail-title-row">
            <div>
              <p className="eyebrow">{listing.type}</p>
              <h1>{listing.name}</h1>
              <div className="detail-meta">
                <Chip><MapPin size={14} />{listing.street}</Chip>
                <StarRating rating={listing.rating} count={listing.ratingCount} />
                <VacancyChip vacancy={listing.vacancy} />
              </div>
            </div>
            <p className="detail-price">₱{listing.price.toLocaleString()}<span>/ month</span></p>
          </div>
          <p className="detail-description">{listing.description}</p>
          <Banner>
            Details are declared by the poster. Confirm them and meet in a safe place before paying a deposit.
          </Banner>
          <section className="detail-section">
            <h2>Place details</h2>
            <dl className="details-table">
              <div><dt>Type</dt><dd>{listing.type}</dd></div>
              <div><dt>Street</dt><dd>{listing.street}</dd></div>
              <div><dt>Room-sharing</dt><dd>{listing.roomSharing}</dd></div>
              <div><dt>Facilities</dt><dd>{listing.facilities.join(", ")}</dd></div>
              <div><dt>Safety (declared)</dt><dd>{listing.safety.length ? listing.safety.join(", ") : "Not declared"}</dd></div>
              <div><dt>Contact</dt><dd>{listing.contact}</dd></div>
            </dl>
          </section>
          <section className="distance-card">
            <div className="distance-icon"><MapPin size={20} /></div>
            <div>
              <h2>{Math.round(distance * 1000)} m from NCF</h2>
              <p>Approximate distance from the demo campus location.</p>
            </div>
            <a href={directionsUrl} target="_blank" rel="noreferrer">
              Get directions <ArrowUpRight size={15} />
            </a>
          </section>
          <section className="detail-section reviews-section">
            <div className="reviews-heading">
              <div><h2>Recent ratings</h2><p>Sample feedback from demo users</p></div>
              <StarRating rating={listing.rating} count={listing.ratingCount} />
            </div>
            <div className="review-grid">
              {reviews.slice(0, 3).map((review) => (
                <article className="review-card" key={review.id}>
                  <div className="review-top"><strong>{review.author}</strong><StarRating rating={review.rating} /></div>
                  <p>{review.comment}</p>
                  <time dateTime={review.createdAt}>{new Date(`${review.createdAt}T12:00:00`).toLocaleDateString("en", { month: "short", year: "numeric" })}</time>
                </article>
              ))}
            </div>
          </section>
        </div>
        <aside className="detail-actions card">
          <p className="eyebrow">Interested?</p>
          {actions.map(({ label, icon: Icon }) => (
            <Button key={label} onClick={() => showToast("Coming soon in this demo.")}>
              <Icon size={17} /> {label}
            </Button>
          ))}
          <Button variant="outline" onClick={() => showToast("Coming soon in this demo.")}>
            Report this listing
          </Button>
          <Button variant="ghost" onClick={() => showToast("Coming soon in this demo.")}>
            <Scale size={17} />
            Add to compare
          </Button>
          <p className="safe-note">Never send a deposit before verifying the place and meeting safely.</p>
        </aside>
      </div>
    </main>
  );
}

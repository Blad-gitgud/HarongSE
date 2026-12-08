"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, Flag, Heart, MapPin, MessageCircle, Scale, Share2, Star } from "lucide-react";
import { Banner, Button, Chip, Modal, PhotoPlaceholder, StarRating, VacancyChip, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { ReportModal } from "@/components/listings/ReportModal";
import { SimMap } from "@/components/map/SimMap";
import { copyCurrentPageLink } from "@/lib/share";
import { findOrCreateThread, getListing, getReviews, recordListingView, saveReview } from "@/lib/api";
import { listingDirectionLabel } from "@/lib/geo";
import { formatListingUpdatedAt } from "@/lib/listing-freshness";
import type { Listing, Review } from "@/types";

export function ListingDetails({
  listing,
  reviews,
}: {
  listing: Listing;
  reviews: Review[];
}) {
  const showToast = useToast();
  const router = useRouter();
  const { user, role, savedIds, toggleCompare, toggleSaved, compareIds, recordRecentlyViewed } = useAppState();
  const [currentListing, setCurrentListing] = useState(listing);
  const [currentReviews, setCurrentReviews] = useState(reviews);
  const [ratingModal, setRatingModal] = useState(false);
  const [reportModal, setReportModal] = useState(false);
  const [reportedUser, setReportedUser] = useState(false);
  const [reportedReviewId, setReportedReviewId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [savingRating, setSavingRating] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const countedViewFor = useRef<string | null>(null);
  const photos = currentListing.photos ?? [];

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${currentListing.lat},${currentListing.lng}`;
  const ownReview = currentReviews.find((review) => review.userId === user.id);
  const canRate = role === "student" && currentListing.ownerId !== user.id;
  const canMessage = role === "student" && currentListing.ownerId !== user.id;
  const ownerName = currentListing.contact.split(" · ")[0] || "listing owner";

  useEffect(() => {
    recordRecentlyViewed(currentListing.id);
    if (role !== "student" || countedViewFor.current === currentListing.id) return;
    countedViewFor.current = currentListing.id;
    void recordListingView(currentListing.id, user.id).catch((error: unknown) => {
      countedViewFor.current = null;
      showToast(error instanceof Error ? error.message : "Unable to record listing view.");
    });
  }, [currentListing.id, recordRecentlyViewed, role, showToast, user.id]);

  const movePhoto = (offset: -1 | 1) => {
    if (photos.length > 1) {
      setPhotoIndex((current) => (current + offset + photos.length) % photos.length);
    }
  };

  return (
    <main className="content-container detail-page">
      <Link href="/listings" className="back-link"><ArrowLeft size={16} /> Back to listings</Link>
      <div className="detail-layout">
        <div className="detail-main">
          <div
            className="detail-gallery"
            role="region"
            aria-label={`${currentListing.name} photo gallery`}
            tabIndex={photos.length > 1 ? 0 : undefined}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") movePhoto(-1);
              if (event.key === "ArrowRight") movePhoto(1);
            }}
          >
            <div className="detail-gallery-stage">
              {photos.length ? (
                <Image
                  className="detail-gallery-image"
                  src={photos[photoIndex]}
                  alt={currentListing.name}
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 767px) 100vw, 75vw"
                />
              ) : <PhotoPlaceholder className="detail-photo detail-photo-main" />}
              {photos.length > 1 && (
                <>
                  <button type="button" className="gallery-arrow gallery-previous" aria-label="Previous photo" onClick={() => movePhoto(-1)}><ChevronLeft size={18} /></button>
                  <button type="button" className="gallery-arrow gallery-next" aria-label="Next photo" onClick={() => movePhoto(1)}><ArrowRight size={18} /></button>
                  <span className="gallery-counter" aria-live="polite">{photoIndex + 1} / {photos.length}</span>
                </>
              )}
            </div>
            {photos.length > 1 && (
              <div className="detail-gallery-thumbnails" aria-label="Choose a photo">
                {photos.map((photo, index) => (
                  <button
                    type="button"
                    className={`gallery-thumbnail ${index === photoIndex ? "is-current" : ""}`}
                    key={`${index}-${photo.slice(0, 32)}`}
                    aria-label={`Show photo ${index + 1}`}
                    aria-current={index === photoIndex ? "true" : undefined}
                    onClick={() => setPhotoIndex(index)}
                  >
                    <Image src={photo} alt="" width={100} height={72} unoptimized />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="detail-title-row">
            <div>
              <p className="eyebrow">{currentListing.type}</p>
              <h1>{currentListing.name}</h1>
              <div className="detail-meta">
                <Chip><MapPin size={14} />{currentListing.street}</Chip>
                <StarRating rating={currentListing.rating} count={currentListing.ratingCount} />
                <VacancyChip vacancy={currentListing.vacancy} />
                <span className="listing-updated-at">{formatListingUpdatedAt(currentListing.updatedAt)}</span>
              </div>
            </div>
            <p className="detail-price">₱{currentListing.price.toLocaleString()}<span>/ month</span></p>
          </div>
          <p className="detail-description">{currentListing.description}</p>
          <Banner>
            Details are declared by the poster. Confirm them and meet in a safe place before paying a deposit.
          </Banner>
          <section className="detail-section">
            <h2>Place details</h2>
            <dl className="details-table">
              <div><dt>Type</dt><dd>{currentListing.type}</dd></div>
              <div><dt>Street</dt><dd>{currentListing.street}</dd></div>
              <div><dt>Room-sharing</dt><dd>{currentListing.roomSharing.join(", ")}</dd></div>
              <div><dt>Facilities</dt><dd>{currentListing.facilities.join(", ")}</dd></div>
              <div><dt>Safety (declared)</dt><dd>{currentListing.safety.length ? currentListing.safety.join(", ") : "Not declared"}</dd></div>
              <div><dt>Contact</dt><dd>{currentListing.contact}</dd></div>
            </dl>
          </section>
          <section className="detail-section distance-card">
            <div className="distance-card-heading">
              <div><h2>{listingDirectionLabel(currentListing)} from NCF</h2><p>Approximate distance from the demo campus location.</p></div>
              <a href={directionsUrl} target="_blank" rel="noreferrer" aria-label="Get directions. Opens in your map app and needs internet.">
                Get directions <ArrowUpRight size={15} />
              </a>
            </div>
            <SimMap listings={[currentListing]} selectedListingId={currentListing.id} mini />
            <p className="map-directions-note">Opens in your map app (needs internet).</p>
          </section>
          <section className="detail-section reviews-section">
            <div className="reviews-heading">
              <div><h2>Recent ratings</h2><p>Sample feedback from demo users</p></div>
              <StarRating rating={currentListing.rating} count={currentListing.ratingCount} />
            </div>
            <div className="review-grid">
              {currentReviews.slice(0, 3).map((review) => (
                <article className="review-card" key={review.id}>
                  <div className="review-top"><strong>{review.author}</strong><StarRating rating={review.rating} /></div>
                  <p>{review.comment}</p>
                  <time dateTime={review.createdAt}>{formatReviewDate(review.createdAt)}</time>
                  <button type="button" className="review-report-link" disabled={role !== "student"} onClick={() => setReportedReviewId(review.id)}><Flag size={13} /> Report</button>
                </article>
              ))}
            </div>
          </section>
        </div>
        <aside className="detail-actions card">
          <p className="eyebrow">Interested?</p>
          <Button disabled={!canMessage} onClick={async () => {
            try {
              const thread = await findOrCreateThread(user.id, currentListing.id);
              router.push(`/messages/${thread.id}`);
            } catch (error) {
              showToast(error instanceof Error ? error.message : "Unable to open messages.");
            }
          }}>
            <MessageCircle size={17} /> Message owner
          </Button>
          <Button disabled={!canRate} variant="outline" onClick={() => {
            setRating(ownReview?.rating ?? 5);
            setComment(ownReview?.comment ?? "");
            setRatingModal(true);
          }}>
            <Star size={17} /> {ownReview ? "Update your rating" : "Rate this place"}
          </Button>
          {role === "student" && (
            <Button
              variant="outline"
              aria-pressed={savedIds.includes(currentListing.id)}
              onClick={() => {
                if (toggleSaved(currentListing.id)) {
                  showToast(savedIds.includes(currentListing.id) ? "Removed from saved listings." : "Saved for later.");
                }
              }}
            >
              <Heart size={17} fill={savedIds.includes(currentListing.id) ? "currentColor" : "none"} />
              {savedIds.includes(currentListing.id) ? "Saved listing" : "Save listing"}
            </Button>
          )}
          <Button disabled={role !== "student"} variant="outline" onClick={() => setReportModal(true)}>Report this listing</Button>
          <Button disabled={role !== "student" || currentListing.ownerId === user.id} variant="outline" aria-label={`Report user ${ownerName}`} onClick={() => setReportedUser(true)}>
            <Flag size={16} /> Report {ownerName}
          </Button>
          <Button variant="ghost" onClick={() => {
            toggleCompare(currentListing.id);
            showToast(compareIds.includes(currentListing.id) ? "Removed from compare." : "Added to compare.");
          }}>
            <Scale size={17} />
            {compareIds.includes(currentListing.id) ? "Remove from compare" : "Add to compare"}
          </Button>
          <Button variant="outline" onClick={async () => {
            try {
              await copyCurrentPageLink();
              showToast("Listing link copied.");
            } catch (error) {
              showToast(error instanceof Error ? error.message : "Unable to copy the listing link.");
            }
          }}>
            <Share2 size={17} /> Copy link
          </Button>
          <p className="safe-note">Never send a deposit before verifying the place and meeting safely.</p>
        </aside>
      </div>
      {ratingModal && (
        <Modal title={ownReview ? "Update your rating" : "Rate this place"} onClose={() => setRatingModal(false)}>
          <form className="rating-form" onSubmit={async (event) => {
            event.preventDefault();
            setSavingRating(true);
            try {
              await saveReview(currentListing.id, user, rating, comment);
              const [updatedListing, updatedReviews] = await Promise.all([
                getListing(currentListing.id),
                getReviews(currentListing.id),
              ]);
              if (!updatedListing) throw new Error("This listing is not available.");
              setCurrentListing(updatedListing);
              setCurrentReviews(updatedReviews);
              setRatingModal(false);
              showToast("Your rating was saved.");
            } catch (error) {
              showToast(error instanceof Error ? error.message : "Unable to save your rating.");
            } finally {
              setSavingRating(false);
            }
          }}>
            <fieldset className="rating-choice">
              <legend>Your rating</legend>
              <div className="rating-stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label key={value} aria-label={`${value} star${value === 1 ? "" : "s"}`}>
                    <input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} />
                    <span aria-hidden="true">{value <= rating ? "★" : "☆"}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field-label" htmlFor="rating-comment">Optional comment</label>
            <textarea id="rating-comment" className="text-input textarea-input" rows={3} maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} />
            <div className="modal-actions"><Button type="button" variant="outline" onClick={() => setRatingModal(false)}>Cancel</Button><Button disabled={savingRating}>{savingRating ? "Saving…" : "Save rating"}</Button></div>
          </form>
        </Modal>
      )}
      {reportModal && <ReportModal targetType="listing" targetId={currentListing.id} listingId={currentListing.id} onClose={() => setReportModal(false)} />}
      {reportedUser && <ReportModal targetType="user" targetId={currentListing.ownerId} targetName={ownerName} onClose={() => setReportedUser(false)} />}
      {reportedReviewId && <ReportModal targetType="review" targetId={reportedReviewId} listingId={currentListing.id} onClose={() => setReportedReviewId(null)} />}
    </main>
  );
}

function formatReviewDate(value: string): string {
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en", { month: "short", year: "numeric" });
}

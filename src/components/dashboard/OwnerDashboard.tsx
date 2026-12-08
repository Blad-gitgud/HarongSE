"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Eye, EyeOff, MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { useAppState } from "@/components/ui/AppState";
import { Button, Card, Chip, EmptyState, Modal, PhotoPlaceholder, Skeleton, StarRating, VacancyChip, useToast } from "@/components/ui";
import { getOwnerListings, removeListing, saveListing } from "@/lib/api";
import { isListingStale } from "@/lib/listing-freshness";
import type { Listing, Vacancy } from "@/types";

export function OwnerDashboard() {
  const { role, user } = useAppState();
  const showToast = useToast();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [vacancyListing, setVacancyListing] = useState<Listing | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Listing | null>(null);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setListings(await getOwnerListings(user.id));
    setLoading(false);
  }, [user.id]);

  useEffect(() => {
    let active = true;
    getOwnerListings(user.id)
      .then((result) => {
        if (active) {
          setListings(result);
          setLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to load your listings.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [showToast, user.id]);

  if (role !== "owner") {
    return (
      <main className="content-container dashboard-page">
        <EmptyState title="Switch to Owner to manage listings." description="Use the demo bar to switch to an owner account." />
      </main>
    );
  }
  if (loading) return <main className="content-container dashboard-page"><Skeleton className="dashboard-skeleton card" /></main>;

  const staleListings = listings.filter((listing) => isListingStale(listing.updatedAt));

  const updateVacancy = async (vacancy: Vacancy) => {
    if (!vacancyListing) return;
    setSaving(true);
    try {
      const result = await saveListing({ ...vacancyListing, vacancy }, user);
      await refresh();
      setVacancyListing(null);
      showToast(result.flags.length ? "Listing updated and flagged for review by simple rules." : "Vacancy updated.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to update vacancy.");
    } finally {
      setSaving(false);
    }
  };

  const confirmStillAvailable = async (listing: Listing) => {
    setSaving(true);
    try {
      await saveListing({ ...listing, vacancy: "Available" }, user);
      await refresh();
      showToast("Availability confirmed.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to confirm availability.");
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setSaving(true);
    try {
      await removeListing(removeTarget.id, user.id);
      await refresh();
      setRemoveTarget(null);
      showToast("Listing removed.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to remove listing.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="content-container dashboard-page">
      <div className="dashboard-heading">
        <div><p className="eyebrow">Owner dashboard</p><h1>My listings</h1><p className="page-intro">Manage the sample housing places attached to this demo owner.</p></div>
        <Link href="/dashboard/listings/new" className="button button-primary"><Plus size={17} /> Add a listing</Link>
      </div>
      {staleListings.length > 0 && (
        <div className="needs-update-banner" role="status">
          <strong>{staleListings.length} {staleListings.length === 1 ? "listing needs" : "listings need"} your attention.</strong>
          <span>Confirm availability or update the details.</span>
        </div>
      )}
      {listings.length ? (
        <div className="owner-listing-grid">
          {listings.map((listing) => (
            <Card className="owner-listing-card" key={listing.id}>
              <PhotoPlaceholder className="owner-listing-photo" />
              <div className="owner-listing-content">
                <div className="owner-listing-title-row">
                  <div><h2>{listing.name}</h2><p>{listing.street} · ₱{listing.price.toLocaleString()} / month</p></div>
                  <Chip className={listing.hidden ? "visibility-hidden" : "visibility-visible"}>
                    {listing.hidden ? <><EyeOff size={13} /> Hidden</> : <><Eye size={13} /> Visible</>}
                  </Chip>
                </div>
                <div className="owner-listing-meta"><VacancyChip vacancy={listing.vacancy} /><StarRating rating={listing.rating} count={listing.ratingCount} /><span className="listing-insights"><Eye size={14} /> {listing.views ?? 0} views</span><span className="listing-insights"><MessageCircle size={14} /> {listing.inquiries ?? 0} inquiries</span></div>
                {isListingStale(listing.updatedAt) && <Chip className="needs-update-chip">Needs update</Chip>}
                {listing.hidden && (
                  <div className="hidden-listing-banner">
                    Hidden by an administrator: {listing.name}. Reason: {listing.hiddenReason ?? "No reason provided."} Update the details to ask for a review.
                  </div>
                )}
                <div className="owner-listing-actions">
                  <Link className="button button-outline" href={`/dashboard/listings/${listing.id}/edit`}><Pencil size={15} /> Edit</Link>
                  <Link className="button button-outline" href={`/dashboard/listings/new?duplicate=${encodeURIComponent(listing.id)}`}><Copy size={15} /> Duplicate</Link>
                  <Button variant="outline" onClick={() => setVacancyListing(listing)}>Update vacancy</Button>
                  {isListingStale(listing.updatedAt) && <Button variant="outline" disabled={saving} onClick={() => void confirmStillAvailable(listing)}>Confirm still available</Button>}
                  <Button variant="ghost" className="danger-text" onClick={() => setRemoveTarget(listing)}><Trash2 size={15} /> Remove</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="You have no listings yet" description="Create a sample listing to make it visible to students." action={<Link className="button button-primary" href="/dashboard/listings/new">Publish a listing</Link>} />
      )}
      <p className="prototype-note">Changes are stored only in this browser for the class demo.</p>
      {vacancyListing && (
        <Modal title={`Update vacancy · ${vacancyListing.name}`} onClose={() => setVacancyListing(null)}>
          <p>Choose the current vacancy status for this listing.</p>
          <div className="vacancy-options">
            {(["Available", "Full"] as const).map((vacancy) => (
              <Button key={vacancy} disabled={saving} variant={vacancyListing.vacancy === vacancy ? "primary" : "outline"} onClick={() => updateVacancy(vacancy)}>{vacancy}</Button>
            ))}
          </div>
        </Modal>
      )}
      {removeTarget && (
        <Modal title="Remove this listing?" onClose={() => setRemoveTarget(null)}>
          <p>Students will no longer see this listing. This cannot be undone.</p>
          <div className="modal-actions"><Button variant="outline" disabled={saving} onClick={() => setRemoveTarget(null)}>Cancel</Button><Button className="button-danger" disabled={saving} onClick={confirmRemove}>{saving ? "Removing…" : "Remove listing"}</Button></div>
        </Modal>
      )}
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus } from "lucide-react";
import { Button, Card, Checkbox, EmptyState, Input, Skeleton, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { getOwnerListings, saveListing } from "@/lib/api";
import { canStoreListingPhotos } from "@/lib/storage";
import { MAX_IMAGE_FILE_BYTES, MAX_LISTING_PHOTOS, processImageFile } from "@/lib/image";
import { DECLARED_SAFETY, FACILITIES, LISTING_TYPES, ROOM_SHARING, STREETS, STREET_COORDINATES } from "@/lib/constants";
import { LocationPicker } from "@/components/dashboard/LocationPicker";
import { listingDirectionLabel } from "@/lib/geo";
import type { DeclaredSafety, Facility, Listing, ListingType, RoomSharing, Street, Vacancy } from "@/types";

type ListingDraft = {
  name: string;
  description: string;
  type: ListingType;
  street: Street;
  price: string;
  roomSharing: RoomSharing[];
  facilities: Facility[];
  safety: DeclaredSafety[];
  vacancy: Vacancy;
  contact: string;
  photos: string[];
};
type ListingField = keyof ListingDraft;
type ListingErrors = Partial<Record<ListingField, string>>;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const EMPTY_DRAFT: ListingDraft = {
  name: "",
  description: "",
  type: "Boarding house",
  street: STREETS[0],
  price: "",
  roomSharing: [],
  facilities: [],
  safety: [],
  vacancy: "Available",
  contact: "",
  photos: [],
};

export function ListingForm({
  listingId,
  duplicateListingId,
}: {
  listingId?: string;
  duplicateListingId?: string;
}) {
  const router = useRouter();
  const { role, user } = useAppState();
  const showToast = useToast();
  const [draft, setDraft] = useState<ListingDraft>(EMPTY_DRAFT);
  const [existingListing, setExistingListing] = useState<Listing | null>(null);
  const [duplicateNotFound, setDuplicateNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ListingErrors>({});
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [position, setPosition] = useState(STREET_COORDINATES[EMPTY_DRAFT.street]);

  useEffect(() => {
    let active = true;
    getOwnerListings(user.id)
      .then((listings) => {
        if (!active) return;
        const sourceListingId = listingId ?? duplicateListingId;
        const found = sourceListingId ? listings.find((listing) => listing.id === sourceListingId) ?? null : null;
        if (listingId && !found) {
          setExistingListing(null);
        } else if (duplicateListingId && !found) {
          setDuplicateNotFound(true);
        } else if (found) {
          setExistingListing(listingId ? found : null);
          setPosition({ lat: found.lat, lng: found.lng });
          setDraft({
            name: duplicateListingId ? `${found.name} (copy)` : found.name,
            description: found.description,
            type: found.type,
            street: found.street,
            price: String(found.price),
            roomSharing: found.roomSharing,
            facilities: found.facilities,
            safety: found.safety,
            vacancy: found.vacancy,
            contact: found.contact,
            photos: found.photos ?? [],
          });
        }
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to load listing form.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [duplicateListingId, listingId, showToast, user.id]);

  if (role !== "owner") {
    return <main className="content-container dashboard-page"><EmptyState title="Switch to Owner to manage listings." description="Use the demo bar to switch to an owner account." /></main>;
  }
  if (loading) return <main className="content-container dashboard-page"><Skeleton className="dashboard-form-skeleton card" /></main>;
  if (listingId && !existingListing) {
    return <main className="content-container dashboard-page"><EmptyState title="Listing not found" description="You can only edit a listing owned by this demo account." action={<Link className="button button-outline" href="/dashboard">Back to my listings</Link>} /></main>;
  }
  if (duplicateNotFound) {
    return <main className="content-container dashboard-page"><EmptyState title="Listing not found" description="You can only duplicate a listing owned by this demo account." action={<Link className="button button-outline" href="/dashboard">Back to my listings</Link>} /></main>;
  }

  const update = <K extends ListingField>(field: K, value: ListingDraft[K]) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const handlePhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (draft.photos.length + selected.length > MAX_LISTING_PHOTOS) {
      setErrors((current) => ({ ...current, photos: "Choose up to 4 photos." }));
      return;
    }
    if (selected.some((file) => !PHOTO_TYPES.includes(file.type))) {
      setErrors((current) => ({ ...current, photos: "Use JPG, PNG, or WebP photos." }));
      return;
    }
    if (selected.some((file) => file.size > MAX_IMAGE_FILE_BYTES)) {
      setErrors((current) => ({ ...current, photos: "Each photo must be 5 MB or smaller." }));
      return;
    }

    setProcessingPhotos(true);
    try {
      const processed = await Promise.all(selected.map(processImageFile));
      const next = [...draft.photos, ...processed];
      if (!canStoreListingPhotos(existingListing?.id ?? "", next)) {
        setErrors((current) => ({
          ...current,
          photos: "Photo storage is full in this demo. Remove a photo or use smaller images.",
        }));
        return;
      }
      update("photos", next);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        photos: error instanceof Error ? error.message : "We couldn't process this photo. Try another image.",
      }));
    } finally {
      setProcessingPhotos(false);
    }
  };
  const removePhoto = (index: number) => update(
    "photos",
    draft.photos.filter((_, photoIndex) => photoIndex !== index),
  );
  const movePhoto = (index: number, offset: -1 | 1) => {
    const nextIndex = index + offset;
    if (nextIndex < 0 || nextIndex >= draft.photos.length) return;
    const next = [...draft.photos];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    update("photos", next);
  };
  const toggleOption = <T extends Facility | DeclaredSafety | RoomSharing>(
    field: "facilities" | "safety" | "roomSharing",
    option: T,
  ) => {
    const values = draft[field] as T[];
    const next = values.includes(option)
      ? values.filter((value) => value !== option)
      : [...values, option];
    update(field, next as ListingDraft[typeof field]);
  };

  const validate = (): ListingErrors => {
    const next: ListingErrors = {};
    if (!draft.name.trim()) next.name = "Enter a listing name.";
    if (!draft.price.trim() || !Number.isFinite(Number(draft.price)) || Number(draft.price) <= 0) next.price = "Enter a price greater than zero.";
    if (draft.contact.replace(/\D/g, "").length < 7) next.contact = "Enter a valid contact number.";
    if (!draft.roomSharing.length) next.roomSharing = "Choose at least one room-sharing option.";
    return next;
  };

  const publish = async () => {
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const listing: Listing = {
      id: existingListing?.id ?? `listing-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
      ownerId: user.id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      type: draft.type,
      street: draft.street,
      price: Number(draft.price),
      roomSharing: draft.roomSharing,
      facilities: draft.facilities,
      safety: draft.safety,
      vacancy: draft.vacancy,
      rating: existingListing?.rating ?? 0,
      ratingCount: existingListing?.ratingCount ?? 0,
      updatedAt: new Date().toISOString(),
      lat: position.lat,
      lng: position.lng,
      contact: draft.contact.trim(),
      photos: draft.photos,
      hidden: existingListing?.hidden,
      hiddenReason: existingListing?.hiddenReason,
    };
    setSaving(true);
    try {
      const result = await saveListing(listing, user);
      showToast(result.flags.length
        ? "Published. This listing was flagged for review by simple rules."
        : existingListing ? "Listing updated." : "Listing published.");
      router.push("/dashboard");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to publish listing.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="content-container dashboard-page listing-form-page">
      <Link href="/dashboard" className="back-link"><ArrowLeft size={16} /> My listings</Link>
      <div className="dashboard-heading">
        <div><p className="eyebrow">Owner dashboard</p><h1>{existingListing ? "Edit listing" : duplicateListingId ? "Duplicate listing" : "Create a listing"}</h1></div>
      </div>
      <Card className="listing-form-card">
        {Object.keys(errors).length > 0 && (
          <div className="form-error-banner" role="alert">Please fix {Object.keys(errors).length} {Object.keys(errors).length === 1 ? "field" : "fields"} before publishing.</div>
        )}
        <div className="form-grid">
          <div className="form-field form-span">
            <Input id="listing-name" label="Listing name" value={draft.name} maxLength={100} onChange={(event) => update("name", event.target.value)} />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
          <fieldset className="form-field form-span choice-fieldset">
            <legend>Type</legend>
            <div className="option-chips">{LISTING_TYPES.map((type) => (
              <label className={`radio-chip ${draft.type === type ? "selected" : ""}`} key={type}>
                <input type="radio" name="listing-type" checked={draft.type === type} onChange={() => update("type", type)} />
                <span>{type}</span>
              </label>
            ))}</div>
          </fieldset>
          <div className="form-field">
            <Input id="listing-price" label="Price per month (₱)" type="number" min="1" value={draft.price} onChange={(event) => update("price", event.target.value)} />
            {errors.price && <span className="field-error">{errors.price}</span>}
          </div>
          <div className="form-field">
            <Input id="listing-contact" label="Contact number" type="tel" value={draft.contact} maxLength={40} onChange={(event) => update("contact", event.target.value)} />
            {errors.contact && <span className="field-error">{errors.contact}</span>}
          </div>
          <fieldset className="form-field form-span choice-fieldset">
            <legend>Room-sharing</legend>
            <div className="option-chips">{ROOM_SHARING.map((option) => (
              <Checkbox key={option} id={`sharing-${option}`} label={option} checked={draft.roomSharing.includes(option)} onChange={() => toggleOption("roomSharing", option)} className="choice-chip" />
            ))}</div>
            {errors.roomSharing && <span className="field-error">{errors.roomSharing}</span>}
          </fieldset>
          <fieldset className="form-field form-span choice-fieldset">
            <legend>Facilities</legend>
            <div className="option-chips">{FACILITIES.map((option) => (
              <Checkbox key={option} id={`facility-${option}`} label={option} checked={draft.facilities.includes(option)} onChange={() => toggleOption("facilities", option)} className="choice-chip" />
            ))}</div>
          </fieldset>
          <fieldset className="form-field form-span choice-fieldset">
            <legend>Safety (declared)</legend>
            <div className="option-chips">{DECLARED_SAFETY.map((option) => (
              <Checkbox key={option} id={`safety-${option}`} label={option} checked={draft.safety.includes(option)} onChange={() => toggleOption("safety", option)} className="choice-chip" />
            ))}</div>
          </fieldset>
          <fieldset className="form-field form-span choice-fieldset">
            <legend>Street</legend>
            <div className="option-chips">{STREETS.map((street) => (
              <label className={`radio-chip ${draft.street === street ? "selected" : ""}`} key={street}>
                <input
                  type="radio"
                  name="listing-street"
                  checked={draft.street === street}
                  onChange={() => {
                    update("street", street);
                    setPosition(STREET_COORDINATES[street]);
                  }}
                />
                <span>{street}</span>
              </label>
            ))}</div>
          </fieldset>
          <div className="form-field">
            <label className="field-label" htmlFor="listing-vacancy">Vacancy</label>
            <select id="listing-vacancy" className="text-input" value={draft.vacancy} onChange={(event) => update("vacancy", event.target.value as Vacancy)}>
              <option>Available</option><option>Full</option>
            </select>
          </div>
          <div className="form-field">
            <label className="field-label" htmlFor="listing-photo">Photos (up to 4)</label>
            <label className={`photo-picker ${processingPhotos ? "is-disabled" : ""}`}>
              <ImagePlus size={18} /> {processingPhotos ? "Processing photos…" : "Choose photos"}
              <input
                id="listing-photo"
                className="visually-hidden"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={processingPhotos || draft.photos.length >= MAX_LISTING_PHOTOS}
                onChange={(event) => {
                  void handlePhotos(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            <small className="muted-copy">JPG, PNG, or WebP; up to 5 MB each. Location data in photos is removed before they are stored.</small>
            {errors.photos && <span className="field-error" role="alert">{errors.photos}</span>}
            {draft.photos.length > 0 && (
              <div className="listing-photo-editor" aria-label="Listing photos. First photo is the cover.">
                {draft.photos.map((photo, index) => (
                  <div className="listing-photo-editor-item" key={`${index}-${photo.slice(0, 32)}`}>
                    <Image src={photo} alt={`Photo ${index + 1} for ${draft.name || "listing"}`} width={160} height={120} unoptimized />
                    <div className="listing-photo-editor-controls">
                      <strong>{index === 0 ? "Cover" : `Photo ${index + 1}`}</strong>
                      <Button type="button" variant="ghost" disabled={index === 0} aria-label={`Move photo ${index + 1} up`} onClick={() => movePhoto(index, -1)}>↑</Button>
                      <Button type="button" variant="ghost" disabled={index === draft.photos.length - 1} aria-label={`Move photo ${index + 1} down`} onClick={() => movePhoto(index, 1)}>↓</Button>
                      <Button type="button" variant="ghost" aria-label={`Remove photo ${index + 1}`} onClick={() => removePhoto(index)}>Remove</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="form-field form-span">
            <label className="field-label" htmlFor="listing-description">Description</label>
            <textarea id="listing-description" className="text-input textarea-input" rows={4} maxLength={600} value={draft.description} onChange={(event) => update("description", event.target.value)} />
          </div>
        </div>
        <div className="form-field form-span">
          <label className="field-label">Pin the approximate location</label>
          <p className="muted-copy">Drag the pin or click the map to move it. This is an approximate demo location.</p>
          <LocationPicker value={position} onChange={setPosition} />
          <div className="coordinate-note">
            {listingDirectionLabel(position)} from NCF.
          </div>
        </div>
        <div className="form-actions"><Button disabled={saving || processingPhotos} onClick={publish}>{processingPhotos ? "Processing photos…" : saving ? "Publishing…" : "Publish listing"}</Button></div>
      </Card>
    </main>
  );
}

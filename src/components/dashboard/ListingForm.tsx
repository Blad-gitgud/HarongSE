"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus } from "lucide-react";
import { Button, Card, Checkbox, EmptyState, Input, Skeleton, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { distanceInKm, getOwnerListings, saveListing } from "@/lib/api";
import { DECLARED_SAFETY, FACILITIES, LISTING_TYPES, ROOM_SHARING, STREETS, STREET_COORDINATES } from "@/lib/constants";
import { LocationPicker } from "@/components/dashboard/LocationPicker";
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
};
type ListingField = keyof ListingDraft;
type ListingErrors = Partial<Record<ListingField, string>>;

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
};

export function ListingForm({ listingId }: { listingId?: string }) {
  const router = useRouter();
  const { role, user } = useAppState();
  const showToast = useToast();
  const [draft, setDraft] = useState<ListingDraft>(EMPTY_DRAFT);
  const [existingListing, setExistingListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ListingErrors>({});
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [position, setPosition] = useState(STREET_COORDINATES[EMPTY_DRAFT.street]);

  useEffect(() => {
    let active = true;
    getOwnerListings(user.id)
      .then((listings) => {
        if (!active) return;
        const found = listingId ? listings.find((listing) => listing.id === listingId) ?? null : null;
        if (listingId && !found) {
          setExistingListing(null);
        } else if (found) {
          setExistingListing(found);
          setPosition({ lat: found.lat, lng: found.lng });
          setDraft({
            name: found.name,
            description: found.description,
            type: found.type,
            street: found.street,
            price: String(found.price),
            roomSharing: found.roomSharing,
            facilities: found.facilities,
            safety: found.safety,
            vacancy: found.vacancy,
            contact: found.contact,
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
  }, [listingId, showToast, user.id]);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  if (role !== "owner") {
    return <main className="content-container dashboard-page"><EmptyState title="Switch to Owner to manage listings." description="Use the demo bar to switch to an owner account." /></main>;
  }
  if (loading) return <main className="content-container dashboard-page"><Skeleton className="dashboard-form-skeleton card" /></main>;
  if (listingId && !existingListing) {
    return <main className="content-container dashboard-page"><EmptyState title="Listing not found" description="You can only edit a listing owned by this demo account." action={<Link className="button button-outline" href="/dashboard">Back to my listings</Link>} /></main>;
  }

  const update = <K extends ListingField>(field: K, value: ListingDraft[K]) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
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
        <div><p className="eyebrow">Owner dashboard</p><h1>{existingListing ? "Edit listing" : "Create a listing"}</h1></div>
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
            <label className="field-label" htmlFor="listing-photo">Photos are optional</label>
            <label className="photo-picker"> <ImagePlus size={18} /> Choose photo
              <input id="listing-photo" className="visually-hidden" type="file" accept="image/*" onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setPhotoPreview(URL.createObjectURL(file));
              }} />
            </label>
            <small className="muted-copy">Preview only; photos are not saved.</small>
          </div>
          <div className="form-field form-span">
            <label className="field-label" htmlFor="listing-description">Description</label>
            <textarea id="listing-description" className="text-input textarea-input" rows={4} maxLength={600} value={draft.description} onChange={(event) => update("description", event.target.value)} />
          </div>
        </div>
        {photoPreview && <Image className="listing-photo-preview" src={photoPreview} alt="Selected photo preview" width={1000} height={600} unoptimized />}
        <div className="form-field form-span">
          <label className="field-label">Pin the approximate location</label>
          <p className="muted-copy">Drag the pin or click the map to move it. This is an approximate demo location.</p>
          <LocationPicker value={position} onChange={setPosition} />
          <div className="coordinate-note">
            {Math.round(distanceInKm(position.lat, position.lng) * 1000)} m from NCF.
          </div>
        </div>
        <div className="form-actions"><Button disabled={saving} onClick={publish}>{saving ? "Publishing…" : "Publish listing"}</Button></div>
      </Card>
    </main>
  );
}

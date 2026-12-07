"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Button, Card, Checkbox, EmptyState, Input, Modal, Skeleton, useToast } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import {
  getListings,
  getOwnedRoommateListing,
  getRoommateListing,
  removeRoommateListing,
  saveRoommateListing,
} from "@/lib/api";
import type { Listing, RoommateListing, Street } from "@/types";

const STREETS: Street[] = ["Peñafrancia Ave", "Liboton Ave", "Jacob St."];

type RoommateDraft = Omit<RoommateListing, "id" | "userId" | "createdAt">;
type FormErrors = Partial<Record<keyof RoommateDraft, string>>;

const EMPTY_DRAFT: RoommateDraft = {
  headline: "",
  about: "",
  year: "",
  course: "",
  preferredStreets: [],
  budgetMin: 2500,
  budgetMax: 5000,
  linkedListingId: "",
  contactMethod: "Email",
  contactDetail: "",
};

export function RoommateListingForm({ listingId }: { listingId?: string }) {
  const router = useRouter();
  const { role, user } = useAppState();
  const showToast = useToast();
  const [draft, setDraft] = useState<RoommateDraft>(EMPTY_DRAFT);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [notOwned, setNotOwned] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getOwnedRoommateListing(user.id), getListings()])
      .then(async ([ownListing, availableListings]) => {
        const requested = listingId ? await getRoommateListing(listingId) : null;
        if (!active) return;
        setListings(availableListings);
        if (listingId && (!ownListing || ownListing.id !== listingId || !requested)) {
          setNotOwned(true);
        } else if (!listingId && ownListing) {
          router.replace(`/roommates/${ownListing.id}/edit`);
        } else if (ownListing && listingId) {
          setDraft({
            headline: ownListing.headline,
            about: ownListing.about,
            year: ownListing.year,
            course: ownListing.course,
            preferredStreets: ownListing.preferredStreets,
            budgetMin: ownListing.budgetMin,
            budgetMax: ownListing.budgetMax,
            linkedListingId: ownListing.linkedListingId ?? "",
            contactMethod: ownListing.contactMethod,
            contactDetail: ownListing.contactDetail,
          });
        }
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to load roommate listing form.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [listingId, router, showToast, user.id]);

  if (role !== "student") {
    return <main className="content-container roommate-page"><EmptyState title="Only students can post roommate listings." description="Switch to Student in the demo bar." /></main>;
  }
  if (loading) return <main className="content-container roommate-page"><Skeleton className="roommate-form-skeleton card" /></main>;
  if (notOwned) {
    return <main className="content-container roommate-page"><EmptyState title="Roommate listing not found" description="You can only edit your own listing." action={<Link className="button button-outline" href="/roommates">Back to roommates</Link>} /></main>;
  }

  const update = <K extends keyof RoommateDraft>(key: K, value: RoommateDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };
  const toggleStreet = (street: Street) => {
    update(
      "preferredStreets",
      draft.preferredStreets.includes(street)
        ? draft.preferredStreets.filter((item) => item !== street)
        : [...draft.preferredStreets, street],
    );
  };
  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!draft.headline.trim()) next.headline = "Add a short headline.";
    if (!draft.about.trim()) next.about = "Tell students a little about yourself.";
    if (!draft.year.trim()) next.year = "Enter your year level.";
    if (!draft.course.trim()) next.course = "Enter your course.";
    if (!draft.preferredStreets.length) next.preferredStreets = "Choose at least one preferred street.";
    if (!Number.isFinite(draft.budgetMin) || draft.budgetMin < 0) next.budgetMin = "Enter a valid minimum budget.";
    if (!Number.isFinite(draft.budgetMax) || draft.budgetMax < draft.budgetMin) next.budgetMax = "Maximum budget must be at least the minimum.";
    if (!draft.contactDetail.trim()) next.contactDetail = "Add a contact detail.";
    return next;
  };
  const save = async () => {
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const now = new Date().toISOString();
    const nextListing: RoommateListing = {
      ...draft,
      linkedListingId: draft.linkedListingId || undefined,
      id: listingId ?? `roommate-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
      userId: user.id,
      createdAt: listingId ? (await getRoommateListing(listingId))?.createdAt ?? now : now,
    };
    setSaving(true);
    try {
      await saveRoommateListing(nextListing);
      showToast("Roommate listing saved.");
      router.push(`/roommates/${nextListing.id}`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to save roommate listing.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="content-container roommate-page roommate-form-page">
      <Link href="/roommates" className="back-link"><ArrowLeft size={16} /> Roommates</Link>
      <div className="roommate-heading">
        <div><p className="eyebrow">{listingId ? "Your listing" : "Find a roommate"}</p><h1>{listingId ? "Edit your roommate listing" : "Post a roommate listing"}</h1></div>
      </div>
      <Card className="roommate-form-card">
        <div className="form-grid">
          <div className="form-field form-span">
            <Input id="roommate-headline" label="Headline" value={draft.headline} maxLength={90} onChange={(event) => update("headline", event.target.value)} />
            {errors.headline && <span className="field-error">{errors.headline}</span>}
          </div>
          <div className="form-field form-span">
            <label className="field-label" htmlFor="roommate-about">About</label>
            <textarea id="roommate-about" className="text-input textarea-input" value={draft.about} rows={4} maxLength={500} onChange={(event) => update("about", event.target.value)} />
            {errors.about && <span className="field-error">{errors.about}</span>}
          </div>
          <div className="form-field">
            <Input id="roommate-year" label="Year" value={draft.year} maxLength={40} onChange={(event) => update("year", event.target.value)} />
            {errors.year && <span className="field-error">{errors.year}</span>}
          </div>
          <div className="form-field">
            <Input id="roommate-course" label="Course" value={draft.course} maxLength={80} onChange={(event) => update("course", event.target.value)} />
            {errors.course && <span className="field-error">{errors.course}</span>}
          </div>
          <fieldset className="form-field form-span choice-fieldset">
            <legend>Preferred street</legend>
            <div className="option-chips">
              {STREETS.map((street) => (
                <Checkbox key={street} id={`preferred-${street}`} label={street} checked={draft.preferredStreets.includes(street)} onChange={() => toggleStreet(street)} className="choice-chip" />
              ))}
            </div>
            {errors.preferredStreets && <span className="field-error">{errors.preferredStreets}</span>}
          </fieldset>
          <div className="form-field">
            <Input id="roommate-budget-min" label="Minimum monthly budget (₱)" type="number" min="0" value={draft.budgetMin} onChange={(event) => update("budgetMin", Number(event.target.value))} />
            {errors.budgetMin && <span className="field-error">{errors.budgetMin}</span>}
          </div>
          <div className="form-field">
            <Input id="roommate-budget-max" label="Maximum monthly budget (₱)" type="number" min="0" value={draft.budgetMax} onChange={(event) => update("budgetMax", Number(event.target.value))} />
            {errors.budgetMax && <span className="field-error">{errors.budgetMax}</span>}
          </div>
          <div className="form-field form-span">
            <label className="field-label" htmlFor="roommate-linked-listing">Optional linked listing</label>
            <select id="roommate-linked-listing" className="text-input" value={draft.linkedListingId} onChange={(event) => update("linkedListingId", event.target.value)}>
              <option value="">No listing selected</option>
              {listings.map((listing) => <option key={listing.id} value={listing.id}>{listing.name}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label className="field-label" htmlFor="roommate-contact-method">Contact method</label>
            <select id="roommate-contact-method" className="text-input" value={draft.contactMethod} onChange={(event) => update("contactMethod", event.target.value)}>
              <option>Email</option><option>Phone</option>
            </select>
          </div>
          <div className="form-field">
            <Input id="roommate-contact-detail" label="Contact detail (shown to students)" value={draft.contactDetail} maxLength={120} onChange={(event) => update("contactDetail", event.target.value)} />
            {errors.contactDetail && <span className="field-error">{errors.contactDetail}</span>}
          </div>
        </div>
        <p className="prototype-note">This local demo shows your chosen contact detail to students browsing sample profiles.</p>
        <div className="form-actions">
          {listingId && <Button variant="outline" className="danger-outline" onClick={() => setConfirmDelete(true)}><Trash2 size={16} /> Delete listing</Button>}
          <Button disabled={saving} onClick={save}>{saving ? "Saving…" : listingId ? "Save changes" : "Post listing"}</Button>
        </div>
      </Card>
      {confirmDelete && listingId && (
        <Modal title="Delete roommate listing?" onClose={() => setConfirmDelete(false)}>
          <p>Are you sure you want to delete your roommate listing? Your preference profile is kept.</p>
          <div className="modal-actions">
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button className="button-danger" onClick={async () => {
              try {
                await removeRoommateListing(listingId, user.id);
                showToast("Roommate listing deleted.");
                router.push("/roommates");
              } catch (error) {
                showToast(error instanceof Error ? error.message : "Unable to delete roommate listing.");
              } finally {
                setConfirmDelete(false);
              }
            }}>Delete listing</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}

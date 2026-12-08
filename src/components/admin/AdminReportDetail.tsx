"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, ShieldAlert } from "lucide-react";
import { AdminGate } from "@/components/admin/AdminGate";
import { Avatar } from "@/components/roommates/RoommateDirectory";
import { useAppState } from "@/components/ui/AppState";
import { Button, Card, EmptyState, Modal, PhotoPlaceholder, Skeleton, useToast } from "@/components/ui";
import {
  beginReportReview,
  getMessageById,
  getModerationState,
  getThread,
  getThreadMessages,
  makeModerationDecision,
} from "@/lib/api";
import type { Listing, Message, ModerationDecision, Report, Review, RoommateListing, User } from "@/types";

const DECISIONS: { value: ModerationDecision; label: string }[] = [
  { value: "dismiss", label: "Dismiss" },
  { value: "hide_listing", label: "Hide listing" },
  { value: "remove_photo", label: "Remove reported photo" },
  { value: "remove_review", label: "Remove review" },
  { value: "suspend_account", label: "Suspend account" },
];

export function AdminReportDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAppState();
  const showToast = useToast();
  const [report, setReport] = useState<Report | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [roommate, setRoommate] = useState<RoommateListing | null>(null);
  const [owner, setOwner] = useState<User | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [threadContext, setThreadContext] = useState<Message[]>([]);
  const [otherListings, setOtherListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState<ModerationDecision>("dismiss");
  const [photoIndex, setPhotoIndex] = useState(0);
  const [note, setNote] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      const state = getModerationState();
      const foundReport = state.reports.find((item) => item.id === id) ?? null;
      if (!foundReport) return null;
      return Promise.all([
        beginReportReview(id, user.id),
        Promise.resolve(state.listings.find((item) => item.id === foundReport.listingId) ?? null),
        Promise.resolve(foundReport.targetType === "roommate"
          ? state.roommateListings?.find((item) => item.id === foundReport.targetId) ?? null
          : null),
        foundReport.messageId ? getMessageById(foundReport.messageId) : Promise.resolve(null),
        Promise.resolve(foundReport.kind === "review"
          ? state.reviews?.find((item) => item.id === (foundReport.reviewId ?? foundReport.targetId)) ?? null
          : null),
      ]).then(async ([, linkedListing, linkedRoommate, foundMessage, foundReview]) => {
          const ownerId = foundReport.targetType === "user"
            ? foundReport.targetId
            : linkedListing?.ownerId ?? linkedRoommate?.userId;
          const linkedOwner = state.users.find((candidate) => candidate.id === ownerId) ?? null;
          const context = foundMessage
            ? await getThread(foundMessage.threadId).then((thread) => thread ? getThreadMessages(thread.id) : [])
            : [];
          return {
            report: foundReport,
            linkedListing,
            linkedRoommate,
            foundMessage,
            foundReview,
            context,
            linkedOwner,
            ownerId,
            otherListings: state.listings.filter((item) => item.ownerId === ownerId && item.id !== linkedListing?.id),
          };
        });
    }).then((data) => {
      if (!active) return;
      if (!data) {
        setLoading(false);
        return;
      }
      setReport(data.report.status === "open" ? { ...data.report, status: "under_review" } : data.report);
      setListing(data.linkedListing);
      setRoommate(data.linkedRoommate);
      setMessage(data.foundMessage);
      setReview(data.foundReview);
      setThreadContext(data.context);
      setOwner(data.linkedOwner);
      setOtherListings(data.otherListings);
      setLoading(false);
    }).catch((error: unknown) => {
      if (active) {
        showToast(error instanceof Error ? error.message : "Unable to load report details.");
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [id, showToast, user.id]);

  if (loading) return <main className="content-container admin-page"><Skeleton className="admin-detail-skeleton card" /></main>;
  if (!report) return <main className="content-container admin-page"><EmptyState title="Report not found" action={<Link className="button button-outline" href="/admin/queue">Back to queue</Link>} /></main>;

  const hasListing = Boolean(listing);
  const canSuspend = Boolean(owner);
  const availableDecisions = DECISIONS.filter((item) =>
    (report.targetType !== "user" || item.value === "dismiss" || item.value === "suspend_account") &&
    (report.kind !== "review" || item.value === "dismiss" || item.value === "remove_review") &&
    (item.value !== "hide_listing" || hasListing) &&
    (item.value !== "remove_photo" || Boolean(listing?.photos?.length)) &&
    (item.value !== "remove_review" || Boolean(review && !review.hidden)));

  return (
    <AdminGate>
      <main className="content-container admin-page">
        <Link href="/admin/queue" className="back-link"><ArrowLeft size={16} /> Review queue</Link>
        <div className="admin-page-heading"><div><p className="eyebrow">Report review</p><h1>{report.kind === "message" ? "Reported message" : report.kind === "review" ? `Reported review · ${listing?.name ?? "Listing"}` : report.targetType === "user" ? `Reported user · ${owner?.name ?? "Demo account"}` : listing?.name ?? roommate?.headline ?? "Reported item"}</h1></div><span className={`status-chip status-${report.status}`}>{formatStatus(report.status)}</span></div>
        <div className="moderation-layout">
          <div className="moderation-preview-column">
            <Card className="moderation-preview-card">
              {listing && <>
                {listing.photos?.[photoIndex]
                  ? <Image className="moderation-listing-photo moderation-photo-image" src={listing.photos[photoIndex]} alt={`${listing.name}, photo ${photoIndex + 1}`} width={640} height={360} unoptimized />
                  : <PhotoPlaceholder className="moderation-listing-photo" />}
                <h2>{listing.name}</h2><p>{listing.description}</p>
                <dl className="moderation-facts"><div><dt>Street</dt><dd>{listing.street}</dd></div><div><dt>Price</dt><dd>₱{listing.price.toLocaleString()} / month</dd></div><div><dt>Vacancy</dt><dd>{listing.vacancy}</dd></div></dl>
                <Link className="review-link" href={`/listings/${listing.id}`}><ExternalLink size={14} /> Open listing</Link>
              </>}
              {roommate && <><h2>{roommate.headline}</h2><p>{roommate.about}</p><p>{roommate.year} · {roommate.course}</p></>}
              {report.kind === "review" && review && (
                <section className="reported-review-context">
                  <h2>Reported review by {review.author}</h2>
                  <blockquote>“{review.comment || "No written comment."}”</blockquote>
                  <p>{review.rating} / 5 stars</p>
                </section>
              )}
              {message && (
                <section className="reported-thread-context">
                  <h2>Message and thread context</h2>
                  {threadContext.slice(-4).map((item) => (
                    <blockquote className={item.id === message.id ? "reported-message-highlight" : ""} key={item.id}>
                      <strong>{getAccountName(item.senderId)}</strong><p>{item.body}</p>
                      <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
                    </blockquote>
                  ))}
                </section>
              )}
              {owner && (
                <div className="account-summary">
                  <Avatar name={owner.name} />
                  <div><h3>{owner.name} · {owner.role}</h3><p>{owner.email}</p><small>Account created {owner.createdAt ? new Date(owner.createdAt).toLocaleDateString() : "date not recorded"} {owner.suspended ? "· Suspended" : ""}</small></div>
                </div>
              )}
              {otherListings.length > 0 && <section className="other-listings"><h3>Other listings by this account</h3><ul>{otherListings.map((item) => <li key={item.id}><Link href={`/listings/${item.id}`}>{item.name}</Link> · {item.hidden ? "Hidden" : "Visible"}</li>)}</ul></section>}
            </Card>
          </div>
          <Card className="moderation-decision-card">
            <h2>Why this is in the queue</h2>
            <p className="moderation-reason">{report.reason.join("; ")}</p>
            {report.details && <p><strong>Reporter details:</strong> {report.details}</p>}
            {report.reporterId && <p className="reporter-privacy">Reporter: <strong>{getAccountName(report.reporterId)}</strong> (visible to administrators only)</p>}
            <fieldset className="decision-options">
              <legend>Decision</legend>
              {availableDecisions.map((item) => (
                <label key={item.value} className="decision-option">
                  <input type="radio" name="moderation-decision" value={item.value} checked={decision === item.value} disabled={item.value === "suspend_account" && !canSuspend} onChange={() => setDecision(item.value)} />
                  <span>{item.label}</span>
                </label>
              ))}
            </fieldset>
            {decision === "remove_photo" && listing?.photos?.length ? (
              <div className="form-field">
                <label className="field-label" htmlFor="reported-photo">Photo to remove</label>
                <select id="reported-photo" className="text-input" value={photoIndex} onChange={(event) => setPhotoIndex(Number(event.target.value))}>
                  {listing.photos.map((_, index) => <option value={index} key={index}>Photo {index + 1}{index === 0 ? " (cover)" : ""}</option>)}
                </select>
              </div>
            ) : null}
            <label className="field-label" htmlFor="moderation-note">Required note</label>
            <textarea id="moderation-note" className="text-input textarea-input" rows={4} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
            <div className="moderation-reminder"><ShieldAlert size={18} /><p>Flags are indications, not findings of fraud. A hidden listing can be restored.</p></div>
            <Button disabled={!note.trim() || (decision === "suspend_account" && !canSuspend) || (decision === "remove_photo" && !listing?.photos?.length)} onClick={() => setConfirmOpen(true)}>Apply decision</Button>
          </Card>
        </div>
        {confirmOpen && (
          <Modal title="Confirm moderation decision" onClose={() => setConfirmOpen(false)}>
            <p>Apply “{availableDecisions.find((item) => item.value === decision)?.label}” to this item?</p>
            <p className="confirmation-note">{note}</p>
            <div className="modal-actions"><Button variant="outline" disabled={saving} onClick={() => setConfirmOpen(false)}>Cancel</Button><Button disabled={saving} onClick={async () => {
              setSaving(true);
              try {
                await makeModerationDecision(report.id, decision, note, user.id, photoIndex);
                showToast("Decision applied and added to the moderation log.");
                router.push("/admin/queue");
              } catch (error) {
                showToast(error instanceof Error ? error.message : "Unable to apply this decision.");
              } finally {
                setSaving(false);
                setConfirmOpen(false);
              }
            }}>{saving ? "Applying…" : "Confirm decision"}</Button></div>
          </Modal>
        )}
      </main>
    </AdminGate>
  );
}

function getAccountName(userId: string): string {
  return getModerationState().users.find((candidate) => candidate.id === userId)?.name ?? "Demo account";
}

function formatStatus(status: Report["status"]): string {
  if (status === "under_review") return "Under review";
  return status[0].toUpperCase() + status.slice(1);
}

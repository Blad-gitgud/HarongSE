"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Flag, Pencil, Share2 } from "lucide-react";
import { Avatar } from "@/components/roommates/RoommateDirectory";
import { ReportModal } from "@/components/listings/ReportModal";
import { useAppState } from "@/components/ui/AppState";
import { Button, Card, EmptyState, Skeleton, useToast } from "@/components/ui";
import { getListing, getMatchCandidates, getPreferenceProfile, getRoommateListing } from "@/lib/api";
import { copyCurrentPageLink } from "@/lib/share";
import { closeness, HABIT_OPTIONS, label } from "@/lib/matching";
import { WhyMatchPanel } from "@/components/roommates/WhyMatchPanel";
import type { Listing, MatchCandidate, PreferenceProfile, RoommateListing } from "@/types";

export function RoommateDetail() {
  const { id } = useParams<{ id: string }>();
  const { role, user } = useAppState();
  const showToast = useToast();
  const [candidate, setCandidate] = useState<MatchCandidate | null>(null);
  const [ownProfile, setOwnProfile] = useState<PreferenceProfile | null>(null);
  const [roommate, setRoommate] = useState<RoommateListing | null>(null);
  const [linkedListing, setLinkedListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportModal, setReportModal] = useState(false);
  const [reportUserModal, setReportUserModal] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getRoommateListing(id), getMatchCandidates(), getPreferenceProfile(user.id)])
      .then(async ([listing, candidates, profile]) => {
        if (!active) return;
        const matched = listing ? candidates.find((item) => item.listing.id === listing.id) ?? null : null;
        const linked = listing?.linkedListingId ? await getListing(listing.linkedListingId) : null;
        if (active) {
          setRoommate(listing);
          setCandidate(matched);
          setOwnProfile(profile);
          setLinkedListing(linked);
          setLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          showToast(error instanceof Error ? error.message : "Unable to load this roommate listing.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [id, showToast, user.id]);

  if (role !== "student") {
    return (
      <main className="content-container roommate-page">
        <h1 className="visually-hidden">Roommate profile</h1>
        <EmptyState title="Roommate listings are visible to students only." description="Switch to Student in the demo bar." />
      </main>
    );
  }
  if (loading) return <main className="content-container roommate-page"><Skeleton className="roommate-detail-skeleton card" /></main>;
  if (!roommate || !candidate || !ownProfile) {
    return <main className="content-container roommate-page"><EmptyState title="Roommate listing not found" action={<Link className="button button-outline" href="/roommates">Back to roommates</Link>} /></main>;
  }

  return (
    <main className="content-container roommate-page roommate-detail-page">
      <Link href="/roommates" className="back-link"><ArrowLeft size={16} /> Roommates</Link>
      <Card className="roommate-detail-card">
        <header className="roommate-detail-header">
          <Avatar name={candidate.user.name} className="roommate-avatar-large" />
          <div className="roommate-detail-title">
            <p className="eyebrow">{roommate.year} · {roommate.course}</p>
            <h1>{candidate.user.name}</h1>
            <p>{roommate.headline}</p>
          </div>
          {user.id === roommate.userId && (
            <Link href={`/roommates/${roommate.id}/edit`} className="button button-outline"><Pencil size={16} /> Edit listing</Link>
          )}
          <Button variant="outline" onClick={async () => {
            try {
              await copyCurrentPageLink();
              showToast("Roommate listing link copied.");
            } catch (error) {
              showToast(error instanceof Error ? error.message : "Unable to copy the roommate listing link.");
            }
          }}>
            <Share2 size={16} /> Copy link
          </Button>
          {user.id !== roommate.userId && (
            <Button variant="outline" disabled={role !== "student"} onClick={() => setReportUserModal(true)}>
              <Flag size={16} /> Report user
            </Button>
          )}
        </header>
        <div className="roommate-detail-grid">
          <section>
            <h2>About</h2>
            <p className="roommate-about">{roommate.about}</p>
            <h2>Living habits</h2>
            <dl className="habit-details">
              {HABIT_OPTIONS.map(({ key, title, low, high }) => (
                <div key={key}>
                  <dt>{title}</dt>
                  <dd><span>{roommateScore(candidate.profile[key], low, high)}</span><small>{low} <b>to</b> {high}</small></dd>
                </div>
              ))}
            </dl>
            <WhyMatchPanel
              myProfile={ownProfile}
              theirProfile={candidate.profile}
              theirName={candidate.user.name}
              matchLabel={label(closeness(ownProfile, candidate.profile))}
            />
          </section>
          <aside className="roommate-contact-card">
            <h2>Looking for</h2>
            <p>₱{roommate.budgetMin.toLocaleString()}–₱{roommate.budgetMax.toLocaleString()} / month</p>
            <p>{roommate.preferredStreets.join(", ")}</p>
            {linkedListing ? (
              <Link className="linked-listing-link" href={`/listings/${linkedListing.id}`}>
                Wants to see: {linkedListing.name}
              </Link>
            ) : (
              <p className="muted-copy">No linked listing</p>
            )}
            <div className="contact-detail">
              <span>Contact ({roommate.contactMethod})</span>
              <strong>{roommate.contactDetail}</strong>
            </div>
          </aside>
        </div>
        <div className="match-notice">This is a potential match only. Review it and decide for yourself. Meet in a safe place.</div>
        <Button
          variant="outline"
          onClick={() => setReportModal(true)}
        >
          <Flag size={16} /> Report this listing
        </Button>
      </Card>
      <p className="prototype-note">This profile and its contact details are fictional sample data for a local demo.</p>
      {reportModal && <ReportModal targetType="roommate" targetId={roommate.id} onClose={() => setReportModal(false)} />}
      {reportUserModal && <ReportModal targetType="user" targetId={candidate.user.id} targetName={candidate.user.name} onClose={() => setReportUserModal(false)} />}
    </main>
  );
}

function roommateScore(value: number, low: string, high: string): string {
  if (value === 1) return low;
  if (value === 5) return high;
  return `${value} of 5`;
}

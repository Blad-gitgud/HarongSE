"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, SlidersHorizontal, UserPlus } from "lucide-react";
import { Card, Chip, EmptyState, Skeleton } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";
import { getMatchCandidates, getOwnedRoommateListing } from "@/lib/api";
import { HABIT_KEYS, habitDescriptor, type HabitKey } from "@/lib/matching";
import type { MatchCandidate, RoommateListing } from "@/types";

export function RoommateDirectory() {
  const { role, user } = useAppState();
  const [candidates, setCandidates] = useState<MatchCandidate[]>([]);
  const [ownListing, setOwnListing] = useState<RoommateListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getMatchCandidates(), getOwnedRoommateListing(user.id)])
      .then(([matches, mine]) => {
        if (active) {
          setCandidates(matches);
          setOwnListing(mine);
          setLoading(false);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Unable to load roommate listings.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [user.id]);

  if (role !== "student") {
    return (
      <main className="content-container roommate-page">
        <h1 className="visually-hidden">Roommate listings</h1>
        <EmptyState
          title="Roommate listings are visible to students only."
          description="Switch to Student in the demo bar to browse sample roommate profiles."
        />
      </main>
    );
  }

  if (error) {
    return <main className="content-container roommate-page"><h1 className="visually-hidden">Roommate listings</h1><EmptyState title="Roommate listings unavailable" description={error} /></main>;
  }

  return (
    <main className="content-container roommate-page">
      <div className="roommate-heading">
        <div>
          <p className="eyebrow">Find a roommate</p>
          <h1>People looking for a place</h1>
          <p className="page-intro">Connect with students whose living habits feel like a good fit.</p>
        </div>
        <div className="roommate-controls">
          <Link className="button button-outline" href="/roommates/matches"><ArrowRight size={16} /> My matches</Link>
          <Link className="button button-outline" href="/roommates/preferences"><SlidersHorizontal size={16} /> My preferences</Link>
          <Link className="button button-primary" href={ownListing ? `/roommates/${ownListing.id}/edit` : "/roommates/new"}>
            <UserPlus size={16} /> {ownListing ? "Edit my listing" : "+ Post a roommate listing"}
          </Link>
        </div>
      </div>
      {loading ? (
        <div className="roommate-grid">
          {Array.from({ length: 4 }, (_, index) => <Skeleton className="roommate-skeleton card" key={index} />)}
        </div>
      ) : candidates.length ? (
        <div className="roommate-grid">
          {candidates.map((candidate) => {
            const listing = candidate.listing;
            const habits = HABIT_KEYS.slice(0, 3).map((key: HabitKey) =>
              habitDescriptor(key, candidate.profile[key], candidate.profile[key]),
            );
            return (
              <Card className="roommate-card" key={listing.id}>
                <div className="roommate-card-top">
                  <Avatar name={candidate.user.name} />
                  <div>
                    <h2>{candidate.user.name}</h2>
                    <p>{listing.year} · {listing.course}</p>
                  </div>
                </div>
                <p className="roommate-headline">{listing.headline}</p>
                <div className="habit-chips">
                  {habits.map((habit) => <Chip key={habit}>{habit}</Chip>)}
                </div>
                <div className="roommate-card-bottom">
                  <span>Budget</span>
                  <strong>₱{listing.budgetMin.toLocaleString()}–₱{listing.budgetMax.toLocaleString()} / month</strong>
                </div>
                <Link className="roommate-card-link" href={`/roommates/${listing.id}`}>
                  View profile <ArrowRight size={15} />
                </Link>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No roommate listings yet" description="Check back soon for sample profiles." />
      )}
      <p className="prototype-note">Sample student profiles and contact details are fictional demo data.</p>
    </main>
  );
}

export function Avatar({ name, className = "" }: { name: string; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <span className={`roommate-avatar ${className}`} aria-label={`${name} initials`}>{initials}</span>;
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Avatar } from "@/components/roommates/RoommateDirectory";
import { useAppState } from "@/components/ui/AppState";
import { Card, Chip, EmptyState, Skeleton } from "@/components/ui";
import { getMatchCandidates } from "@/lib/api";
import { HABIT_KEYS, habitDescriptor, rankMatches } from "@/lib/matching";
import { WhyMatchPanel } from "@/components/roommates/WhyMatchPanel";
import type { PreferenceProfile, RankedMatch } from "@/types";

export function MatchResults() {
  const { role, user } = useAppState();
  const [matches, setMatches] = useState<RankedMatch[]>([]);
  const [ownProfile, setOwnProfile] = useState<PreferenceProfile | null>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMatchCandidates()
      .then((candidates) => {
        if (!active) return;
        const me = candidates.find((candidate) => candidate.profile.userId === user.id);
        if (me) {
          setHasProfile(true);
          setOwnProfile(me.profile);
          setMatches(rankMatches(me, candidates));
        }
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Unable to calculate matches.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [user.id]);

  if (role !== "student") {
    return (
      <main className="content-container roommate-page">
        <EmptyState
          title="Roommate matches are visible to students only."
          description="Switch to Student in the demo bar to see potential sample matches."
        />
      </main>
    );
  }

  if (error) return <main className="content-container roommate-page"><EmptyState title="Matches unavailable" description={error} /></main>;
  if (loading) {
    return <main className="content-container roommate-page"><Skeleton className="roommate-skeleton card" /></main>;
  }
  if (!hasProfile) {
    return (
      <main className="content-container roommate-page">
        <EmptyState
          title="Set up your roommate listing to see matches"
          description="Potential matches are based on your living habits and budget."
          action={<Link className="button button-primary" href="/roommates/new">Post a roommate listing</Link>}
        />
      </main>
    );
  }
  if (!ownProfile) {
    return <main className="content-container roommate-page"><EmptyState title="Your match preferences are unavailable" description="Review your roommate preferences and try again." /></main>;
  }
  const myProfile = ownProfile;

  return (
    <main className="content-container roommate-page">
      <Link href="/roommates" className="back-link"><ArrowLeft size={16} /> Roommates</Link>
      <div className="roommate-heading">
        <div><p className="eyebrow">Your matches</p><h1>Roommates who may fit</h1></div>
        <Link className="button button-outline" href="/roommates/preferences">Edit preferences</Link>
      </div>
      <div className="match-notice">Potential matches only. Review each one and decide for yourself.</div>
      {matches.length ? (
        <div className="roommate-grid match-grid">
          {matches.map((match) => <MatchCard key={match.candidate.listing.id} match={match} myProfile={myProfile} />)}
        </div>
      ) : (
        <EmptyState title="No potential matches yet" description="Try adjusting your living-habit preferences." />
      )}
    </main>
  );
}

function MatchCard({ match, myProfile }: { match: RankedMatch; myProfile: PreferenceProfile }) {
  const { candidate, label, sharedHabits } = match;
  const ownProfile = candidate.profile;
  const labels = HABIT_KEYS
    .filter((key) => sharedHabits.includes(key))
    .map((key) => habitDescriptor(key, ownProfile[key], ownProfile[key]));
  return (
    <Card className="roommate-card match-card">
      <div className="roommate-card-top">
        <Avatar name={candidate.user.name} />
        <div><h2>{candidate.user.name}</h2><p>{candidate.listing.year} · {candidate.listing.course}</p></div>
      </div>
      <div className="match-label-row">
        <Chip className={`match-chip match-${label.toLowerCase()}`}>{label}</Chip>
        <span>Budget ₱{candidate.listing.budgetMin.toLocaleString()}–₱{candidate.listing.budgetMax.toLocaleString()}</span>
      </div>
      <h3>{candidate.listing.headline}</h3>
      <p className="shares-line"><strong>Shares:</strong> {labels.length ? labels.join(", ") : "No close habit overlap"}</p>
      <WhyMatchPanel
        myProfile={myProfile}
        theirProfile={candidate.profile}
        theirName={candidate.user.name}
        matchLabel={label}
      />
      <Link className="roommate-card-link" href={`/roommates/${candidate.listing.id}`}>
        View roommate listing <ArrowRight size={15} />
      </Link>
    </Card>
  );
}


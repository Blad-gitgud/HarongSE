"use client";

import { Chip } from "@/components/ui";
import { explainMatch, HABIT_OPTIONS } from "@/lib/matching";
import type { MatchLabel, PreferenceProfile } from "@/types";

export function WhyMatchPanel({
  myProfile,
  theirProfile,
  theirName,
  matchLabel,
}: {
  myProfile: PreferenceProfile;
  theirProfile: PreferenceProfile;
  theirName: string;
  matchLabel: MatchLabel;
}) {
  return (
    <details className="why-match">
      <summary>
        <span>Why this match</span>
        <Chip className={`match-chip match-${matchLabel.toLowerCase()}`}>{matchLabel}</Chip>
      </summary>
      <div className="why-match-list">
        <div className="why-match-heading"><span>You</span><span>{theirName}</span><span>Match</span></div>
        {explainMatch(myProfile, theirProfile).map(({ key, title, mine, theirs, status }) => {
          const option = HABIT_OPTIONS.find((habit) => habit.key === key);
          if (!option) return null;
          const describeScore = (score: number) => score === 1
            ? option.low
            : score === 5 ? option.high : `${score} of 5`;
          return (
            <div className="why-match-row" key={key}>
              <strong>{title}</strong>
              <div className="why-match-values">
                <span><small>You</small>{describeScore(mine)}</span>
                <span><small>{theirName}</small>{describeScore(theirs)}</span>
                <Chip className={`habit-match-status status-${status.toLowerCase()}`}>{status}</Chip>
              </div>
            </div>
          );
        })}
      </div>
    </details>
  );
}

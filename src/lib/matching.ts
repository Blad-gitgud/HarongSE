import type {
  HabitScore,
  MatchCandidate,
  MatchLabel,
  PreferenceProfile,
  RankedMatch,
} from "@/types";

export const HABIT_KEYS = [
  "cleanliness",
  "noise",
  "privacy",
  "lifestyle",
  "belongings",
] as const;

export type HabitKey = (typeof HABIT_KEYS)[number];
export type HabitMatchStatus = "Same" | "Close" | "Different";

export interface MatchExplanation {
  key: HabitKey;
  title: string;
  mine: HabitScore;
  theirs: HabitScore;
  status: HabitMatchStatus;
}

export const HABIT_OPTIONS: {
  key: HabitKey;
  title: string;
  low: string;
  high: string;
}[] = [
  { key: "cleanliness", title: "Cleanliness", low: "Relaxed", high: "Very tidy" },
  { key: "noise", title: "Noise", low: "Quiet", high: "Lively" },
  { key: "privacy", title: "Privacy", low: "Open", high: "Need space" },
  { key: "lifestyle", title: "Lifestyle", low: "Early sleeper", high: "Night owl" },
  { key: "belongings", title: "Belongings", low: "Share freely", high: "Ask first" },
];

export function closeness(a: PreferenceProfile, b: PreferenceProfile): number {
  const difference = HABIT_KEYS.reduce(
    (total, key) => total + Math.abs(a[key] - b[key]),
    0,
  );
  return 1 - difference / (4 * HABIT_KEYS.length);
}

export function label(score: number): MatchLabel {
  if (score >= 0.85) return "Closest";
  if (score >= 0.7) return "Good";
  return "Fair";
}

export function explainMatch(
  a: PreferenceProfile,
  b: PreferenceProfile,
): MatchExplanation[] {
  return HABIT_OPTIONS.map(({ key, title }) => {
    const difference = Math.abs(a[key] - b[key]);
    return {
      key,
      title,
      mine: a[key],
      theirs: b[key],
      status: difference === 0 ? "Same" : difference === 1 ? "Close" : "Different",
    };
  });
}

function budgetDifference(a: MatchCandidate, b: MatchCandidate): number {
  if (a.listing.budgetMax < b.listing.budgetMin) {
    return b.listing.budgetMin - a.listing.budgetMax;
  }
  if (b.listing.budgetMax < a.listing.budgetMin) {
    return a.listing.budgetMin - b.listing.budgetMax;
  }
  return 0;
}

function sharedHabits(
  a: PreferenceProfile,
  b: PreferenceProfile,
): HabitKey[] {
  return HABIT_KEYS.filter((key) => Math.abs(a[key] - b[key]) <= 1);
}

export function rankMatches(
  me: MatchCandidate,
  candidates: MatchCandidate[],
): RankedMatch[] {
  return candidates
    .filter((candidate) => candidate.profile.userId !== me.profile.userId)
    .map((candidate) => {
      const score = closeness(me.profile, candidate.profile);
      return {
        candidate,
        score,
        label: label(score),
        sharedHabits: sharedHabits(me.profile, candidate.profile),
      };
    })
    .sort((a, b) => {
      const scoreDifference = b.score - a.score;
      if (scoreDifference !== 0) return scoreDifference;
      return budgetDifference(me, a.candidate) - budgetDifference(me, b.candidate);
    });
}

export function habitDescriptor(
  key: HabitKey,
  a: HabitScore,
  b: HabitScore,
): string {
  const average = (a + b) / 2;
  if (key === "cleanliness") return average >= 4 ? "tidy" : average <= 2 ? "relaxed cleaning" : "balanced cleaning";
  if (key === "noise") return average <= 2 ? "quiet" : average >= 4 ? "lively" : "balanced noise";
  if (key === "privacy") return average >= 4 ? "needs space" : average <= 2 ? "open" : "balanced privacy";
  if (key === "lifestyle") return average <= 2 ? "early routine" : average >= 4 ? "night owl" : "flexible routine";
  return average >= 4 ? "asks first" : average <= 2 ? "shares freely" : "balanced sharing";
}

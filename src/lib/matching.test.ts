import { describe, expect, it } from "vitest";
import type { MatchCandidate, PreferenceProfile } from "@/types";
import { closeness, explainMatch, label, rankMatches } from "@/lib/matching";

function profile(userId: string, values: number[]): PreferenceProfile {
  const [cleanliness, noise, privacy, lifestyle, belongings] = values;
  return {
    userId,
    cleanliness: cleanliness as PreferenceProfile["cleanliness"],
    noise: noise as PreferenceProfile["noise"],
    privacy: privacy as PreferenceProfile["privacy"],
    lifestyle: lifestyle as PreferenceProfile["lifestyle"],
    belongings: belongings as PreferenceProfile["belongings"],
  };
}

function candidate(
  userId: string,
  values: number[],
  budgetMin: number,
  budgetMax: number,
): MatchCandidate {
  return {
    profile: profile(userId, values),
    user: { id: userId, name: userId, email: `${userId}@example.test`, role: "student" },
    listing: {
      id: `${userId}-room`,
      userId,
      headline: `${userId} headline`,
      about: "",
      year: "1st year",
      course: "Sample course",
      preferredStreets: ["Peñafrancia Ave"],
      budgetMin,
      budgetMax,
      contactMethod: "Email",
      contactDetail: `${userId}@example.test`,
      createdAt: "",
    },
  };
}

describe("roommate matching", () => {
  it("scores identical and opposite profiles at the limits", () => {
    const same = profile("same", [3, 3, 3, 3, 3]);
    expect(closeness(same, profile("copy", [3, 3, 3, 3, 3]))).toBe(1);
    expect(closeness(profile("low", [1, 1, 1, 1, 1]), profile("high", [5, 5, 5, 5, 5]))).toBe(0);
  });

  it("orders by habit closeness, then smaller budget gap, and excludes self", () => {
    const me = candidate("me", [3, 3, 3, 3, 3], 4000, 5000);
    const nearBudget = candidate("near", [4, 3, 3, 3, 3], 4800, 5500);
    const farBudget = candidate("far", [3, 4, 3, 3, 3], 8000, 9000);
    const lessSimilar = candidate("less", [5, 5, 5, 5, 5], 3900, 5000);
    const ranked = rankMatches(me, [lessSimilar, me, farBudget, nearBudget]);
    expect(ranked.map((match) => match.candidate.profile.userId)).toEqual(["near", "far", "less"]);
    expect(ranked[0].score).toBe(0.95);
    expect(ranked[0].sharedHabits).toHaveLength(5);
  });

  it("uses only the five habit values for closeness and shared habits", () => {
    const first = candidate("first", [2, 2, 2, 2, 2], 1000, 2000);
    const second = candidate("second", [2, 2, 2, 2, 2], 9000, 10000);
    second.listing.preferredStreets = ["Jacob St."];
    second.listing.year = "4th year";
    second.listing.course = "Different course";
    expect(closeness(first.profile, second.profile)).toBe(1);
    expect(rankMatches(first, [second])[0].sharedHabits).toHaveLength(5);
  });

  it("applies the requested labels at exact thresholds", () => {
    expect(label(0.85)).toBe("Closest");
    expect(label(0.84)).toBe("Good");
    expect(label(0.7)).toBe("Good");
    expect(label(0.69)).toBe("Fair");
  });

  it("explains equal, one-step, and two-step habit differences", () => {
    const mine = profile("me", [3, 3, 3, 3, 3]);
    const theirs = profile("them", [3, 4, 5, 2, 1]);
    expect(explainMatch(mine, theirs).map(({ status }) => status)).toEqual([
      "Same",
      "Close",
      "Different",
      "Close",
      "Different",
    ]);
  });
});

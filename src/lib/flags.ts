import type { Listing, User } from "@/types";

const DAY_MS = 24 * 60 * 60 * 1000;
export const PAYMENT_FIRST_PHRASES = ["pay first", "gcash first", "deposit before viewing"] as const;

export function containsPaymentFirstWording(text: string): boolean {
  const wording = text.toLocaleLowerCase();
  return PAYMENT_FIRST_PHRASES.some((phrase) => wording.includes(phrase));
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function normalizedPhone(contact: string): string {
  return contact.replace(/\D/g, "");
}

export function newFlagReasons(
  matchedReasons: string[],
  openReasons: string[] = [],
): string[] {
  const alreadyOpen = new Set(openReasons);
  return [...new Set(matchedReasons)].filter((reason) => !alreadyOpen.has(reason));
}

export function evaluateListingFlags(
  candidate: Listing,
  existingListings: Listing[],
  users: User[],
  now = new Date(),
): string[] {
  const flags: string[] = [];
  const comparable = existingListings.filter(
    (listing) =>
      listing.id !== candidate.id &&
      listing.street === candidate.street &&
      listing.type === candidate.type,
  );

  if (comparable.length >= 3) {
    const referenceMedian = median(comparable.map((listing) => listing.price));
    if (candidate.price < referenceMedian * 0.5) {
      flags.push("Price is less than 50% of the median for the same street and type.");
    } else if (candidate.price > referenceMedian * 2) {
      flags.push("Price is more than 200% of the median for the same street and type.");
    }
  }

  const phone = normalizedPhone(candidate.contact);
  if (
    phone &&
    existingListings.some(
      (listing) =>
        listing.id !== candidate.id &&
        listing.ownerId !== candidate.ownerId &&
        normalizedPhone(listing.contact) === phone,
    )
  ) {
    flags.push("Contact number is also used by a different owner's listing.");
  }

  const owner = users.find((user) => user.id === candidate.ownerId);
  const createdAt = owner?.createdAt ? new Date(owner.createdAt).getTime() : Number.NaN;
  const accountAge = now.getTime() - createdAt;
  const listingsByOwner =
    existingListings.filter((listing) => listing.ownerId === candidate.ownerId).length + 1;
  if (
    owner?.role === "owner" &&
    Number.isFinite(createdAt) &&
    accountAge >= 0 &&
    accountAge < 7 * DAY_MS &&
    listingsByOwner >= 3
  ) {
    flags.push("A recently created owner account has posted 3 or more listings.");
  }

  const wording = `${candidate.name} ${candidate.description}`.toLocaleLowerCase();
  if (containsPaymentFirstWording(wording)) {
    flags.push("Name or description contains payment-first wording.");
  }

  return flags;
}

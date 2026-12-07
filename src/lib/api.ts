import {
  LISTINGS,
  PREFERENCE_PROFILES,
  REVIEWS,
  ROOMMATE_LISTINGS,
  USERS,
} from "@/data/demo";
import { NCF_LOCATION } from "@/lib/constants";
import { evaluateListingFlags, newFlagReasons } from "@/lib/flags";
import type {
  DeclaredSafety,
  Facility,
  Listing,
  MatchCandidate,
  PreferenceProfile,
  Report,
  Review,
  RoommateListing,
  RoomSharing,
  Street,
  ListingType,
  User,
} from "@/types";
import {
  DEMO_STORAGE_KEYS,
  loadFromStorage,
  saveToStorage,
} from "@/lib/storage";

export interface ListingFilters {
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  street?: Street;
  type?: ListingType;
  facilities?: Facility[];
  roomSharing?: RoomSharing;
  safety?: DeclaredSafety[];
  availableOnly?: boolean;
}

export function getDemoAccounts(role: User["role"]): User[] {
  return USERS.filter((user) => user.role === role);
}

function loadCollection<T>(key: string, fallback: T[]): T[] {
  const stored = loadFromStorage<unknown>(key, null);
  return Array.isArray(stored) ? (stored as T[]) : fallback;
}

function persistCollection<T>(key: string, value: T[]): void {
  if (!saveToStorage(key, value)) {
    throw new Error("Demo data could not be saved to localStorage.");
  }
}

function createId(prefix: string): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ? `${prefix}-${uuid}` : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function distanceInKm(lat: number, lng: number): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(lat - NCF_LOCATION.lat);
  const longitudeDelta = radians(lng - NCF_LOCATION.lng);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(NCF_LOCATION.lat)) *
      Math.cos(radians(lat)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function filterListings(listings: Listing[], filters: ListingFilters = {}): Listing[] {
  const query = filters.q?.trim().toLocaleLowerCase();
  return listings.filter((listing) => {
    if (listing.hidden) return false;
    if (query && !`${listing.name} ${listing.street}`.toLocaleLowerCase().includes(query)) {
      return false;
    }
    if (filters.minPrice !== undefined && listing.price < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && listing.price > filters.maxPrice) return false;
    if (filters.street && listing.street !== filters.street) return false;
    if (filters.type && listing.type !== filters.type) return false;
    if (filters.roomSharing && !listing.roomSharing.includes(filters.roomSharing)) return false;
    if (filters.availableOnly && listing.vacancy !== "Available") return false;
    if (filters.facilities?.some((facility) => !listing.facilities.includes(facility))) return false;
    if (filters.safety?.some((item) => !listing.safety.includes(item))) return false;
    return true;
  }).sort((a, b) => distanceInKm(a.lat, a.lng) - distanceInKm(b.lat, b.lng));
}

export async function getListings(filters: ListingFilters = {}): Promise<Listing[]> {
  await Promise.resolve();
  return filterListings(loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS), filters);
}

export async function getListing(id: string): Promise<Listing | null> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS)
    .find((listing) => listing.id === id && !listing.hidden) ?? null;
}

export async function getReviews(listingId: string): Promise<Review[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.reviews, REVIEWS)
    .filter((review) => review.listingId === listingId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOwnerListings(ownerId: string): Promise<Listing[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS)
    .filter((listing) => listing.ownerId === ownerId);
}

export async function saveListing(
  listing: Listing,
  owner: User,
): Promise<{ listing: Listing; flags: string[] }> {
  await Promise.resolve();
  if (owner.role !== "owner" || listing.ownerId !== owner.id) {
    throw new Error("Only the listing owner can publish this place.");
  }

  const listings = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS);
  const existing = listings.find((item) => item.id === listing.id);
  if (existing && existing.ownerId !== owner.id) {
    throw new Error("You can only edit your own listings.");
  }
  const flags = evaluateListingFlags(
    listing,
    listings.filter((item) => item.id !== listing.id),
    USERS,
  );
  const nextListings = existing
    ? listings.map((item) => item.id === listing.id ? listing : item)
    : [...listings, listing];
  const reports = loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []);
  const openFlag = reports.find(
    (report) =>
      report.source === "system" &&
      report.targetType === "listing" &&
      report.targetId === listing.id &&
      report.status === "open",
  );
  const newFlags = newFlagReasons(flags, openFlag?.reason);
  const nextReports = newFlags.length
    ? openFlag
      ? reports.map((report) =>
          report.id === openFlag.id
            ? { ...report, reason: [...new Set([...report.reason, ...newFlags])] }
            : report,
        )
      : [
          ...reports,
          {
            id: createId("system-report"),
            targetType: "listing" as const,
            targetId: listing.id,
            listingId: listing.id,
            source: "system" as const,
            reason: flags,
            status: "open" as const,
            details: "",
            createdAt: new Date().toISOString(),
          },
        ]
    : reports;
  persistCollection(DEMO_STORAGE_KEYS.listings, nextListings);
  if (newFlags.length) persistCollection(DEMO_STORAGE_KEYS.reports, nextReports);
  return { listing, flags };
}

export async function removeListing(id: string, ownerId: string): Promise<void> {
  await Promise.resolve();
  const listings = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS);
  const listing = listings.find((item) => item.id === id);
  if (!listing || listing.ownerId !== ownerId) {
    throw new Error("You can only remove your own listings.");
  }
  persistCollection(DEMO_STORAGE_KEYS.listings, listings.filter((item) => item.id !== id));
  persistCollection(
    DEMO_STORAGE_KEYS.reviews,
    loadCollection(DEMO_STORAGE_KEYS.reviews, REVIEWS).filter((review) => review.listingId !== id),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.reports,
    loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []).filter(
      (report) => report.targetId !== id,
    ),
  );
}

export async function getRoommateListings(): Promise<RoommateListing[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS);
}

export async function getRoommateListing(id: string): Promise<RoommateListing | null> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS)
    .find((listing) => listing.id === id) ?? null;
}

export async function getOwnedRoommateListing(userId: string): Promise<RoommateListing | null> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS)
    .find((listing) => listing.userId === userId) ?? null;
}

export async function saveRoommateListing(listing: RoommateListing): Promise<void> {
  await Promise.resolve();
  const user = USERS.find((item) => item.id === listing.userId);
  if (user?.role !== "student") {
    throw new Error("Only students can post roommate listings.");
  }
  const listings = loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS);
  const existing = listings.find((item) => item.id === listing.id);
  if (existing && existing.userId !== listing.userId) {
    throw new Error("You can only edit your own roommate listing.");
  }
  if (!existing && listings.some((item) => item.userId === listing.userId)) {
    throw new Error("You already have a roommate listing. Edit your existing listing.");
  }
  persistCollection(
    DEMO_STORAGE_KEYS.roommateListings,
    existing
      ? listings.map((item) => item.id === listing.id ? listing : item)
      : [...listings, listing],
  );
}

export async function removeRoommateListing(id: string, userId: string): Promise<void> {
  await Promise.resolve();
  const listings = loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS);
  const listing = listings.find((item) => item.id === id);
  if (!listing || listing.userId !== userId) {
    throw new Error("You can only remove your own roommate listing.");
  }
  persistCollection(
    DEMO_STORAGE_KEYS.roommateListings,
    listings.filter((item) => item.id !== id),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.reports,
    loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []).filter(
      (report) => !(report.targetType === "roommate" && report.targetId === id),
    ),
  );
}

export async function getPreferenceProfile(userId: string): Promise<PreferenceProfile> {
  await Promise.resolve();
  const profiles = loadCollection(DEMO_STORAGE_KEYS.preferences, PREFERENCE_PROFILES);
  return profiles.find((profile) => profile.userId === userId) ?? {
    userId,
    cleanliness: 3,
    noise: 3,
    privacy: 3,
    lifestyle: 3,
    belongings: 3,
  };
}

export async function savePreferenceProfile(profile: PreferenceProfile): Promise<void> {
  await Promise.resolve();
  const profiles = loadCollection(DEMO_STORAGE_KEYS.preferences, PREFERENCE_PROFILES);
  persistCollection(
    DEMO_STORAGE_KEYS.preferences,
    profiles.some((item) => item.userId === profile.userId)
      ? profiles.map((item) => item.userId === profile.userId ? profile : item)
      : [...profiles, profile],
  );
}

export async function getMatchCandidates(): Promise<MatchCandidate[]> {
  await Promise.resolve();
  const [listings, profiles] = await Promise.all([
    getRoommateListings(),
    Promise.resolve(loadCollection(DEMO_STORAGE_KEYS.preferences, PREFERENCE_PROFILES)),
  ]);
  return listings.flatMap((listing) => {
    const user = USERS.find((item) => item.id === listing.userId);
    const profile = profiles.find((item) => item.userId === listing.userId);
    return user && profile ? [{ listing, profile, user }] : [];
  });
}

export async function getReports(): Promise<Report[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.reports, []);
}

export async function getUserReport(
  targetType: Report["targetType"],
  targetId: string,
  reporterId: string,
): Promise<Report | null> {
  const reports = await getReports();
  return reports.find(
    (report) =>
      report.source === "user" &&
      report.targetType === targetType &&
      report.targetId === targetId &&
      report.reporterId === reporterId,
  ) ?? null;
}

export async function saveUserReport(
  targetType: Report["targetType"],
  targetId: string,
  listingId: string | undefined,
  reporterId: string,
  reason: string,
  details: string,
): Promise<boolean> {
  await Promise.resolve();
  const reporter = USERS.find((user) => user.id === reporterId);
  if (reporter?.role !== "student") {
    throw new Error("Only students can submit listing reports.");
  }
  const reports = loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []);
  const duplicate = reports.some(
    (report) =>
      report.source === "user" &&
      report.targetType === targetType &&
      report.targetId === targetId &&
      report.reporterId === reporterId,
  );
  if (duplicate) return false;
  const report: Report = {
    id: createId("user-report"),
    targetType,
    targetId,
    listingId,
    reporterId,
    source: "user",
    reason: [reason],
    status: "open",
    details,
    createdAt: new Date().toISOString(),
  };
  persistCollection(DEMO_STORAGE_KEYS.reports, [...reports, report]);
  return true;
}

export async function saveReview(
  listingId: string,
  user: User,
  rating: number,
  comment: string,
): Promise<Review> {
  await Promise.resolve();
  const listing = await getListing(listingId);
  if (!listing) throw new Error("This listing is not available.");
  if (user.role !== "student") throw new Error("Only students can rate a place.");
  if (listing.ownerId === user.id) throw new Error("Owners cannot rate their own listings.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Choose a rating from 1 to 5 stars.");
  }
  const reviews = loadCollection(DEMO_STORAGE_KEYS.reviews, REVIEWS);
  const review: Review = {
    id: createId("review"),
    listingId,
    userId: user.id,
    author: user.name,
    rating,
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };
  const updatedReviews = [
    ...reviews.filter((item) => !(item.listingId === listingId && item.userId === user.id)),
    review,
  ];
  const listings = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS);
  const listingReviews = updatedReviews.filter((item) => item.listingId === listingId);
  const updatedListing = {
    ...listing,
    rating: listingReviews.reduce((total, item) => total + item.rating, 0) / listingReviews.length,
    ratingCount: listingReviews.length,
  };
  persistCollection(DEMO_STORAGE_KEYS.reviews, updatedReviews);
  persistCollection(
    DEMO_STORAGE_KEYS.listings,
    listings.map((item) => item.id === listingId ? updatedListing : item),
  );
  return review;
}

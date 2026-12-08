import type { UserRole } from "@/types";
import { MAX_LISTING_PHOTOS, photosFitStorageBudget } from "@/lib/image";

const STORAGE_VERSION = "v1";
const LISTING_PHOTO_PREFIX = `harong:${STORAGE_VERSION}:listing-photos:`;
export const DEMO_STORAGE_KEYS = {
  role: `harong:${STORAGE_VERSION}:role`,
  userId: `harong:${STORAGE_VERSION}:user-id`,
  compare: `harong:${STORAGE_VERSION}:compare`,
  savedListings: `harong:${STORAGE_VERSION}:saved-listings`,
  recentlyViewed: `harong:${STORAGE_VERSION}:recently-viewed`,
  listings: `harong:${STORAGE_VERSION}:listings`,
  listingPhotos: LISTING_PHOTO_PREFIX,
  listingInsights: `harong:${STORAGE_VERSION}:listing-insights`,
  roommateListings: `harong:${STORAGE_VERSION}:roommate-listings`,
  preferences: `harong:${STORAGE_VERSION}:preferences`,
  reviews: `harong:${STORAGE_VERSION}:reviews`,
  reports: `harong:${STORAGE_VERSION}:reports`,
  accounts: `harong:${STORAGE_VERSION}:accounts`,
  threads: `harong:${STORAGE_VERSION}:message-threads`,
  messages: `harong:${STORAGE_VERSION}:messages`,
  moderationLog: `harong:${STORAGE_VERSION}:moderation-log`,
  authUsers: `harong:${STORAGE_VERSION}:auth-users`,
  notifications: `harong:${STORAGE_VERSION}:notifications`,
  outbox: `harong:${STORAGE_VERSION}:outbox`,
  presenterProgress: `harong:${STORAGE_VERSION}:presenter-progress`,
  loginLockoutsPrefix: `harong:${STORAGE_VERSION}:login-lockout:`,
} as const;
let cachedCompareValue: string | null | undefined;
let cachedCompareIds: string[] = [];
let cachedSavedValue: string | null | undefined;
let cachedSavedByUser = new Map<string, string[]>();
let cachedRecentValue: string | null | undefined;
let cachedRecentByUser = new Map<string, string[]>();
const EMPTY_IDS: string[] = [];

export type PhotoSaveResult = "saved" | "budget-exceeded" | "unavailable" | "too-many";

function listingPhotoKey(listingId: string): string {
  return `${LISTING_PHOTO_PREFIX}${encodeURIComponent(listingId)}`;
}

function readListingPhotoGroups(excludedKey?: string): string[][] {
  if (typeof window === "undefined") return [];
  const groups: string[][] = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith(LISTING_PHOTO_PREFIX) || key === excludedKey) continue;
    try {
      const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
      if (Array.isArray(value)) {
        groups.push(value.filter((photo): photo is string => typeof photo === "string"));
      }
    } catch (error) {
      console.error(`Unable to load photos for ${key}.`, error);
    }
  }
  return groups;
}

export function loadListingPhotos(listingId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(listingPhotoKey(listingId)) ?? "[]");
    return Array.isArray(value) ? value.filter((photo): photo is string => typeof photo === "string").slice(0, MAX_LISTING_PHOTOS) : [];
  } catch (error) {
    console.error(`Unable to load photos for listing ${listingId}.`, error);
    return [];
  }
}

export function canStoreListingPhotos(listingId: string, photos: string[]): boolean {
  if (photos.length > MAX_LISTING_PHOTOS) return false;
  return photosFitStorageBudget([...readListingPhotoGroups(listingPhotoKey(listingId)), photos]);
}

export function saveListingPhotos(listingId: string, photos: string[]): PhotoSaveResult {
  if (photos.length > MAX_LISTING_PHOTOS) return "too-many";
  if (!canStoreListingPhotos(listingId, photos)) return "budget-exceeded";
  try {
    const key = listingPhotoKey(listingId);
    if (photos.length) window.localStorage.setItem(key, JSON.stringify(photos));
    else window.localStorage.removeItem(key);
    return "saved";
  } catch (error) {
    console.error(`Unable to save photos for listing ${listingId}.`, error);
    return "unavailable";
  }
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const stored = window.localStorage.getItem(key);
    return stored === null ? fallback : (JSON.parse(stored) as T);
  } catch (error) {
    console.error(`Unable to load demo data for ${key}.`, error);
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Unable to save demo data for ${key}.`, error);
    return false;
  }
}

export function notifyDemoStateChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("harong:storage"));
}

export function loadRole(): UserRole {
  const role = loadFromStorage<UserRole>(DEMO_STORAGE_KEYS.role, "student");
  return role === "student" || role === "owner" || role === "admin"
    ? role
    : "student";
}

export function loadUserId(): string {
  return loadFromStorage(DEMO_STORAGE_KEYS.userId, "charlie");
}

export function loadCompareIds(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEYS.compare);
    if (stored === cachedCompareValue) return cachedCompareIds;
    cachedCompareValue = stored;
    const ids: unknown = stored === null ? [] : JSON.parse(stored);
    cachedCompareIds = Array.isArray(ids)
      ? ids.filter((id): id is string => typeof id === "string").slice(0, 3)
      : [];
    return cachedCompareIds;
  } catch (error) {
    console.error("Unable to load saved compare selections.", error);
    return [];
  }
}

export function loadSavedListingIds(userId: string): string[] {
  if (typeof window === "undefined") return EMPTY_IDS;

  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEYS.savedListings);
    if (stored === cachedSavedValue) return cachedSavedByUser.get(userId) ?? EMPTY_IDS;
    cachedSavedValue = stored;
    const parsed: unknown = stored === null ? {} : JSON.parse(stored);
    cachedSavedByUser = new Map();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [id, value] of Object.entries(parsed)) {
        cachedSavedByUser.set(
          id,
          Array.isArray(value) ? value.filter((listingId): listingId is string => typeof listingId === "string") : [],
        );
      }
    }
    return cachedSavedByUser.get(userId) ?? EMPTY_IDS;
  } catch (error) {
    console.error("Unable to load saved listings.", error);
    return EMPTY_IDS;
  }
}

export function saveSavedListingIds(userId: string, ids: string[]): boolean {
  const parsed = loadFromStorage<unknown>(DEMO_STORAGE_KEYS.savedListings, {});
  const savedByUser: Record<string, string[]> = {};
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    for (const [id, value] of Object.entries(parsed)) {
      savedByUser[id] = Array.isArray(value)
        ? value.filter((listingId): listingId is string => typeof listingId === "string")
        : [];
    }
  }
  savedByUser[userId] = [...new Set(ids)];
  if (!saveToStorage(DEMO_STORAGE_KEYS.savedListings, savedByUser)) return false;
  cachedSavedValue = JSON.stringify(savedByUser);
  cachedSavedByUser = new Map(
    Object.entries(savedByUser).map(([id, listingIds]) => [id, listingIds]),
  );
  return true;
}

export function toggleSavedListing(userId: string, listingId: string): boolean {
  const current = loadSavedListingIds(userId);
  return saveSavedListingIds(
    userId,
    current.includes(listingId)
      ? current.filter((id) => id !== listingId)
      : [...current, listingId],
  );
}

export function loadRecentlyViewedIds(userId: string): string[] {
  if (typeof window === "undefined") return EMPTY_IDS;

  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEYS.recentlyViewed);
    if (stored === cachedRecentValue) return cachedRecentByUser.get(userId) ?? EMPTY_IDS;
    cachedRecentValue = stored;
    const parsed: unknown = stored === null ? {} : JSON.parse(stored);
    cachedRecentByUser = new Map();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [id, value] of Object.entries(parsed)) {
        cachedRecentByUser.set(
          id,
          Array.isArray(value) ? value.filter((listingId): listingId is string => typeof listingId === "string").slice(0, 5) : [],
        );
      }
    }
    return cachedRecentByUser.get(userId) ?? EMPTY_IDS;
  } catch (error) {
    console.error("Unable to load recently viewed listings.", error);
    return EMPTY_IDS;
  }
}

export function saveRecentlyViewedIds(userId: string, ids: string[]): boolean {
  const parsed = loadFromStorage<unknown>(DEMO_STORAGE_KEYS.recentlyViewed, {});
  const recentByUser: Record<string, string[]> = {};
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    for (const [id, value] of Object.entries(parsed)) {
      recentByUser[id] = Array.isArray(value)
        ? value.filter((listingId): listingId is string => typeof listingId === "string").slice(0, 5)
        : [];
    }
  }
  recentByUser[userId] = [...new Set(ids)].slice(0, 5);
  if (!saveToStorage(DEMO_STORAGE_KEYS.recentlyViewed, recentByUser)) return false;
  cachedRecentValue = JSON.stringify(recentByUser);
  cachedRecentByUser = new Map(
    Object.entries(recentByUser).map(([id, listingIds]) => [id, listingIds]),
  );
  return true;
}

export function saveRole(role: UserRole): boolean {
  return saveToStorage(DEMO_STORAGE_KEYS.role, role);
}

export function saveUserId(userId: string): boolean {
  return saveToStorage(DEMO_STORAGE_KEYS.userId, userId);
}

export function saveCompareIds(ids: string[]): boolean {
  const limitedIds = ids.slice(0, 3);
  const saved = saveToStorage(DEMO_STORAGE_KEYS.compare, limitedIds);
  if (!saved) return false;
  cachedCompareValue = JSON.stringify(limitedIds);
  cachedCompareIds = limitedIds;
  return true;
}

export function resetDemoData(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const photoKeys: string[] = [];
    const loginLockoutKeys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(LISTING_PHOTO_PREFIX)) photoKeys.push(key);
      if (key?.startsWith(DEMO_STORAGE_KEYS.loginLockoutsPrefix)) loginLockoutKeys.push(key);
    }
    Object.values(DEMO_STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
    photoKeys.forEach((key) => window.localStorage.removeItem(key));
    loginLockoutKeys.forEach((key) => window.localStorage.removeItem(key));
    cachedCompareValue = null;
    cachedCompareIds = [];
    cachedSavedValue = null;
    cachedSavedByUser = new Map();
    cachedRecentValue = null;
    cachedRecentByUser = new Map();
    return true;
  } catch (error) {
    console.error("Unable to reset demo data.", error);
    return false;
  }
}

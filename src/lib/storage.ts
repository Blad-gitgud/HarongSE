import type { UserRole } from "@/types";

const STORAGE_VERSION = "v1";
export const DEMO_STORAGE_KEYS = {
  role: `harong:${STORAGE_VERSION}:role`,
  userId: `harong:${STORAGE_VERSION}:user-id`,
  compare: `harong:${STORAGE_VERSION}:compare`,
  listings: `harong:${STORAGE_VERSION}:listings`,
  roommateListings: `harong:${STORAGE_VERSION}:roommate-listings`,
  preferences: `harong:${STORAGE_VERSION}:preferences`,
  reviews: `harong:${STORAGE_VERSION}:reviews`,
  reports: `harong:${STORAGE_VERSION}:reports`,
  accounts: `harong:${STORAGE_VERSION}:accounts`,
  threads: `harong:${STORAGE_VERSION}:message-threads`,
  messages: `harong:${STORAGE_VERSION}:messages`,
  moderationLog: `harong:${STORAGE_VERSION}:moderation-log`,
  authUsers: `harong:${STORAGE_VERSION}:auth-users`,
} as const;
let cachedCompareValue: string | null | undefined;
let cachedCompareIds: string[] = [];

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
    Object.values(DEMO_STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
    cachedCompareValue = null;
    cachedCompareIds = [];
    return true;
  } catch (error) {
    console.error("Unable to reset demo data.", error);
    return false;
  }
}

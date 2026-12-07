import type { UserRole } from "@/types";

const STORAGE_VERSION = "v1";
const STORAGE_KEYS = {
  role: `harong:${STORAGE_VERSION}:role`,
  compare: `harong:${STORAGE_VERSION}:compare`,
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

export function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Unable to save demo data for ${key}.`, error);
  }
}

export function loadRole(): UserRole {
  const role = loadFromStorage<UserRole>(STORAGE_KEYS.role, "student");
  return role === "student" || role === "owner" || role === "admin"
    ? role
    : "student";
}

export function loadCompareIds(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.compare);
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

export function saveRole(role: UserRole): void {
  saveToStorage(STORAGE_KEYS.role, role);
}

export function saveCompareIds(ids: string[]): void {
  const limitedIds = ids.slice(0, 3);
  saveToStorage(STORAGE_KEYS.compare, limitedIds);
  cachedCompareValue = JSON.stringify(limitedIds);
  cachedCompareIds = limitedIds;
}

export function resetDemoData(): void {
  if (typeof window === "undefined") return;

  try {
    Object.values(STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
    cachedCompareValue = null;
    cachedCompareIds = [];
  } catch (error) {
    console.error("Unable to reset demo data.", error);
  }
}

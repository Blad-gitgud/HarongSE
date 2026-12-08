const DAY_IN_MS = 24 * 60 * 60 * 1000;
export const LISTING_STALE_AFTER_DAYS = 30;

export function isListingStale(updatedAt: string | undefined, now = new Date()): boolean {
  if (!updatedAt) return true;
  const updatedTime = Date.parse(updatedAt);
  return !Number.isFinite(updatedTime) ||
    now.getTime() - updatedTime >= LISTING_STALE_AFTER_DAYS * DAY_IN_MS;
}

export function formatListingUpdatedAt(updatedAt: string | undefined, now = new Date()): string {
  if (!updatedAt || !Number.isFinite(Date.parse(updatedAt))) return "Updated date unknown";
  const days = Math.max(0, Math.floor((now.getTime() - Date.parse(updatedAt)) / DAY_IN_MS));
  if (days === 0) return "Updated today";
  if (days === 1) return "Updated yesterday";
  return `Updated ${days} days ago`;
}

const RECENTLY_VIEWED_LIMIT = 5;

export function updateRecentlyViewed(ids: string[], listingId: string): string[] {
  return [listingId, ...ids.filter((id) => id !== listingId)].slice(0, RECENTLY_VIEWED_LIMIT);
}

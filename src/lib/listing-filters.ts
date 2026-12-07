import {
  DECLARED_SAFETY,
  FACILITIES,
  LISTING_TYPES,
  ROOM_SHARING,
  STREETS,
} from "@/lib/constants";
import type { ListingFilters } from "@/lib/api";

type SearchValues = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function positiveNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function selectValues<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
): T[] {
  return (value ?? "").split(",").filter((item): item is T =>
    allowed.includes(item as T),
  );
}

export function parseListingFilters(search: SearchValues): ListingFilters {
  const street = firstValue(search.street);
  const type = firstValue(search.type);
  const roomSharing = firstValue(search.roomSharing);
  const availableOnly = firstValue(search.availableOnly);
  return {
    q: firstValue(search.q)?.trim() || undefined,
    minPrice: positiveNumber(firstValue(search.min)),
    maxPrice: positiveNumber(firstValue(search.max)),
    street: STREETS.includes(street as (typeof STREETS)[number])
      ? (street as ListingFilters["street"])
      : undefined,
    type: LISTING_TYPES.includes(type as (typeof LISTING_TYPES)[number])
      ? (type as ListingFilters["type"])
      : undefined,
    roomSharing: ROOM_SHARING.includes(roomSharing as (typeof ROOM_SHARING)[number])
      ? (roomSharing as ListingFilters["roomSharing"])
      : undefined,
    facilities: selectValues(firstValue(search.facilities), FACILITIES),
    safety: selectValues(firstValue(search.safety), DECLARED_SAFETY),
    availableOnly: availableOnly === "true",
  };
}

export function serializeListingFilters(filters: ListingFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.minPrice !== undefined) params.set("min", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("max", String(filters.maxPrice));
  if (filters.street) params.set("street", filters.street);
  if (filters.type) params.set("type", filters.type);
  if (filters.facilities?.length) params.set("facilities", filters.facilities.join(","));
  if (filters.roomSharing) params.set("roomSharing", filters.roomSharing);
  if (filters.safety?.length) params.set("safety", filters.safety.join(","));
  if (filters.availableOnly) params.set("availableOnly", "true");
  return params.toString();
}

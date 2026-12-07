import { LISTINGS, REVIEWS } from "@/data/demo";
import { NCF_LOCATION } from "@/lib/constants";
import type { DeclaredSafety, Facility, Listing, Review, RoomSharing, Street, ListingType } from "@/types";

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

export async function getListings(filters: ListingFilters = {}): Promise<Listing[]> {
  await Promise.resolve();
  const query = filters.q?.trim().toLocaleLowerCase();

  return LISTINGS.filter((listing) => {
    if (listing.hidden) return false;
    if (query && !`${listing.name} ${listing.street}`.toLocaleLowerCase().includes(query)) {
      return false;
    }
    if (filters.minPrice !== undefined && listing.price < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && listing.price > filters.maxPrice) return false;
    if (filters.street && listing.street !== filters.street) return false;
    if (filters.type && listing.type !== filters.type) return false;
    if (filters.roomSharing && listing.roomSharing !== filters.roomSharing) return false;
    if (filters.availableOnly && listing.vacancy !== "Available") return false;
    if (filters.facilities?.some((facility) => !listing.facilities.includes(facility))) return false;
    if (filters.safety?.some((item) => !listing.safety.includes(item))) return false;
    return true;
  }).sort((a, b) => distanceInKm(a.lat, a.lng) - distanceInKm(b.lat, b.lng));
}

export async function getListing(id: string): Promise<Listing | null> {
  await Promise.resolve();
  return LISTINGS.find((listing) => listing.id === id && !listing.hidden) ?? null;
}

export async function getReviews(listingId: string): Promise<Review[]> {
  await Promise.resolve();
  return REVIEWS.filter((review) => review.listingId === listingId);
}

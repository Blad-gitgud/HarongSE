import type {
  DeclaredSafety,
  Facility,
  ListingType,
  RoomSharing,
  Street,
} from "@/types";

// TODO: replace with the exact campus coordinates.
export const NCF_LOCATION = { lat: 13.6218, lng: 123.1948 };
export const NCF_EMAIL_DOMAIN = "@gbox.ncf.edu.ph";

export const STREETS: Street[] = [
  "Peñafrancia Ave",
  "Liboton Ave",
  "Jacob St.",
];
export const STREET_COORDINATES: Record<Street, { lat: number; lng: number }> = {
  "Peñafrancia Ave": { lat: NCF_LOCATION.lat + 0.0013, lng: NCF_LOCATION.lng + 0.0006 },
  "Liboton Ave": { lat: NCF_LOCATION.lat - 0.001, lng: NCF_LOCATION.lng - 0.0034 },
  "Jacob St.": { lat: NCF_LOCATION.lat - 0.0026, lng: NCF_LOCATION.lng + 0.0033 },
};
export const LISTING_TYPES: ListingType[] = [
  "Boarding house",
  "Dormitory",
  "Room",
  "Bed space",
];
export const FACILITIES: Facility[] = [
  "Wi-Fi",
  "Water",
  "CR inside",
  "Kitchen",
  "Laundry",
  "Aircon",
  "Parking",
];
export const ROOM_SHARING: RoomSharing[] = ["Private", "Shared 2", "Shared 3+"];
export const DECLARED_SAFETY: DeclaredSafety[] = [
  "CCTV",
  "Curfew",
  "Gated",
  "Fire extinguisher",
];

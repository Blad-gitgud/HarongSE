import type {
  DeclaredSafety,
  Facility,
  ListingType,
  RoomSharing,
  Street,
} from "@/types";

// TODO: replace with the exact campus coordinates.
export const NCF_LOCATION = { lat: 13.6218, lng: 123.1948 };

export const STREETS: Street[] = [
  "Peñafrancia Ave",
  "Liboton Ave",
  "Jacob St.",
];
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

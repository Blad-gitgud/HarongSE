export type UserRole = "student" | "owner" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type ListingType = "Boarding house" | "Dormitory" | "Room" | "Bed space";
export type Street = "Peñafrancia Ave" | "Liboton Ave" | "Jacob St.";
export type RoomSharing = "Private" | "Shared 2" | "Shared 3+";
export type Vacancy = "Available" | "Full";
export type Facility =
  | "Wi-Fi"
  | "Water"
  | "CR inside"
  | "Kitchen"
  | "Laundry"
  | "Aircon"
  | "Parking";
export type DeclaredSafety =
  | "CCTV"
  | "Curfew"
  | "Gated"
  | "Fire extinguisher";

export interface Listing {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  type: ListingType;
  street: Street;
  price: number;
  roomSharing: RoomSharing;
  facilities: Facility[];
  safety: DeclaredSafety[];
  vacancy: Vacancy;
  rating: number;
  ratingCount: number;
  lat: number;
  lng: number;
  contact: string;
  hidden?: boolean;
}

export interface RoommateListing {
  id: string;
  userId: string;
  headline: string;
  preferredArea: Street[];
  budgetMin: number;
  budgetMax: number;
  moveInDate: string;
  bio: string;
}

export interface PreferenceProfile {
  userId: string;
  budgetMin: number;
  budgetMax: number;
  preferredStreets: Street[];
  preferredRoomSharing: RoomSharing[];
  requiredFacilities: Facility[];
}

export interface Review {
  id: string;
  listingId: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  recipientId: string;
  listingId?: string;
  body: string;
  createdAt: string;
}

export interface Report {
  id: string;
  listingId: string;
  reporterId: string;
  reason: string;
  details: string;
  createdAt: string;
}

export interface ModerationLog {
  id: string;
  adminId: string;
  listingId: string;
  action: "hidden" | "restored" | "reviewed";
  note: string;
  createdAt: string;
}

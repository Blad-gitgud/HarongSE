export type UserRole = "student" | "owner" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
  suspended?: boolean;
  confirmed?: boolean;
  contact?: string;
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
  roomSharing: RoomSharing[];
  facilities: Facility[];
  safety: DeclaredSafety[];
  vacancy: Vacancy;
  rating: number;
  ratingCount: number;
  updatedAt?: string;
  photos?: string[];
  views?: number;
  inquiries?: number;
  lat: number;
  lng: number;
  contact: string;
  hidden?: boolean;
  hiddenReason?: string;
  hiddenAt?: string;
  moderatedHidden?: boolean;
}

export interface RoommateListing {
  id: string;
  userId: string;
  headline: string;
  about: string;
  year: string;
  course: string;
  preferredStreets: Street[];
  budgetMin: number;
  budgetMax: number;
  linkedListingId?: string;
  contactMethod: string;
  contactDetail: string;
  createdAt: string;
}

export type HabitScore = 1 | 2 | 3 | 4 | 5;

export interface PreferenceProfile {
  userId: string;
  cleanliness: HabitScore;
  noise: HabitScore;
  privacy: HabitScore;
  lifestyle: HabitScore;
  belongings: HabitScore;
}

export interface Review {
  id: string;
  listingId: string;
  userId?: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
  hidden?: boolean;
}

export interface MatchCandidate {
  listing: RoommateListing;
  profile: PreferenceProfile;
  user: User;
}

export type MatchLabel = "Closest" | "Good" | "Fair";

export interface RankedMatch {
  candidate: MatchCandidate;
  score: number;
  label: MatchLabel;
  sharedHabits: string[];
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  text: string;
  sentAt: string;
  automated?: boolean;
}

export interface MessageThread {
  id: string;
  listingId: string;
  studentId: string;
  ownerId: string;
  createdAt: string;
  messages: Message[];
  readAt: Partial<Record<string, string>>;
}

export type ReportStatus = "open" | "under_review" | "resolved" | "dismissed";

export interface Report {
  id: string;
  targetType: "listing" | "roommate" | "message" | "review" | "user";
  kind?: "message" | "review" | "user";
  targetId: string;
  listingId?: string;
  messageId?: string;
  reviewId?: string;
  quotedMessage?: string;
  quotedReview?: string;
  reporterId?: string;
  source: "user" | "system";
  reason: string[];
  status: ReportStatus;
  details: string;
  createdAt: string;
}

export type ModerationDecision =
  | "dismiss"
  | "hide_listing"
  | "remove_photo"
  | "remove_review"
  | "suspend_account"
  | "restore_listing"
  | "reactivate_account"
  | "review";

export interface ModerationLog {
  id: string;
  adminId: string;
  targetType: "listing" | "account" | "report" | "review";
  targetId: string;
  listingId?: string;
  action: ModerationDecision;
  note: string;
  createdAt: string;
}

export type NotificationKind =
  | "new_message"
  | "listing_hidden"
  | "listing_restored"
  | "report_reviewed"
  | "new_rating";

export interface DemoNotification {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  readAt?: string;
}

export type OutboxKind = "confirmation" | "password_reset" | "new_message" | "listing_hidden";

export interface OutboxEntry {
  id: string;
  kind: OutboxKind;
  createdAt: string;
  recipient: string;
  subject: string;
  body: string;
}

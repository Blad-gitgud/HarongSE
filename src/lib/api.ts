import {
  LISTINGS,
  MESSAGES,
  MESSAGE_THREADS,
  PREFERENCE_PROFILES,
  REVIEWS,
  ROOMMATE_LISTINGS,
  USERS,
} from "@/data/demo";
import { NCF_LOCATION } from "@/lib/constants";
import { evaluateListingFlags, newFlagReasons } from "@/lib/flags";
import type {
  DeclaredSafety,
  Facility,
  Listing,
  MatchCandidate,
  PreferenceProfile,
  Report,
  Review,
  RoommateListing,
  RoomSharing,
  Street,
  ListingType,
  User,
  Message,
  MessageThread,
  ModerationDecision,
  ModerationLog,
  DemoNotification,
  OutboxEntry,
} from "@/types";
import {
  DEMO_STORAGE_KEYS,
  loadFromStorage,
  loadListingPhotos,
  notifyDemoStateChanged,
  saveListingPhotos,
  saveToStorage,
} from "@/lib/storage";
import {
  applyAccountDecision,
  applyDecision,
  markReportUnderReview,
  restoreHiddenListing,
  type ModerationState,
} from "@/lib/moderation";
import { canMessageListing, clearUnreadForUser, findThreadForListing } from "@/lib/messages";
import { buildNotifications, type NotificationState } from "@/lib/notifications";
import { buildOutboxEntries, createPasswordResetEntry, type OutboxState } from "@/lib/outbox";
import { USER_REPORT_REASONS } from "@/lib/reporting";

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

export function getDemoAccounts(role: User["role"]): User[] {
  const demoIds: Record<User["role"], string[]> = {
    student: ["charlie", "mark"],
    owner: ["tim", "rosa", "mang-nel"],
    admin: ["ava"],
  };
  const users = getDemoUsers();
  const fallbackId = users.find((user) => user.role === role)?.id;
  return users.filter((user) =>
    user.role === role &&
    (demoIds[role].includes(user.id) ||
      !USERS.some((sample) => sample.id === user.id) ||
      user.id === fallbackId));
}

export function getDemoUsers(): User[] {
  return loadCollection(DEMO_STORAGE_KEYS.accounts, USERS);
}

export async function createDemoAccount(
  name: string,
  email: string,
  role: Exclude<User["role"], "admin">,
): Promise<User> {
  await Promise.resolve();
  const normalizedEmail = email.trim().toLocaleLowerCase();
  if (getDemoUsers().some((user) => user.email.toLocaleLowerCase() === normalizedEmail)) {
    throw new Error("An account already uses this email address.");
  }
  if (role === "student" && !normalizedEmail.endsWith("@gbox.ncf.edu.ph")) {
    throw new Error("Students need an NCF school email address.");
  }
  const user: User = {
    id: createId("account"),
    name: name.trim(),
    email: normalizedEmail,
    role,
    confirmed: false,
    createdAt: new Date().toISOString(),
  };
  const previousState = getModerationState();
  persistCollection(DEMO_STORAGE_KEYS.accounts, [...getDemoUsers(), user]);
  appendOutboxChanges(previousState, getModerationState());
  notifyDemoStateChanged();
  return user;
}

export async function activateDemoAccount(email: string): Promise<User> {
  await Promise.resolve();
  const users = getDemoUsers();
  const target = users.find((user) => user.email.toLocaleLowerCase() === email.toLocaleLowerCase());
  if (!target) throw new Error("The demo account could not be found.");
  const active = { ...target, confirmed: true };
  persistCollection(
    DEMO_STORAGE_KEYS.accounts,
    users.map((user) => user.id === active.id ? active : user),
  );
  notifyDemoStateChanged();
  return active;
}

export async function updateDemoProfile(
  userId: string,
  updates: Pick<User, "name" | "contact">,
): Promise<User> {
  await Promise.resolve();
  const users = getDemoUsers();
  const current = users.find((user) => user.id === userId);
  if (!current) throw new Error("This demo profile could not be found.");
  const updated = { ...current, name: updates.name.trim(), contact: updates.contact?.trim() ?? "" };
  persistCollection(
    DEMO_STORAGE_KEYS.accounts,
    users.map((user) => user.id === userId ? updated : user),
  );
  notifyDemoStateChanged();
  return updated;
}

export async function deleteDemoUserData(userId: string): Promise<void> {
  await Promise.resolve();
  const users = getDemoUsers();
  if (!users.some((user) => user.id === userId)) {
    throw new Error("This demo account could not be found.");
  }
  const listings = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS);
  const removedListingIds = new Set(
    listings.filter((listing) => listing.ownerId === userId).map((listing) => listing.id),
  );
  clearListingAssets(removedListingIds);
  const threads = loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS);
  const removedThreadIds = new Set(
    threads
      .filter((thread) => thread.studentId === userId || thread.ownerId === userId)
      .map((thread) => thread.id),
  );

  persistCollection(DEMO_STORAGE_KEYS.accounts, users.filter((user) => user.id !== userId));
  persistCollection(
    DEMO_STORAGE_KEYS.listings,
    listings.filter((listing) => listing.ownerId !== userId),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.roommateListings,
    loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS)
      .filter((listing) => listing.userId !== userId),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.preferences,
    loadCollection(DEMO_STORAGE_KEYS.preferences, PREFERENCE_PROFILES)
      .filter((profile) => profile.userId !== userId),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.reviews,
    loadCollection(DEMO_STORAGE_KEYS.reviews, REVIEWS)
      .filter((review) => review.userId !== userId && !removedListingIds.has(review.listingId)),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.threads,
    threads.filter((thread) => !removedThreadIds.has(thread.id)),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.messages,
    loadCollection(DEMO_STORAGE_KEYS.messages, MESSAGES)
      .filter((message) => !removedThreadIds.has(message.threadId)),
  );
  persistCollection(
    DEMO_STORAGE_KEYS.compare,
    loadCollection<string>(DEMO_STORAGE_KEYS.compare, []).filter((id) => !removedListingIds.has(id)),
  );
  notifyDemoStateChanged();
}

export function getDemoUserByEmail(email: string): User | null {
  return getDemoUsers().find((user) => user.email.toLocaleLowerCase() === email.trim().toLocaleLowerCase()) ?? null;
}

function loadCollection<T>(key: string, fallback: T[]): T[] {
  const stored = loadFromStorage<unknown>(key, null);
  return Array.isArray(stored) ? (stored as T[]) : fallback;
}

function persistCollection<T>(key: string, value: T[]): void {
  if (!saveToStorage(key, value)) {
    throw new Error("Demo data could not be saved to localStorage.");
  }
}

function createId(prefix: string): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ? `${prefix}-${uuid}` : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

export function filterListings(listings: Listing[], filters: ListingFilters = {}): Listing[] {
  const query = filters.q?.trim().toLocaleLowerCase();
  return listings.filter((listing) => {
    if (listing.hidden) return false;
    if (query && !`${listing.name} ${listing.street}`.toLocaleLowerCase().includes(query)) {
      return false;
    }
    if (filters.minPrice !== undefined && listing.price < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && listing.price > filters.maxPrice) return false;
    if (filters.street && listing.street !== filters.street) return false;
    if (filters.type && listing.type !== filters.type) return false;
    if (filters.roomSharing && !listing.roomSharing.includes(filters.roomSharing)) return false;
    if (filters.availableOnly && listing.vacancy !== "Available") return false;
    if (filters.facilities?.some((facility) => !listing.facilities.includes(facility))) return false;
    if (filters.safety?.some((item) => !listing.safety.includes(item))) return false;
    return true;
  }).sort((a, b) => distanceInKm(a.lat, a.lng) - distanceInKm(b.lat, b.lng));
}

export async function getListings(filters: ListingFilters = {}): Promise<Listing[]> {
  await Promise.resolve();
  return filterListings(loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS), filters)
    .map(withListingPhotos);
}

export async function getListing(id: string): Promise<Listing | null> {
  await Promise.resolve();
  const listing = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS)
    .find((item) => item.id === id && !item.hidden);
  return listing ? withListingPhotos(listing) : null;
}

export async function getReviews(listingId: string): Promise<Review[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.reviews, REVIEWS)
    .filter((review) => review.listingId === listingId && !review.hidden)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOwnerListings(ownerId: string): Promise<Listing[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS)
    .filter((listing) => listing.ownerId === ownerId)
    .map(withListingPhotos)
    .map(withListingInsights);
}

function withListingPhotos(listing: Listing): Listing {
  const photos = loadListingPhotos(listing.id);
  return photos.length ? { ...listing, photos } : listing;
}

function loadListingInsights(): Record<string, { views: number; inquiries: number }> {
  const stored = loadFromStorage<unknown>(DEMO_STORAGE_KEYS.listingInsights, {});
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return {};
  return Object.fromEntries(Object.entries(stored).map(([id, value]) => {
    const insight = value && typeof value === "object" ? value as Record<string, unknown> : {};
    return [id, {
      views: typeof insight.views === "number" && Number.isFinite(insight.views) ? Math.max(0, insight.views) : 0,
      inquiries: typeof insight.inquiries === "number" && Number.isFinite(insight.inquiries) ? Math.max(0, insight.inquiries) : 0,
    }];
  }));
}

function clearListingAssets(listingIds: Iterable<string>): void {
  const ids = [...listingIds];
  for (const id of ids) {
    const result = saveListingPhotos(id, []);
    if (result !== "saved") throw new Error("Listing photos could not be removed from this browser.");
  }
  const insights = loadListingInsights();
  ids.forEach((id) => { delete insights[id]; });
  if (!saveToStorage(DEMO_STORAGE_KEYS.listingInsights, insights)) {
    throw new Error("Listing insights could not be removed from this browser.");
  }
}

function incrementListingInsight(listingId: string, key: "views" | "inquiries"): void {
  const insights = loadListingInsights();
  const current = insights[listingId] ?? { views: 0, inquiries: 0 };
  if (!saveToStorage(DEMO_STORAGE_KEYS.listingInsights, {
    ...insights,
    [listingId]: { ...current, [key]: current[key] + 1 },
  })) {
    throw new Error("Listing insights could not be saved in this browser.");
  }
}

function withListingInsights(listing: Listing): Listing {
  const insight = loadListingInsights()[listing.id] ?? { views: 0, inquiries: 0 };
  return { ...listing, ...insight };
}

export async function recordListingView(listingId: string, studentId: string): Promise<void> {
  await Promise.resolve();
  const student = getDemoUsers().find((user) => user.id === studentId);
  const listing = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS)
    .find((item) => item.id === listingId && !item.hidden);
  if (!student || student.role !== "student" || student.suspended) {
    throw new Error("Only active students can add listing views.");
  }
  if (!listing) throw new Error("This listing is not available.");
  incrementListingInsight(listingId, "views");
}

export async function saveListing(
  listing: Listing,
  owner: User,
): Promise<{ listing: Listing; flags: string[] }> {
  await Promise.resolve();
  if (owner.role !== "owner" || listing.ownerId !== owner.id) {
    throw new Error("Only the listing owner can publish this place.");
  }

  const listings = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS);
  const existing = listings.find((item) => item.id === listing.id);
  if (existing && existing.ownerId !== owner.id) {
    throw new Error("You can only edit your own listings.");
  }
  const updatedListing = { ...listing, updatedAt: new Date().toISOString() };
  const photos = updatedListing.photos ?? loadListingPhotos(updatedListing.id);
  const photoSaveResult = saveListingPhotos(listing.id, photos);
  if (photoSaveResult === "budget-exceeded") {
    throw new Error("Photo storage is full in this demo. Remove a photo or use smaller images.");
  }
  if (photoSaveResult === "too-many") throw new Error("Choose up to 4 photos.");
  if (photoSaveResult !== "saved") throw new Error("Photos could not be saved in this browser.");
  const listingToPersist = { ...updatedListing, photos: undefined, views: undefined, inquiries: undefined };
  const flags = evaluateListingFlags(
    updatedListing,
    listings.filter((item) => item.id !== listing.id),
    USERS,
  );
  const nextListings = existing
    ? listings.map((item) => item.id === listing.id ? listingToPersist : item)
    : [...listings, listingToPersist];
  const reports = loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []);
  const openFlag = reports.find(
    (report) =>
      report.source === "system" &&
      report.targetType === "listing" &&
      report.targetId === listing.id &&
      report.status === "open",
  );
  const newFlags = newFlagReasons(flags, openFlag?.reason);
  const nextReports = newFlags.length
    ? openFlag
      ? reports.map((report) =>
          report.id === openFlag.id
            ? { ...report, reason: [...new Set([...report.reason, ...newFlags])] }
            : report,
        )
      : [
          ...reports,
          {
            id: createId("system-report"),
            targetType: "listing" as const,
            targetId: listing.id,
            listingId: listing.id,
            source: "system" as const,
            reason: flags,
            status: "open" as const,
            details: "",
            createdAt: new Date().toISOString(),
          },
        ]
    : reports;
  persistCollection(DEMO_STORAGE_KEYS.listings, nextListings);
  if (newFlags.length) persistCollection(DEMO_STORAGE_KEYS.reports, nextReports);
  notifyDemoStateChanged();
  return { listing: { ...listingToPersist, photos }, flags };
}

export async function removeListing(id: string, ownerId: string): Promise<void> {
  await Promise.resolve();
  const listings = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS);
  const listing = listings.find((item) => item.id === id);
  if (!listing || listing.ownerId !== ownerId) {
    throw new Error("You can only remove your own listings.");
  }
  clearListingAssets([id]);
  persistCollection(DEMO_STORAGE_KEYS.listings, listings.filter((item) => item.id !== id));
  persistCollection(
    DEMO_STORAGE_KEYS.reviews,
    loadCollection(DEMO_STORAGE_KEYS.reviews, REVIEWS).filter((review) => review.listingId !== id),
  );
  notifyDemoStateChanged();
  persistCollection(
    DEMO_STORAGE_KEYS.reports,
    loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []).filter(
      (report) => report.targetId !== id,
    ),
  );
}

export async function getRoommateListings(): Promise<RoommateListing[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS);
}

export async function getRoommateListing(id: string): Promise<RoommateListing | null> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS)
    .find((listing) => listing.id === id) ?? null;
}

export async function getOwnedRoommateListing(userId: string): Promise<RoommateListing | null> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS)
    .find((listing) => listing.userId === userId) ?? null;
}

export async function saveRoommateListing(listing: RoommateListing): Promise<void> {
  await Promise.resolve();
  const user = getDemoUsers().find((item) => item.id === listing.userId);
  if (user?.role !== "student") {
    throw new Error("Only students can post roommate listings.");
  }
  const listings = loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS);
  const existing = listings.find((item) => item.id === listing.id);
  if (existing && existing.userId !== listing.userId) {
    throw new Error("You can only edit your own roommate listing.");
  }
  if (!existing && listings.some((item) => item.userId === listing.userId)) {
    throw new Error("You already have a roommate listing. Edit your existing listing.");
  }
  persistCollection(
    DEMO_STORAGE_KEYS.roommateListings,
    existing
      ? listings.map((item) => item.id === listing.id ? listing : item)
      : [...listings, listing],
  );
  notifyDemoStateChanged();
}

export async function removeRoommateListing(id: string, userId: string): Promise<void> {
  await Promise.resolve();
  const listings = loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS);
  const listing = listings.find((item) => item.id === id);
  if (!listing || listing.userId !== userId) {
    throw new Error("You can only remove your own roommate listing.");
  }
  persistCollection(
    DEMO_STORAGE_KEYS.roommateListings,
    listings.filter((item) => item.id !== id),
  );
  notifyDemoStateChanged();
  persistCollection(
    DEMO_STORAGE_KEYS.reports,
    loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []).filter(
      (report) => !(report.targetType === "roommate" && report.targetId === id),
    ),
  );
}

export async function getPreferenceProfile(userId: string): Promise<PreferenceProfile> {
  await Promise.resolve();
  const profiles = loadCollection(DEMO_STORAGE_KEYS.preferences, PREFERENCE_PROFILES);
  return profiles.find((profile) => profile.userId === userId) ?? {
    userId,
    cleanliness: 3,
    noise: 3,
    privacy: 3,
    lifestyle: 3,
    belongings: 3,
  };
}

export async function savePreferenceProfile(profile: PreferenceProfile): Promise<void> {
  await Promise.resolve();
  const profiles = loadCollection(DEMO_STORAGE_KEYS.preferences, PREFERENCE_PROFILES);
  persistCollection(
    DEMO_STORAGE_KEYS.preferences,
    profiles.some((item) => item.userId === profile.userId)
      ? profiles.map((item) => item.userId === profile.userId ? profile : item)
      : [...profiles, profile],
  );
}

export async function getMatchCandidates(): Promise<MatchCandidate[]> {
  await Promise.resolve();
  const [listings, profiles] = await Promise.all([
    getRoommateListings(),
    Promise.resolve(loadCollection(DEMO_STORAGE_KEYS.preferences, PREFERENCE_PROFILES)),
  ]);
  return listings.flatMap((listing) => {
    const user = getDemoUsers().find((item) => item.id === listing.userId);
    const profile = profiles.find((item) => item.userId === listing.userId);
    return user && profile ? [{ listing, profile, user }] : [];
  });
}

export async function getReports(): Promise<Report[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.reports, []);
}

export function getModerationState(): ModerationState {
  return {
    listings: loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS).map(withListingPhotos),
    reports: loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []),
    users: getDemoUsers(),
    log: loadCollection<ModerationLog>(DEMO_STORAGE_KEYS.moderationLog, []),
    roommateListings: loadCollection(DEMO_STORAGE_KEYS.roommateListings, ROOMMATE_LISTINGS),
    messages: loadCollection(DEMO_STORAGE_KEYS.messages, MESSAGES),
    threads: loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS),
    reviews: loadCollection<Review>(DEMO_STORAGE_KEYS.reviews, REVIEWS),
  };
}

function toNotificationState(state: ModerationState): NotificationState {
  return {
    listings: state.listings,
    messages: state.messages ?? [],
    reports: state.reports,
    reviews: state.reviews ?? [],
    log: state.log,
  };
}

function appendNotificationChanges(previous: ModerationState, next: ModerationState): void {
  const created = buildNotifications(toNotificationState(previous), toNotificationState(next));
  if (!created.length) return;
  const notifications = loadCollection<DemoNotification>(DEMO_STORAGE_KEYS.notifications, []);
  persistCollection(DEMO_STORAGE_KEYS.notifications, [...notifications, ...created]);
}

function toOutboxState(state: ModerationState): OutboxState {
  return {
    users: state.users,
    listings: state.listings,
    messages: state.messages ?? [],
    log: state.log,
  };
}

function appendOutboxChanges(previous: ModerationState, next: ModerationState): void {
  const created = buildOutboxEntries(toOutboxState(previous), toOutboxState(next));
  if (!created.length) return;
  const outbox = loadCollection<OutboxEntry>(DEMO_STORAGE_KEYS.outbox, []);
  persistCollection(DEMO_STORAGE_KEYS.outbox, [...outbox, ...created]);
}

function persistOutboxEntries(entries: OutboxEntry[]): void {
  const outbox = loadCollection<OutboxEntry>(DEMO_STORAGE_KEYS.outbox, []);
  persistCollection(DEMO_STORAGE_KEYS.outbox, [...outbox, ...entries]);
  notifyDemoStateChanged();
}

function persistModerationState(state: ModerationState, previousState?: ModerationState): void {
  for (const listing of state.listings) {
    const result = saveListingPhotos(listing.id, listing.photos ?? []);
    if (result !== "saved") {
      throw new Error(result === "budget-exceeded"
        ? "Photo storage is full in this demo. Remove a photo or use smaller images."
        : "Photos could not be saved in this browser.");
    }
  }
  persistCollection(DEMO_STORAGE_KEYS.listings, state.listings.map((listing) => ({
    ...listing,
    photos: undefined,
    views: undefined,
    inquiries: undefined,
  })));
  persistCollection(DEMO_STORAGE_KEYS.reports, state.reports);
  persistCollection(DEMO_STORAGE_KEYS.accounts, state.users);
  persistCollection(DEMO_STORAGE_KEYS.moderationLog, state.log);
  if (state.reviews) persistCollection(DEMO_STORAGE_KEYS.reviews, state.reviews);
  if (previousState) {
    appendNotificationChanges(previousState, state);
    appendOutboxChanges(previousState, state);
  }
  notifyDemoStateChanged();
}

export async function makeModerationDecision(
  reportId: string,
  decision: ModerationDecision,
  note: string,
  adminId: string,
  photoIndex?: number,
): Promise<void> {
  await Promise.resolve();
  const previousState = getModerationState();
  persistModerationState(
    applyDecision(previousState, reportId, decision, note, adminId, photoIndex),
    previousState,
  );
}

export async function beginReportReview(reportId: string, adminId: string): Promise<void> {
  await Promise.resolve();
  persistModerationState(markReportUnderReview(getModerationState(), reportId, adminId));
}

export async function restoreListing(
  listingId: string,
  note: string,
  adminId: string,
): Promise<void> {
  await Promise.resolve();
  const previousState = getModerationState();
  const state = restoreHiddenListing(previousState, listingId, note, adminId);
  persistModerationState({
    ...state,
    reports: state.reports.filter((report) => !report.id.startsWith("restore-")),
  }, previousState);
}

export async function updateAccountStatus(
  userId: string,
  suspended: boolean,
  note: string,
  adminId: string,
): Promise<void> {
  await Promise.resolve();
  persistModerationState(applyAccountDecision(
    getModerationState(),
    userId,
    suspended ? "suspend_account" : "reactivate_account",
    note,
    adminId,
  ));
}

export async function getThreadsForUser(userId: string): Promise<MessageThread[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS)
    .filter((thread) => thread.studentId === userId || thread.ownerId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getThread(threadId: string): Promise<MessageThread | null> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS)
    .find((thread) => thread.id === threadId) ?? null;
}

export async function getThreadMessages(threadId: string): Promise<Message[]> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.messages, MESSAGES)
    .filter((message) => message.threadId === threadId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function getMessageById(messageId: string): Promise<Message | null> {
  await Promise.resolve();
  return loadCollection(DEMO_STORAGE_KEYS.messages, MESSAGES)
    .find((message) => message.id === messageId) ?? null;
}

export async function findOrCreateThread(
  studentId: string,
  listingId: string,
): Promise<MessageThread> {
  await Promise.resolve();
  const student = getDemoUsers().find((user) => user.id === studentId);
  const listing = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS)
    .find((item) => item.id === listingId && !item.hidden);
  if (!student || student.role !== "student" || student.suspended) {
    throw new Error("Only active students can message a listing owner.");
  }
  if (!listing) throw new Error("This listing is not available.");
  if (!canMessageListing(student, listing)) throw new Error("You cannot message your own listing.");
  const threads = loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS);
  const existing = findThreadForListing(threads, studentId, listingId);
  if (existing) return existing;
  const thread: MessageThread = {
    id: createId("thread"),
    listingId,
    studentId,
    ownerId: listing.ownerId,
    updatedAt: new Date().toISOString(),
    unreadFor: [],
  };
  persistCollection(DEMO_STORAGE_KEYS.threads, [...threads, thread]);
  incrementListingInsight(listingId, "inquiries");
  notifyDemoStateChanged();
  return thread;
}

export async function sendThreadMessage(
  threadId: string,
  senderId: string,
  body: string,
): Promise<Message> {
  await Promise.resolve();
  const text = body.trim();
  if (!text) throw new Error("Write a message before sending.");
  const threads = loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS);
  const thread = threads.find((item) => item.id === threadId);
  if (!thread || (thread.studentId !== senderId && thread.ownerId !== senderId)) {
    throw new Error("This conversation is not available to your account.");
  }
  const sender = getDemoUsers().find((user) => user.id === senderId);
  if (sender?.suspended) throw new Error("This account is suspended.");
  const recipientId = thread.studentId === senderId ? thread.ownerId : thread.studentId;
  const message: Message = {
    id: createId("message"),
    threadId,
    listingId: thread.listingId,
    senderId,
    recipientId,
    body: text,
    createdAt: new Date().toISOString(),
  };
  const previousState = getModerationState();
  persistCollection(DEMO_STORAGE_KEYS.messages, [
    ...loadCollection(DEMO_STORAGE_KEYS.messages, MESSAGES),
    message,
  ]);
  persistCollection(DEMO_STORAGE_KEYS.threads, threads.map((item) => item.id === threadId
    ? {
        ...item,
        updatedAt: message.createdAt,
        unreadFor: [...new Set([...item.unreadFor.filter((id) => id !== senderId), recipientId])],
      }
    : item));
  appendNotificationChanges(previousState, getModerationState());
  appendOutboxChanges(previousState, getModerationState());
  notifyDemoStateChanged();
  return message;
}

export async function markThreadRead(threadId: string, userId: string): Promise<void> {
  await Promise.resolve();
  const threads = loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS);
  const thread = threads.find((item) => item.id === threadId);
  if (!thread || (thread.studentId !== userId && thread.ownerId !== userId)) {
    throw new Error("This conversation is not available to your account.");
  }
  if (!thread.unreadFor.includes(userId)) return;
  persistCollection(DEMO_STORAGE_KEYS.threads, threads.map((item) =>
    item.id === threadId ? clearUnreadForUser(item, userId) : item));
  notifyDemoStateChanged();
}

export async function reportMessage(
  messageId: string,
  reporterId: string,
  reason: string,
  details: string,
): Promise<boolean> {
  await Promise.resolve();
  const message = loadCollection(DEMO_STORAGE_KEYS.messages, MESSAGES)
    .find((item) => item.id === messageId);
  if (!message) throw new Error("The message could not be found.");
  const reporter = getDemoUsers().find((user) => user.id === reporterId);
  const thread = loadCollection(DEMO_STORAGE_KEYS.threads, MESSAGE_THREADS)
    .find((item) => item.id === message.threadId);
  if (!reporter || reporter.suspended ||
      !thread || (thread.studentId !== reporterId && thread.ownerId !== reporterId)) {
    throw new Error("Only an active conversation participant can report this message.");
  }
  const reports = loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []);
  const duplicate = reports.some((report) =>
    report.kind === "message" && report.messageId === messageId && report.reporterId === reporterId);
  if (duplicate) return false;
  const report: Report = {
    id: createId("message-report"),
    targetType: "message",
    kind: "message",
    targetId: messageId,
    listingId: message.listingId,
    messageId,
    quotedMessage: message.body,
    reporterId,
    source: "user",
    reason: [reason],
    status: "open",
    details: details.trim(),
    createdAt: new Date().toISOString(),
  };
  persistCollection(DEMO_STORAGE_KEYS.reports, [...reports, report]);
  notifyDemoStateChanged();
  return true;
}

export async function getUserReport(
  targetType: Report["targetType"],
  targetId: string,
  reporterId: string,
): Promise<Report | null> {
  const reports = await getReports();
  return reports.find(
    (report) =>
      report.source === "user" &&
      report.targetType === targetType &&
      report.targetId === targetId &&
      report.reporterId === reporterId,
  ) ?? null;
}

export async function saveUserReport(
  targetType: Report["targetType"],
  targetId: string,
  listingId: string | undefined,
  reporterId: string,
  reason: string,
  details: string,
): Promise<boolean> {
  await Promise.resolve();
  const reporter = getDemoUsers().find((user) => user.id === reporterId);
  if (reporter?.role !== "student" || reporter.suspended) {
    throw new Error("Only students can submit reports.");
  }
  if (targetType === "user") {
    const targetUser = getDemoUsers().find((user) => user.id === targetId);
    if (!targetUser || targetUser.id === reporterId) throw new Error("This user cannot be reported.");
    if (!(USER_REPORT_REASONS as readonly string[]).includes(reason)) {
      throw new Error("Choose a valid reason for reporting this user.");
    }
  }
  const review = targetType === "review"
    ? loadCollection<Review>(DEMO_STORAGE_KEYS.reviews, REVIEWS)
      .find((item) => item.id === targetId && item.listingId === listingId && !item.hidden)
    : undefined;
  if (targetType === "review" && !review) throw new Error("This review is not available.");
  const reports = loadCollection<Report>(DEMO_STORAGE_KEYS.reports, []);
  const duplicate = reports.some(
    (report) =>
      report.source === "user" &&
      report.targetType === targetType &&
      report.targetId === targetId &&
      report.reporterId === reporterId,
  );
  if (duplicate) return false;
  const report: Report = {
    id: createId("user-report"),
    targetType,
    kind: targetType === "review" ? "review" : targetType === "user" ? "user" : undefined,
    targetId,
    listingId,
    reviewId: targetType === "review" ? targetId : undefined,
    quotedReview: review?.comment,
    reporterId,
    source: "user",
    reason: [reason],
    status: "open",
    details,
    createdAt: new Date().toISOString(),
  };
  persistCollection(DEMO_STORAGE_KEYS.reports, [...reports, report]);
  notifyDemoStateChanged();
  return true;
}

export async function saveReview(
  listingId: string,
  user: User,
  rating: number,
  comment: string,
): Promise<Review> {
  await Promise.resolve();
  const listing = await getListing(listingId);
  if (!listing) throw new Error("This listing is not available.");
  if (user.role !== "student") throw new Error("Only students can rate a place.");
  if (listing.ownerId === user.id) throw new Error("Owners cannot rate their own listings.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Choose a rating from 1 to 5 stars.");
  }
  const reviews = loadCollection(DEMO_STORAGE_KEYS.reviews, REVIEWS);
  const existingReview = reviews.find((item) => item.listingId === listingId && item.userId === user.id);
  const previousState = getModerationState();
  const review: Review = {
    id: createId("review"),
    listingId,
    userId: user.id,
    author: user.name,
    rating,
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };
  const updatedReviews = [
    ...reviews.filter((item) => !(item.listingId === listingId && item.userId === user.id)),
    review,
  ];
  const listings = loadCollection(DEMO_STORAGE_KEYS.listings, LISTINGS);
  const listingReviews = updatedReviews.filter((item) => item.listingId === listingId && !item.hidden);
  const updatedListing = {
    ...listing,
    rating: listingReviews.reduce((total, item) => total + item.rating, 0) / listingReviews.length,
    ratingCount: listingReviews.length,
  };
  persistCollection(DEMO_STORAGE_KEYS.reviews, updatedReviews);
  persistCollection(
    DEMO_STORAGE_KEYS.listings,
    listings.map((item) => item.id === listingId
      ? { ...updatedListing, photos: undefined, views: undefined, inquiries: undefined }
      : item),
  );
  if (!existingReview) appendNotificationChanges(previousState, getModerationState());
  notifyDemoStateChanged();
  return review;
}

export function getUserNotifications(userId: string): DemoNotification[] {
  return loadCollection<DemoNotification>(DEMO_STORAGE_KEYS.notifications, [])
    .filter((item) => item.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getUnreadNotificationCount(userId: string): number {
  return getUserNotifications(userId).filter((item) => !item.readAt).length;
}

export function markAllNotificationsAsRead(userId: string): void {
  const readAt = new Date().toISOString();
  const notifications = loadCollection<DemoNotification>(DEMO_STORAGE_KEYS.notifications, []);
  persistCollection(DEMO_STORAGE_KEYS.notifications, notifications.map((item) =>
    item.userId === userId && !item.readAt ? { ...item, readAt } : item));
  notifyDemoStateChanged();
}

export function queuePasswordResetEmail(email: string): void {
  const user = getDemoUserByEmail(email);
  if (!user) return;
  persistOutboxEntries([createPasswordResetEntry(user.email)]);
}

export function getOutboxEntries(): OutboxEntry[] {
  return loadCollection<OutboxEntry>(DEMO_STORAGE_KEYS.outbox, [])
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

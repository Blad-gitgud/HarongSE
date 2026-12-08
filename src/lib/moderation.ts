import type {
  Listing,
  Message,
  MessageThread,
  ModerationDecision,
  ModerationLog,
  Report,
  Review,
  RoommateListing,
  User,
} from "@/types";

export interface ModerationState {
  listings: Listing[];
  reports: Report[];
  users: User[];
  log: ModerationLog[];
  roommateListings?: RoommateListing[];
  messages?: Message[];
  threads?: MessageThread[];
  reviews?: Review[];
}

function createLog(
  action: ModerationDecision,
  targetType: ModerationLog["targetType"],
  targetId: string,
  note: string,
  adminId: string,
  listingId?: string,
): ModerationLog {
  return {
    id: `moderation-${globalThis.crypto?.randomUUID?.() ?? Date.now()}`,
    adminId,
    targetType,
    targetId,
    listingId,
    action,
    note,
    createdAt: new Date().toISOString(),
  };
}

export function applyDecision(
  state: ModerationState,
  reportId: string,
  decision: ModerationDecision,
  note: string,
  adminId: string,
  photoIndex?: number,
): ModerationState {
  if (!note.trim()) throw new Error("A moderation note is required.");
  const report = state.reports.find((item) => item.id === reportId);
  const listingId = report?.listingId ??
    (report?.targetType === "listing" ? report.targetId : undefined);
  const listing = listingId ? state.listings.find((item) => item.id === listingId) : undefined;

  if (decision === "remove_review") {
    if (!report || report.kind !== "review" || !state.reviews) {
      throw new Error("The reported review could not be found.");
    }
    const reviewId = report.reviewId ?? report.targetId;
    const review = state.reviews.find((item) => item.id === reviewId && !item.hidden);
    if (!review || !listing) throw new Error("The reported review could not be found.");
    const reviews = state.reviews.map((item) => item.id === review.id ? { ...item, hidden: true } : item);
    const visibleListingReviews = reviews.filter((item) => item.listingId === listing.id && !item.hidden);
    const rating = visibleListingReviews.length
      ? visibleListingReviews.reduce((total, item) => total + item.rating, 0) / visibleListingReviews.length
      : 0;
    return {
      ...state,
      reviews,
      listings: state.listings.map((item) => item.id === listing.id
        ? { ...item, rating, ratingCount: visibleListingReviews.length }
        : item),
      reports: state.reports.map((item) => item.id === reportId
        ? { ...item, status: "resolved" }
        : item),
      log: [...state.log, createLog("remove_review", "review", review.id, note.trim(), adminId, listing.id)],
    };
  }

  if (decision === "remove_photo") {
    if (!report || !listing) throw new Error("The reported listing could not be found.");
    if (!listing.photos?.length) throw new Error("There are no photos to remove.");
    if (photoIndex === undefined || !Number.isInteger(photoIndex) || photoIndex < 0 || photoIndex >= listing.photos.length) {
      throw new Error("Choose a photo to remove.");
    }
    return {
      ...state,
      listings: state.listings.map((item) => item.id === listing.id
        ? { ...item, photos: item.photos?.filter((_, index) => index !== photoIndex) }
        : item),
      reports: state.reports.map((item) => item.id === reportId
        ? { ...item, status: "resolved" }
        : item),
      log: [...state.log, createLog("remove_photo", "listing", listing.id, note.trim(), adminId, listing.id)],
    };
  }
  if (decision === "hide_listing" || decision === "restore_listing") {
    if (!listing) throw new Error("The reported listing could not be found.");
    const hidden = decision === "hide_listing";
    const nextListings = state.listings.map((item) => item.id === listing.id
      ? {
          ...item,
          hidden,
          hiddenReason: hidden ? note.trim() : undefined,
          hiddenAt: hidden ? new Date().toISOString() : undefined,
          moderatedHidden: hidden,
        }
      : item);
    return {
      ...state,
      listings: nextListings,
      reports: report
        ? state.reports.map((item) => item.id === reportId
            ? { ...item, status: hidden ? "resolved" : item.status }
            : item)
        : state.reports,
      log: [...state.log, createLog(decision, "listing", listing.id, note.trim(), adminId, listing.id)],
    };
  }

  if (decision === "suspend_account" || decision === "reactivate_account") {
    const ownerId = listing?.ownerId ??
      (report?.targetType === "user"
        ? report.targetId
        : report?.targetType === "message"
        ? state.listings.find((item) => item.id === report.listingId)?.ownerId
        : report?.targetType === "roommate"
          ? state.roommateListings?.find((item) => item.id === report.targetId)?.userId
          : undefined);
    if (!ownerId) throw new Error("The account associated with this report could not be found.");
    const suspended = decision === "suspend_account";
    return {
      ...state,
      users: state.users.map((user) => user.id === ownerId ? { ...user, suspended } : user),
      listings: state.listings.map((item) => item.ownerId === ownerId
        ? suspended
          ? { ...item, hidden: true, hiddenReason: note.trim(), hiddenAt: new Date().toISOString(), moderatedHidden: true }
          : item.moderatedHidden
            ? { ...item, hidden: false, hiddenReason: undefined, hiddenAt: undefined, moderatedHidden: false }
            : item
        : item),
      reports: report
        ? state.reports.map((item) => item.id === reportId
            ? { ...item, status: suspended ? "resolved" : item.status }
            : item)
        : state.reports,
      log: [...state.log, createLog(decision, "account", ownerId, note.trim(), adminId, listing?.id)],
    };
  }

  if (!report) throw new Error("The report could not be found.");
  if (decision !== "dismiss") throw new Error("This decision is not available for the selected report.");
  return {
    ...state,
    reports: state.reports.map((item) => item.id === reportId
      ? { ...item, status: "dismissed" }
      : item),
    log: [...state.log, createLog("dismiss", "report", reportId, note.trim(), adminId, listingId)],
  };
}

export function markReportUnderReview(
  state: ModerationState,
  reportId: string,
  adminId: string,
): ModerationState {
  const report = state.reports.find((item) => item.id === reportId);
  if (!report) throw new Error("The report could not be found.");
  if (report.status !== "open") return state;
  return {
    ...state,
    reports: state.reports.map((item) => item.id === reportId
      ? { ...item, status: "under_review" }
      : item),
    log: [...state.log, createLog("review", "report", reportId, "Opened report for review.", adminId, report.listingId)],
  };
}

export function restoreHiddenListing(
  state: ModerationState,
  listingId: string,
  note: string,
  adminId: string,
): ModerationState {
  const syntheticReport: Report = {
    id: `restore-${listingId}`,
    targetType: "listing",
    targetId: listingId,
    listingId,
    source: "system",
    reason: [],
    status: "resolved",
    details: "",
    createdAt: new Date().toISOString(),
  };
  return applyDecision(
    { ...state, reports: [...state.reports, syntheticReport] },
    syntheticReport.id,
    "restore_listing",
    note,
    adminId,
  );
}

export function applyAccountDecision(
  state: ModerationState,
  userId: string,
  decision: "suspend_account" | "reactivate_account",
  note: string,
  adminId: string,
): ModerationState {
  const accountReport: Report = {
    id: `account-${userId}`,
    targetType: "listing",
    targetId: state.listings.find((item) => item.ownerId === userId)?.id ?? "",
    listingId: state.listings.find((item) => item.ownerId === userId)?.id,
    source: "system",
    reason: [],
    status: "open",
    details: "",
    createdAt: new Date().toISOString(),
  };
  if (!state.users.some((user) => user.id === userId)) {
    throw new Error("The account could not be found.");
  }
  if (!accountReport.listingId) {
    if (!note.trim()) throw new Error("A moderation note is required.");
    const suspended = decision === "suspend_account";
    return {
      ...state,
      users: state.users.map((user) => user.id === userId ? { ...user, suspended } : user),
      log: [...state.log, createLog(decision, "account", userId, note.trim(), adminId)],
    };
  }
  const result = applyDecision(
    { ...state, reports: [...state.reports, accountReport] },
    accountReport.id,
    decision,
    note,
    adminId,
  );
  return { ...result, reports: state.reports };
}

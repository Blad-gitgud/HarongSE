"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getDemoUsers } from "@/lib/api";
import { USERS } from "@/data/demo";
import {
  loadCompareIds,
  loadRole,
  loadRecentlyViewedIds,
  loadSavedListingIds,
  loadUserId,
  resetDemoData,
  saveCompareIds,
  saveRole,
  saveRecentlyViewedIds,
  saveUserId,
  toggleSavedListing,
} from "@/lib/storage";
import type { User, UserRole } from "@/types";
import { useToast } from "@/components/ui";
import { updateRecentlyViewed } from "@/lib/recently-viewed";

interface AppStateValue {
  role: UserRole;
  user: User;
  compareIds: string[];
  savedIds: string[];
  recentlyViewedIds: string[];
  setRole: (role: UserRole) => void;
  setUser: (userId: string) => void;
  toggleCompare: (listingId: string) => void;
  toggleSaved: (listingId: string) => boolean;
  recordRecentlyViewed: (listingId: string) => void;
  clearRecentlyViewed: () => void;
  removeCompare: (listingId: string) => void;
  resetDemo: () => void;
}

const AppStateContext = createContext<AppStateValue | null>(null);
const EMPTY_COMPARE_IDS: string[] = [];
const DEFAULT_USER_BY_ROLE: Record<UserRole, string> = {
  student: "charlie",
  owner: "tim",
  admin: "ava",
};

const listeners = new Set<() => void>();
let revision = 0;
let usersSnapshotRevision = -1;
let usersSnapshot = USERS;

function subscribe(listener: () => void) {
  const handleChange = () => {
    revision += 1;
    listeners.forEach((notify) => notify());
  };
  listeners.add(listener);
  window.addEventListener("storage", handleChange);
  window.addEventListener("harong:storage", handleChange);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleChange);
    window.removeEventListener("harong:storage", handleChange);
  };
}

function notifyStorageChange() {
  revision += 1;
  listeners.forEach((listener) => listener());
}

function getRevision() {
  return revision;
}

function getUsersSnapshot() {
  if (usersSnapshotRevision !== revision) {
    usersSnapshot = getDemoUsers();
    usersSnapshotRevision = revision;
  }
  return usersSnapshot;
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const showToast = useToast();
  const role = useSyncExternalStore<UserRole>(subscribe, loadRole, () => "student");
  const savedUserId = useSyncExternalStore<string>(subscribe, loadUserId, () => "charlie");
  const compareIds = useSyncExternalStore<string[]>(subscribe, loadCompareIds, () => EMPTY_COMPARE_IDS);
  const getSavedIds = useCallback(() => loadSavedListingIds(savedUserId), [savedUserId]);
  const savedIds = useSyncExternalStore(subscribe, getSavedIds, () => EMPTY_COMPARE_IDS);
  const getRecentlyViewedIds = useCallback(() => loadRecentlyViewedIds(savedUserId), [savedUserId]);
  const recentlyViewedIds = useSyncExternalStore(subscribe, getRecentlyViewedIds, () => EMPTY_COMPARE_IDS);
  useSyncExternalStore(subscribe, getRevision, () => 0);
  const users = useSyncExternalStore(subscribe, getUsersSnapshot, () => USERS);

  const setRole = useCallback((nextRole: UserRole) => {
    const accounts = getDemoUsers().filter((sampleUser) => sampleUser.role === nextRole);
    const userId =
      accounts.find((sampleUser) => !sampleUser.suspended)?.id ??
      accounts[0]?.id ??
      DEFAULT_USER_BY_ROLE[nextRole];
    if (!saveRole(nextRole) || !saveUserId(userId)) {
      showToast("Could not save the selected demo role.");
      return;
    }
    notifyStorageChange();
  }, [showToast]);

  const setUser = useCallback((userId: string) => {
    const nextUser = getDemoUsers().find((sampleUser) => sampleUser.id === userId);
    if (!nextUser || nextUser.role !== loadRole()) {
      throw new Error("Choose a demo account that matches the selected role.");
    }
    if (!saveUserId(userId)) {
      showToast("Could not save the selected demo account.");
      return;
    }
    notifyStorageChange();
  }, [showToast]);

  const toggleCompare = useCallback((listingId: string) => {
    const current = loadCompareIds();
    if (current.includes(listingId)) {
      if (!saveCompareIds(current.filter((id) => id !== listingId))) {
        showToast("Could not save your compare selection.");
        return;
      }
      notifyStorageChange();
      return;
    }
    if (current.length >= 3) {
      showToast("You can compare up to 3 places at a time.");
      return;
    }
    if (!saveCompareIds([...current, listingId])) {
      showToast("Could not save your compare selection.");
      return;
    }
    notifyStorageChange();
  }, [showToast]);

  const removeCompare = useCallback((listingId: string) => {
    if (!saveCompareIds(loadCompareIds().filter((id) => id !== listingId))) {
      showToast("Could not save your compare selection.");
      return;
    }
    notifyStorageChange();
  }, [showToast]);

  const toggleSaved = useCallback((listingId: string) => {
    if (loadRole() !== "student") {
      showToast("Saved listings are available to student accounts.");
      return false;
    }
    if (!toggleSavedListing(loadUserId(), listingId)) {
      showToast("Could not save your listing selection.");
      return false;
    }
    notifyStorageChange();
    return true;
  }, [showToast]);

  const recordRecentlyViewed = useCallback((listingId: string) => {
    if (loadRole() !== "student") return;
    const userId = loadUserId();
    const next = updateRecentlyViewed(loadRecentlyViewedIds(userId), listingId);
    if (!saveRecentlyViewedIds(userId, next)) {
      showToast("Could not save your recently viewed listings.");
      return;
    }
    notifyStorageChange();
  }, [showToast]);

  const clearRecentlyViewed = useCallback(() => {
    if (!saveRecentlyViewedIds(loadUserId(), [])) {
      showToast("Could not clear recently viewed listings.");
      return;
    }
    notifyStorageChange();
  }, [showToast]);

  const resetDemo = useCallback(() => {
    if (!resetDemoData()) {
      showToast("Could not reset the demo data.");
      return;
    }
    notifyStorageChange();
    showToast("Demo data reset to the sample defaults.");
  }, [showToast]);

  const user =
    users.find((sampleUser) => sampleUser.id === savedUserId && sampleUser.role === role) ??
    users.find((sampleUser) => sampleUser.id === DEFAULT_USER_BY_ROLE[role]) ??
    users[0];
  const value = useMemo(
    () => ({
      role,
      user,
      compareIds,
      savedIds,
      recentlyViewedIds,
      setRole,
      setUser,
      toggleCompare,
      toggleSaved,
      recordRecentlyViewed,
      clearRecentlyViewed,
      removeCompare,
      resetDemo,
    }),
    [
      role,
      user,
      compareIds,
      savedIds,
      recentlyViewedIds,
      setRole,
      setUser,
      toggleCompare,
      toggleSaved,
      recordRecentlyViewed,
      clearRecentlyViewed,
      removeCompare,
      resetDemo,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error("useAppState must be used inside AppStateProvider.");
  return context;
}

export const LOCKOUT_FAILURE_LIMIT = 5;
export const LOCKOUT_WINDOW_MS = 10 * 60 * 1000;
export const LOCKOUT_DURATION_MS = 5 * 60 * 1000;

export interface LockoutState {
  failures: number[];
  lockedUntil: number | null;
}

export interface LockoutStatus {
  locked: boolean;
  remainingMs: number;
  failures: number;
}

export const EMPTY_LOCKOUT_STATE: LockoutState = {
  failures: [],
  lockedUntil: null,
};

function recentFailures(state: LockoutState, now: number): number[] {
  return state.failures.filter((time) => time <= now && now - time < LOCKOUT_WINDOW_MS);
}

export function getLockoutStatus(state: LockoutState, now: number): LockoutStatus {
  const failures = recentFailures(state, now);
  const remainingMs = state.lockedUntil && state.lockedUntil > now
    ? state.lockedUntil - now
    : 0;
  return { locked: remainingMs > 0, remainingMs, failures: failures.length };
}

export function recordLockoutFailure(state: LockoutState, now: number): LockoutState {
  if (getLockoutStatus(state, now).locked) return state;
  const failures = [...recentFailures(state, now), now];
  return {
    failures,
    lockedUntil: failures.length >= LOCKOUT_FAILURE_LIMIT
      ? now + LOCKOUT_DURATION_MS
      : null,
  };
}

export function resetLockoutOnSuccess(): LockoutState {
  return { ...EMPTY_LOCKOUT_STATE, failures: [] };
}

export function formatLockoutCountdown(remainingMs: number): string {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

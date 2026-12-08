import { describe, expect, it } from "vitest";
import {
  EMPTY_LOCKOUT_STATE,
  LOCKOUT_DURATION_MS,
  LOCKOUT_FAILURE_LIMIT,
  LOCKOUT_WINDOW_MS,
  formatLockoutCountdown,
  getLockoutStatus,
  recordLockoutFailure,
  resetLockoutOnSuccess,
} from "./lockout";

describe("login lockout", () => {
  it("locks on the fifth failure within the rolling ten-minute window", () => {
    let state = EMPTY_LOCKOUT_STATE;
    for (let attempt = 0; attempt < LOCKOUT_FAILURE_LIMIT; attempt += 1) {
      state = recordLockoutFailure(state, 1_000 + attempt * 1_000);
    }

    expect(getLockoutStatus(state, 5_000)).toMatchObject({
      locked: true,
      remainingMs: LOCKOUT_DURATION_MS,
      failures: LOCKOUT_FAILURE_LIMIT,
    });
  });

  it("does not count failures outside the ten-minute window", () => {
    let state = EMPTY_LOCKOUT_STATE;
    for (let attempt = 0; attempt < LOCKOUT_FAILURE_LIMIT - 1; attempt += 1) {
      state = recordLockoutFailure(state, 0);
    }

    state = recordLockoutFailure(state, LOCKOUT_WINDOW_MS);
    expect(getLockoutStatus(state, LOCKOUT_WINDOW_MS)).toMatchObject({
      locked: false,
      failures: 1,
    });
  });

  it("unlocks at expiry and resets after successful login", () => {
    let state = EMPTY_LOCKOUT_STATE;
    for (let attempt = 0; attempt < LOCKOUT_FAILURE_LIMIT; attempt += 1) {
      state = recordLockoutFailure(state, attempt);
    }
    expect(getLockoutStatus(state, state.lockedUntil!)).toMatchObject({ locked: false });
    expect(resetLockoutOnSuccess()).toEqual(EMPTY_LOCKOUT_STATE);
  });

  it("formats a user-facing countdown", () => {
    expect(formatLockoutCountdown(271_000)).toBe("4:31");
  });
});

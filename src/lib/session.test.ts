import { describe, expect, it } from "vitest";
import {
  DEFAULT_SESSION_TIMEOUT_SECONDS,
  getSessionTimeoutStatus,
} from "./session";

describe("session inactivity timer", () => {
  it("warns one minute before expiry", () => {
    const lastActivity = 10_000;
    expect(getSessionTimeoutStatus(
      lastActivity,
      lastActivity + (DEFAULT_SESSION_TIMEOUT_SECONDS - 60) * 1000,
    )).toMatchObject({ phase: "warning", remainingMs: 60_000 });
  });

  it("expires at the configured inactivity limit", () => {
    expect(getSessionTimeoutStatus(1_000, 31_000, 30)).toMatchObject({
      phase: "expired",
      remainingMs: 0,
    });
  });

  it("starts a fresh active interval after activity", () => {
    expect(getSessionTimeoutStatus(60_000, 60_001, DEFAULT_SESSION_TIMEOUT_SECONDS)).toMatchObject({
      phase: "active",
      remainingMs: (DEFAULT_SESSION_TIMEOUT_SECONDS * 1000) - 1,
    });
  });
});

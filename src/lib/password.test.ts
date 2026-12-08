import { describe, expect, it } from "vitest";
import { getPasswordStrength } from "./password";

describe("password rules", () => {
  it("requires eight characters, a letter, and a number", () => {
    expect(getPasswordStrength("room1234")).toMatchObject({
      hasMinimumLength: true,
      hasLetter: true,
      hasNumber: true,
      score: 3,
      valid: true,
    });
  });

  it("reports each missing rule and rejects short or character-only passwords", () => {
    expect(getPasswordStrength("short1")).toMatchObject({
      hasMinimumLength: false,
      hasLetter: true,
      hasNumber: true,
      valid: false,
    });
    expect(getPasswordStrength("longpassword")).toMatchObject({
      hasMinimumLength: true,
      hasLetter: true,
      hasNumber: false,
      valid: false,
    });
    expect(getPasswordStrength("12345678")).toMatchObject({
      hasMinimumLength: true,
      hasLetter: false,
      hasNumber: true,
      valid: false,
    });
  });
});

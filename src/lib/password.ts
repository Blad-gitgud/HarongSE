export interface PasswordStrength {
  hasMinimumLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  score: number;
  valid: boolean;
}

export function getPasswordStrength(password: string): PasswordStrength {
  const hasMinimumLength = password.length >= 8;
  const hasLetter = /[a-z]/i.test(password);
  const hasNumber = /\d/.test(password);
  const score = Number(hasMinimumLength) + Number(hasLetter) + Number(hasNumber);
  return {
    hasMinimumLength,
    hasLetter,
    hasNumber,
    score,
    valid: hasMinimumLength && hasLetter && hasNumber,
  };
}

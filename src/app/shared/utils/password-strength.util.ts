export type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong';

export interface PasswordStrengthResult {
  level: PasswordStrengthLevel;
  /** Filled segments for a 3-bar meter (0–3). */
  meter: number;
}

/**
 * Heuristic strength: length + character-class diversity (lower, upper, digit, symbol).
 */
export function getPasswordStrength(password: string): PasswordStrengthResult {
  if (password.length === 0) {
    return { level: 'empty', meter: 0 };
  }

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const classes = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  const len = password.length;

  if (len < 8 || classes <= 1) {
    return { level: 'weak', meter: 1 };
  }

  if (classes >= 4 || (classes === 3 && len >= 12)) {
    return { level: 'strong', meter: 3 };
  }

  return { level: 'medium', meter: 2 };
}

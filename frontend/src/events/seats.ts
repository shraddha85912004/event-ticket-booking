export const MAX_SEATS = 1_000_000;

const INTEGER_PATTERN = /^-?\d+$/;

/**
 * Validates a whole-number seat count string within [1, max].
 * Returns a field error message or null when valid.
 */
export function validateSeatCount(text: string, max: number, tooManyMessage: string): string | null {
  const trimmed = text.trim();
  if (!INTEGER_PATTERN.test(trimmed)) return 'Enter a whole number of seats';

  const count = Number(trimmed);
  if (count < 1) return 'Add at least 1 seat';
  if (count > max) return tooManyMessage;
  return null;
}

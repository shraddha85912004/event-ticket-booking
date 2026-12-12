const RUPEES_PATTERN = /^\d+(\.\d{1,2})?$/;

/**
 * Parses a non-negative rupee string (up to 2 decimal places) into exact integer paise
 * without floating-point arithmetic. Returns null for invalid input.
 */
export function parseRupees(text: string): number | null {
  const value = text.trim();
  if (!RUPEES_PATTERN.test(value)) return null;

  const [rupeesPart, paisePart = ''] = value.split('.');
  const rupees = Number(rupeesPart);
  const paise = Number(paisePart.padEnd(2, '0'));
  return rupees * 100 + paise;
}

/** Formats integer paise into plain input text in rupees ("499", "499.50", "0.05"). */
export function paiseToRupeesText(paise: number): string {
  const whole = Math.floor(paise / 100);
  const remainder = paise % 100;
  if (remainder === 0) return String(whole);
  return `${whole}.${String(remainder).padStart(2, '0')}`;
}

const rupeesWhole = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const rupeesWithPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

/** Formats an amount in paise as rupees: 49900 -> "₹499", 49950 -> "₹499.50". */
export function formatPrice(paise: number): string {
  const formatter = paise % 100 === 0 ? rupeesWhole : rupeesWithPaise;
  return formatter.format(paise / 100);
}

/** Formats a whole count using Indian digit grouping (e.g. 1000000 -> "10,00,000"). */
export function formatCount(count: number): string {
  return count.toLocaleString('en-IN');
}

/** Formats an ISO date-time; omits timeZone in UI to use browser local time. */
export function formatDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  }).format(date);
}

import { formatCount, formatDateTime, formatPrice } from '../../utils/format';

describe('formatPrice', () => {
  it.each([
    [0, '₹0'],
    [5, '₹0.05'],
    [49_900, '₹499'],
    [49_950, '₹499.50'],
    [149_900, '₹1,499'],
    [10_000_000, '₹1,00,000'],
    [2_140_000_000, '₹2,14,00,000'],
  ])('formats %i paise as %s', (paise, expected) => {
    expect(formatPrice(paise)).toBe(expected);
  });
});

describe('formatDateTime', () => {
  const iso = '2027-01-15T12:30:00.000Z';

  it('shows the date and time in the requested time zone', () => {
    const text = formatDateTime(iso, 'Asia/Kolkata');

    expect(text).toContain('Fri');
    expect(text).toContain('15 Jan 2027');
    expect(text).toMatch(/6:00\s?pm/i);
  });

  it('moves to the next day when the time zone crosses midnight', () => {
    const text = formatDateTime('2027-01-15T20:00:00.000Z', 'Asia/Kolkata');

    expect(text).toContain('16 Jan 2027');
    expect(text).toMatch(/1:30\s?am/i);
  });

  it('uses the given time zone, not a fixed one', () => {
    const text = formatDateTime(iso, 'UTC');

    expect(text).toContain('15 Jan 2027');
    expect(text).toMatch(/12:30\s?pm/i);
  });

  it('does not throw on an invalid date', () => {
    expect(formatDateTime('not a date')).toBe('Invalid date');
  });
});

describe('formatCount', () => {
  it.each([
    [0, '0'],
    [75, '75'],
    [1_000, '1,000'],
    [1_000_000, '10,00,000'],
  ])('formats %i as %s', (count, expected) => {
    expect(formatCount(count)).toBe(expected);
  });
});

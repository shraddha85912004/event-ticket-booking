import {
  emptyFilters,
  EventFilters,
  hasActiveFilters,
  toSearchParams,
  validateFilters,
} from '../../events/filters';

const filters = (overrides: Partial<EventFilters> = {}): EventFilters => ({
  ...emptyFilters,
  ...overrides,
});

describe('hasActiveFilters', () => {
  it('is false when everything is empty or only whitespace', () => {
    expect(hasActiveFilters(emptyFilters)).toBe(false);
    expect(hasActiveFilters(filters({ name: '   ', venue: ' ' }))).toBe(false);
  });

  it.each([
    ['name', { name: 'rock' }],
    ['venue', { venue: 'arena' }],
    ['category', { category: 'concert' }],
    ['fromDate', { fromDate: '2027-01-15' }],
    ['toDate', { toDate: '2027-01-20' }],
    ['minPrice', { minPrice: '0' }],
    ['maxPrice', { maxPrice: '500' }],
  ])('is true when %s is set', (_field, overrides) => {
    expect(hasActiveFilters(filters(overrides))).toBe(true);
  });
});

describe('validateFilters', () => {
  it('accepts empty and well-formed filters', () => {
    expect(validateFilters(emptyFilters)).toEqual({});
    expect(
      validateFilters(
        filters({ fromDate: '2027-01-15', toDate: '2027-01-15', minPrice: '100', maxPrice: '100' }),
      ),
    ).toEqual({});
  });

  it.each(['0', '499', '499.5', '499.50'])('accepts the price %s', (price) => {
    expect(validateFilters(filters({ minPrice: price, maxPrice: price }))).toEqual({});
  });

  it.each(['abc', '-5', '1e3', '12.345', '1,000', '.5', '10000000'])(
    'rejects the price "%s" on both price fields',
    (price) => {
      const message = 'Enter an amount in rupees, like 499 or 499.50';

      expect(validateFilters(filters({ minPrice: price, maxPrice: price }))).toEqual({
        minPrice: message,
        maxPrice: message,
      });
    },
  );

  it('rejects a minimum price above the maximum', () => {
    expect(validateFilters(filters({ minPrice: '500', maxPrice: '100' }))).toEqual({
      minPrice: 'Minimum price must not exceed maximum price',
    });
  });

  it('rejects an end date before the start date', () => {
    expect(validateFilters(filters({ fromDate: '2027-01-20', toDate: '2027-01-15' }))).toEqual({
      toDate: 'End date must not be before start date',
    });
  });
});

describe('toSearchParams', () => {
  it('returns no params for empty filters', () => {
    expect(toSearchParams(emptyFilters)).toEqual({});
  });

  it('trims the text filters and skips blank ones', () => {
    expect(toSearchParams(filters({ name: ' rock ', venue: '   ', category: 'concert' }))).toEqual({
      name: 'rock',
      category: 'concert',
    });
  });

  it('converts rupees to paise, keeping a minimum of 0', () => {
    expect(toSearchParams(filters({ minPrice: '0', maxPrice: '499.5' }))).toEqual({
      minPrice: 0,
      maxPrice: 49_950,
    });
  });

  it('covers the whole local days from the start date to the end date', () => {
    const params = toSearchParams(filters({ fromDate: '2027-01-15', toDate: '2027-01-20' }));

    expect(params.from).toBe(new Date(2027, 0, 15, 0, 0, 0, 0).toISOString());
    expect(params.to).toBe(new Date(2027, 0, 20, 23, 59, 59, 999).toISOString());
  });

  it('supports a start date without an end date and the other way round', () => {
    expect(toSearchParams(filters({ fromDate: '2027-01-15' }))).toEqual({
      from: new Date(2027, 0, 15, 0, 0, 0, 0).toISOString(),
    });
    expect(toSearchParams(filters({ toDate: '2027-01-20' }))).toEqual({
      to: new Date(2027, 0, 20, 23, 59, 59, 999).toISOString(),
    });
  });
});

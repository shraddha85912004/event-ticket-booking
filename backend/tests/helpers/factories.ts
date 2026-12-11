export const validRegistration = (overrides: Record<string, unknown> = {}) => ({
  name: 'Alice',
  email: 'alice@example.com',
  password: 'Password123',
  ...overrides,
});

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const validEventInput = (overrides: Record<string, unknown> = {}) => ({
  code: 'CONF-2027',
  name: 'Eventora Tech Conference',
  venue: 'Bangalore International Centre',
  category: 'conference',
  startsAt: new Date(Date.now() + THIRTY_DAYS_MS).toISOString(),
  price: 49900, // paise, i.e. ₹499
  seatsAvailable: 100,
  ...overrides,
});

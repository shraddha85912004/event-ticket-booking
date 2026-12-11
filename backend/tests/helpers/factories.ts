export const validRegistration = (overrides: Record<string, unknown> = {}) => ({
  name: 'Alice',
  email: 'alice@example.com',
  password: 'Password123',
  ...overrides,
});

import { getRedirectTarget } from '../../auth/redirect';

describe('getRedirectTarget', () => {
  it('returns the path the user came from', () => {
    expect(getRedirectTarget({ from: { pathname: '/bookings' } })).toBe('/bookings');
  });

  it.each([
    ['no state', null],
    ['state without from', {}],
    ['a non-string path', { from: { pathname: 42 } }],
    ['a path that is not local', { from: { pathname: 'https://evil.example' } }],
    ['a protocol-relative path', { from: { pathname: '//evil.example' } }],
  ])('falls back to the home page for %s', (_label, state) => {
    expect(getRedirectTarget(state)).toBe('/');
  });
});

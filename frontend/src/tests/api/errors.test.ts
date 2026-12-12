import { AxiosError, AxiosResponse } from 'axios';
import {
  DEFAULT_ERROR_MESSAGE,
  getErrorMessage,
  NETWORK_ERROR_MESSAGE,
} from '../../api/errors';

const failedRequest = (status: number, data: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, null, {
    status,
    data,
  } as AxiosResponse);

describe('getErrorMessage', () => {
  it("returns the backend's error message", () => {
    const error = failedRequest(409, { error: 'An event with code "CONF-1" already exists' });

    expect(getErrorMessage(error)).toBe('An event with code "CONF-1" already exists');
  });

  it('reports a connection problem when the server cannot be reached', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK');

    expect(getErrorMessage(error)).toBe(NETWORK_ERROR_MESSAGE);
  });

  it.each([
    ['an HTML error page', '<html>Bad gateway</html>'],
    ['an empty body', undefined],
    ['a body without an error field', { message: 'nope' }],
    ['a non-string error field', { error: { code: 1 } }],
    ['a blank error message', { error: '   ' }],
  ])('falls back for %s', (_label, data) => {
    expect(getErrorMessage(failedRequest(502, data))).toBe(DEFAULT_ERROR_MESSAGE);
  });

  it('uses a custom fallback when one is given', () => {
    const error = failedRequest(500, undefined);

    expect(getErrorMessage(error, 'Could not load events')).toBe('Could not load events');
  });

  it('never leaks the message of an unexpected exception', () => {
    expect(getErrorMessage(new Error('TypeError: x is undefined'))).toBe(DEFAULT_ERROR_MESSAGE);
    expect(getErrorMessage('boom')).toBe(DEFAULT_ERROR_MESSAGE);
    expect(getErrorMessage(undefined)).toBe(DEFAULT_ERROR_MESSAGE);
  });
});

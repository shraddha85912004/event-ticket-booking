import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../../src/errors/AppError';
import { authenticate } from '../../../src/middleware/authenticate';
import { signToken } from '../../../src/utils/token';

const SECRET = process.env.JWT_SECRET!;
const userPayload = { userId: 'user-1', role: 'USER' as const };
const nowInSeconds = () => Math.floor(Date.now() / 1000);

type RequestWithUser = Request & { user?: { userId: string; role: string } };

function makeRequest(authorization?: string): RequestWithUser {
  const headers = authorization === undefined ? {} : { authorization };
  return { headers } as unknown as RequestWithUser;
}

function runAuthenticate(req: Request) {
  const next = jest.fn();
  authenticate(req, {} as Response, next);
  return next;
}

function expectRejected(req: RequestWithUser, next: jest.Mock) {
  expect(next).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  expect(req.user).toBeUndefined();
}

describe('authenticate', () => {
  describe('with a valid token', () => {
    it('calls next() without an error and attaches userId and role to the request', () => {
      const req = makeRequest(`Bearer ${signToken(userPayload)}`);

      const next = runAuthenticate(req);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalledWith();
      expect(req.user).toMatchObject(userPayload);
    });

    it('carries the ADMIN role through from the token', () => {
      const req = makeRequest(`Bearer ${signToken({ userId: 'admin-1', role: 'ADMIN' })}`);

      runAuthenticate(req);

      expect(req.user).toMatchObject({ userId: 'admin-1', role: 'ADMIN' });
    });

    it('accepts the Bearer scheme in any letter case', () => {
      const req = makeRequest(`bearer ${signToken(userPayload)}`);

      const next = runAuthenticate(req);

      expect(next).toHaveBeenCalledWith();
      expect(req.user).toMatchObject(userPayload);
    });
  });

  describe('with a missing or malformed Authorization header', () => {
    const token = signToken(userPayload);

    it.each([
      ['no Authorization header', undefined],
      ['an empty Authorization header', ''],
      ['a non-Bearer scheme', 'Basic dXNlcjpwYXNz'],
      ['a token without the Bearer scheme', token],
      ['the Bearer scheme with no token', 'Bearer'],
      ['the Bearer scheme with an empty token', 'Bearer '],
      ['extra content after the token', `Bearer ${token} extra`],
    ])('rejects %s with UnauthorizedError', (_label, header) => {
      const req = makeRequest(header);

      expectRejected(req, runAuthenticate(req));
    });
  });

  describe('with an invalid token', () => {
    it.each([
      ['a malformed token', 'not.a.jwt'],
      ['a token signed with a different secret', jwt.sign(userPayload, 'some-other-secret')],
      ['an expired token', jwt.sign({ ...userPayload, exp: nowInSeconds() - 60 }, SECRET)],
      ['an unsigned token (alg "none")', jwt.sign(userPayload, '', { algorithm: 'none' })],
      ['a token with no userId claim', jwt.sign({ role: 'USER' }, SECRET)],
      ['a token with no role claim', jwt.sign({ userId: 'user-1' }, SECRET)],
      ['a token with an unknown role', jwt.sign({ userId: 'user-1', role: 'SUPERUSER' }, SECRET)],
    ])('rejects %s with UnauthorizedError', (_label, token) => {
      const req = makeRequest(`Bearer ${token}`);

      expectRejected(req, runAuthenticate(req));
    });
  });
});

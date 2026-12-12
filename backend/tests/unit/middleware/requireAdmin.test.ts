import { Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../../src/errors/AppError';
import { requireAdmin } from '../../../src/middleware/requireAdmin';

function makeRequest(user?: { userId: string; role: 'USER' | 'ADMIN' }): Request {
  return { user } as unknown as Request;
}

function runRequireAdmin(req: Request) {
  const next = jest.fn();
  requireAdmin(req, {} as Response, next);
  return next;
}

describe('requireAdmin', () => {
  it('lets an ADMIN through', () => {
    const next = runRequireAdmin(makeRequest({ userId: 'admin-1', role: 'ADMIN' }));

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects a regular USER with ForbiddenError', () => {
    const next = runRequireAdmin(makeRequest({ userId: 'user-1', role: 'USER' }));

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });

  it('rejects a request that was never authenticated with UnauthorizedError', () => {
    const next = runRequireAdmin(makeRequest(undefined));

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });
});

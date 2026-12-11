import { Role } from '@prisma/client';
import { prisma } from '../../src/db/prisma';
import { signToken } from '../../src/utils/token';

/** Inserts a user directly in the test database and returns a valid JWT for it. */
export async function createUserWithToken(
  role: Role = Role.USER,
  email = `${role.toLowerCase()}@example.com`,
) {
  const user = await prisma.user.create({
    data: {
      name: `Test ${role}`,
      email,
      passwordHash: 'not-a-real-hash',
      role,
    },
  });
  return { user, token: signToken({ userId: user.id, role: user.role }) };
}

export const bearer = (token: string) => `Bearer ${token}`;

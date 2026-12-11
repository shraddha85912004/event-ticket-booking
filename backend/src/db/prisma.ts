import { PrismaClient } from '@prisma/client';

/** Shared Prisma client instance for repositories and transactions. */
export const prisma = new PrismaClient();

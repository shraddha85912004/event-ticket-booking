import { Prisma } from '@prisma/client';
import { prisma } from './prisma';

/**
 * Runs work inside a single transaction with generous timeouts so concurrent SQLite
 * writes queue cleanly instead of timing out under load.
 */
export function runInTransaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(work, { maxWait: 10_000, timeout: 10_000 });
}

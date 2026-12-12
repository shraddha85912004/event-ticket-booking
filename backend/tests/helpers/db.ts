import { execSync } from 'node:child_process';
import { prisma } from '../../src/db/prisma';

let schemaSynced = false;

/** Ensures the isolated SQLite test database matches the current Prisma schema. */
export async function ensureTestDb(): Promise<void> {
  if (!schemaSynced) {
    execSync('npx prisma db push --skip-generate', {
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
      stdio: 'ignore',
    });
    schemaSynced = true;
  }
}

/** Clears all records from test tables in foreign-key safe order. */
export async function resetDatabase(): Promise<void> {
  await ensureTestDb();
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

/** Closes the shared Prisma connection after test suites finish. */
export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}

import { Prisma } from '@prisma/client';
import { prisma } from '../../src/db/prisma';
import type { Clock } from '../../src/utils/clock';

export const FIXED_NOW = new Date('2027-01-15T10:00:00.000Z');
export const fixedClock: Clock = { now: () => FIXED_NOW };

export const daysFromNow = (days: number) =>
  new Date(FIXED_NOW.getTime() + days * 24 * 60 * 60 * 1000);

let sequence = 0;

/** Inserts an event directly into the DB so tests can set up past or sold-out states. */
export function seedEvent(overrides: Partial<Prisma.EventUncheckedCreateInput> = {}) {
  sequence += 1;
  return prisma.event.create({
    data: {
      code: `EVT-${sequence}`,
      name: 'Sample Event',
      venue: 'Sample Venue',
      category: 'concert',
      startsAt: daysFromNow(7),
      price: 50_000,
      seatsAvailable: 100,
      ...overrides,
    },
  });
}

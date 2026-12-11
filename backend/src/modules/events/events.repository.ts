import { Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';

type Db = Prisma.TransactionClient;

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export const eventRepository = {
  create: (data: Prisma.EventCreateInput) => prisma.event.create({ data }),

  findById: (id: string, db: Db = prisma) => db.event.findUnique({ where: { id } }),

  findByIdOrThrow: (id: string, db: Db = prisma) => db.event.findUniqueOrThrow({ where: { id } }),

  /** Events that start strictly after `now`, narrowed by the optional filters, soonest first. */
  findUpcoming: (now: Date, filters: EventFilters = {}) =>
    prisma.event.findMany({
      where: {
        // gt + gte + lte combine as AND so upcoming constraint always applies.
        startsAt: { gt: now, gte: filters.from, lte: filters.to },
        name: filters.name ? { contains: filters.name } : undefined,
        venue: filters.venue ? { contains: filters.venue } : undefined,
        category: filters.category,
        price: { gte: filters.minPrice, lte: filters.maxPrice },
      },
      orderBy: { startsAt: 'asc' },
    }),

  update: (id: string, data: Prisma.EventUpdateInput) =>
    prisma.event.update({ where: { id }, data }),

  delete: (id: string) => prisma.event.delete({ where: { id } }),

  /** Atomically reserves seats only if event hasn't started and enough seats remain. */
  reserveSeats: async (id: string, tickets: number, now: Date, db: Db = prisma) => {
    const { count } = await db.event.updateMany({
      where: { id, startsAt: { gt: now }, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    return count === 1;
  },

  /** Atomically increments seats only if total stays within `maxSeats`. */
  addSeatsWithinCapacity: async (id: string, seats: number, maxSeats: number, db: Db = prisma) => {
    const { count } = await db.event.updateMany({
      where: { id, seatsAvailable: { lte: maxSeats - seats } },
      data: { seatsAvailable: { increment: seats } },
    });
    return count === 1;
  },

  /** Returns cancelled tickets back to the event's available seats. */
  releaseSeats: (id: string, tickets: number, db: Db = prisma) =>
    db.event.update({
      where: { id },
      data: { seatsAvailable: { increment: tickets } },
    }),
};

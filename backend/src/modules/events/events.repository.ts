import { Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';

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
};

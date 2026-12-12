import { BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';

type Db = Prisma.TransactionClient;

export const bookingRepository = {
  create: (data: Prisma.BookingUncheckedCreateInput, db: Db = prisma) =>
    db.booking.create({ data }),

  findById: (id: string, db: Db = prisma) => db.booking.findUnique({ where: { id } }),

  /** Returns a user's bookings newest first, including the event summary for My Bookings. */
  findByUser: (userId: string, db: Db = prisma) =>
    db.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      include: {
        event: {
          select: {
            id: true,
            code: true,
            name: true,
            venue: true,
            category: true,
            startsAt: true,
            price: true,
            imageUrl: true,
          },
        },
      },
    }),

  /** Atomically flips CONFIRMED -> CANCELLED only for the owner while the event has not started. */
  cancelConfirmed: async (id: string, userId: string, now: Date, db: Db = prisma) => {
    const { count } = await db.booking.updateMany({
      where: {
        id,
        userId,
        status: BookingStatus.CONFIRMED,
        event: { startsAt: { gt: now } },
      },
      data: { status: BookingStatus.CANCELLED },
    });
    return count === 1;
  },
};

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
          },
        },
      },
    }),
};

import { Prisma } from '@prisma/client';
import { runInTransaction } from '../../db/transaction';
import { ConflictError, NotFoundError } from '../../errors/AppError';
import type { Clock } from '../../utils/clock';
import { EventFilters, eventRepository } from './events.repository';
import { CreateEventInput, MAX_SEATS, UpdateEventInput } from './events.schema';

export interface EventServiceDeps {
  clock: Clock;
}

const isPrismaError = (error: unknown, code: string): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

export function createEventService(deps: EventServiceDeps) {
  return {
    async createEvent(input: CreateEventInput) {
      try {
        // Rely on the DB unique constraint instead of check-then-insert to avoid race conditions.
        return await eventRepository.create(input);
      } catch (error) {
        if (isPrismaError(error, 'P2002')) {
          throw new ConflictError(`An event with code "${input.code}" already exists`);
        }
        throw error;
      }
    },

    /** All events that haven't started yet, soonest first. */
    listUpcomingEvents() {
      return eventRepository.findUpcoming(deps.clock.now());
    },

    /** Upcoming events matching every provided filter. */
    searchUpcomingEvents(filters: EventFilters) {
      return eventRepository.findUpcoming(deps.clock.now(), filters);
    },

    async updateEvent(id: string, input: UpdateEventInput) {
      try {
        // Atomic update: DB unique index prevents duplicate codes across other rows while keeping own code.
        return await eventRepository.update(id, input);
      } catch (error) {
        if (isPrismaError(error, 'P2025')) throw new NotFoundError('Event not found');
        if (isPrismaError(error, 'P2002')) {
          throw new ConflictError(`An event with code "${input.code}" already exists`);
        }
        throw error;
      }
    },

    async deleteEvent(id: string) {
      try {
        await eventRepository.delete(id);
      } catch (error) {
        if (isPrismaError(error, 'P2025')) throw new NotFoundError('Event not found');
        // Restrict foreign key blocks deleting events that have any booking history.
        if (isPrismaError(error, 'P2003')) {
          throw new ConflictError('Cannot delete an event that has bookings');
        }
        throw error;
      }
    },

    async addSeats(id: string, seats: number) {
      return runInTransaction(async (tx) => {
        const added = await eventRepository.addSeatsWithinCapacity(id, seats, MAX_SEATS, tx);
        const event = await eventRepository.findById(id, tx);

        if (!event) throw new NotFoundError('Event not found');
        if (!added) throw new ConflictError(`An event cannot have more than ${MAX_SEATS} seats`);
        return event;
      });
    },
  };
}

export type EventService = ReturnType<typeof createEventService>;

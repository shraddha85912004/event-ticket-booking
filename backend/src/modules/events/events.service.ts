import { Prisma } from '@prisma/client';
import { ConflictError } from '../../errors/AppError';
import type { Clock } from '../../utils/clock';
import { EventFilters, eventRepository } from './events.repository';
import { CreateEventInput } from './events.schema';

export interface EventServiceDeps {
  clock: Clock;
}

export function createEventService(deps: EventServiceDeps) {
  return {
    async createEvent(input: CreateEventInput) {
      try {
        // Rely on the DB unique constraint instead of check-then-insert to avoid race conditions.
        return await eventRepository.create(input);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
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
  };
}

export type EventService = ReturnType<typeof createEventService>;

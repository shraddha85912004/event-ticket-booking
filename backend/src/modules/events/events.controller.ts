import { NextFunction, Request, Response } from 'express';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.schema';
import type { EventService } from './events.service';

export function createEventsController(service: EventService) {
  return {
    async create(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const input = createEventSchema.parse(req.body);
        const event = await service.createEvent(input);
        res.status(201).json(event);
      } catch (error) {
        next(error);
      }
    },

    async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        res.json(await service.listUpcomingEvents());
      } catch (error) {
        next(error);
      }
    },

    async search(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const filters = searchEventsSchema.parse(req.query);
        res.json(await service.searchUpcomingEvents(filters));
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const input = updateEventSchema.parse(req.body);
        res.json(await service.updateEvent(String(req.params.id), input));
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        await service.deleteEvent(String(req.params.id));
        res.status(204).send();
      } catch (error) {
        next(error);
      }
    },

    async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
      try {
        const { seats } = addSeatsSchema.parse(req.body);
        res.json(await service.addSeats(String(req.params.id), seats));
      } catch (error) {
        next(error);
      }
    },
  };
}

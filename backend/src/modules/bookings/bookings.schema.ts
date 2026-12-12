import { z } from 'zod';
import { MAX_SEATS } from '../events/events.schema';

export const bookTicketsSchema = z.object({
  // Strict integer >= 1; upper cap keeps price x tickets exact in JS.
  tickets: z.number().int().min(1).max(MAX_SEATS),
});

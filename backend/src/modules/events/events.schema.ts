import { z } from 'zod';

const MAX_PRICE_PAISE = 10_000_000; // ₹1,00,000
const MAX_SEATS = 1_000_000;

const requiredText = z.string().trim().min(1);

export const createEventSchema = z.object({
  // Normalise code to upper-case so uniqueness checks are case-insensitive.
  code: requiredText.toUpperCase(),
  name: requiredText,
  venue: requiredText,
  category: requiredText.toLowerCase(),
  startsAt: z
    .string()
    .datetime({ offset: true })
    .transform((value) => new Date(value)),
  // Prices are integer paise; reject string coercion.
  price: z.number().int().min(0).max(MAX_PRICE_PAISE),
  seatsAvailable: z.number().int().min(1).max(MAX_SEATS),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

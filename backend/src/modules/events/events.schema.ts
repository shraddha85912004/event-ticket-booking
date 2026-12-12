import { z } from 'zod';
import { imageUrlSchema } from './imageUrl';

export const MAX_PRICE_PAISE = 10_000_000; // ₹1,00,000
export const MAX_SEATS = 1_000_000;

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
  imageUrl: imageUrlSchema,
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

// Same rules as creation minus seatsAvailable (seats change only via booking/cancel/add-seats).
export const updateEventSchema = createEventSchema.omit({ seatsAvailable: true });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1).max(MAX_SEATS),
});

const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalText = z.preprocess(blankToUndefined, z.string().trim().optional());

const optionalCategory = z.preprocess(blankToUndefined, z.string().trim().toLowerCase().optional());

const optionalDate = z.preprocess(
  blankToUndefined,
  z
    .string()
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .optional(),
);

const optionalPaise = z.preprocess(
  blankToUndefined,
  z.string().regex(/^\d{1,9}$/).transform(Number).optional(),
);

export const searchEventsSchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: optionalCategory,
    from: optionalDate,
    to: optionalDate,
    minPrice: optionalPaise,
    maxPrice: optionalPaise,
  })
  .refine((q) => !q.from || !q.to || q.from.getTime() <= q.to.getTime(), {
    message: '"from" must not be after "to"',
    path: ['from'],
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: '"minPrice" must not exceed "maxPrice"',
    path: ['minPrice'],
  });

import type { EventInput, EventItem, EventUpdateInput } from '../types/api';
import { paiseToRupeesText, parseRupees } from '../utils/money';
import { MAX_SEATS, validateSeatCount } from './seats';

export type EventFormMode = 'create' | 'edit';

export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: string;
  seatsAvailable: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

export const MAX_PRICE_PAISE = 10_000_000; // ₹1,00,000

export const emptyEventForm: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  price: '',
  seatsAvailable: '',
};

const padTwo = (value: number) => String(value).padStart(2, '0');

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}T${padTwo(
    date.getHours(),
  )}:${padTwo(date.getMinutes())}`;
}

/** Validates event form fields; `seatsAvailable` is only checked in `create` mode. */
export function validateEventForm(values: EventFormValues, mode: EventFormMode): EventFormErrors {
  const errors: EventFormErrors = {};

  if (!values.code.trim()) errors.code = 'Enter an event code';
  if (!values.name.trim()) errors.name = 'Enter the event name';
  if (!values.venue.trim()) errors.venue = 'Enter the venue';
  if (!values.category.trim()) errors.category = 'Choose a category';

  const startDate = new Date(values.startsAt);
  if (!values.startsAt.trim() || Number.isNaN(startDate.getTime())) {
    errors.startsAt = 'Choose the date and time';
  }

  if (!values.price.trim()) {
    errors.price = 'Enter a price in rupees (0 for a free event)';
  } else {
    const paise = parseRupees(values.price);
    if (paise === null) {
      errors.price = 'Enter an amount in rupees, like 499 or 499.50';
    } else if (paise > MAX_PRICE_PAISE) {
      errors.price = 'Price can be at most ₹1,00,000';
    }
  }

  if (mode === 'create') {
    const seatError = validateSeatCount(
      values.seatsAvailable,
      MAX_SEATS,
      'An event can have at most 10,00,000 seats',
    );
    if (seatError) errors.seatsAvailable = seatError;
  }

  return errors;
}

/** Populates form values from an existing event in local date-time and rupees. */
export function toFormValues(event: EventItem): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalDateTimeInput(event.startsAt),
    price: paiseToRupeesText(event.price),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/** Normalises editable form fields into a PUT /events/:id payload (never sends seats). */
export function toEventUpdateInput(values: EventFormValues): EventUpdateInput {
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category.trim().toLowerCase(),
    startsAt: new Date(values.startsAt).toISOString(),
    price: parseRupees(values.price) ?? 0,
  };
}

/** Normalises all form fields into a POST /events payload. */
export function toEventInput(values: EventFormValues): EventInput {
  return {
    ...toEventUpdateInput(values),
    seatsAvailable: Number(values.seatsAvailable.trim()),
  };
}

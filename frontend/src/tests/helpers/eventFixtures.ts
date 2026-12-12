import type { Booking, BookingWithEvent, EventItem, EventSummary } from '../../types/api';

export const FUTURE_DATE = '2099-06-15T13:30:00.000Z';
export const PAST_DATE = '2000-01-01T12:00:00.000Z';

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'event-1',
  code: 'ROCK-1',
  name: 'Rock Night Live',
  venue: 'Phoenix Arena, Mumbai',
  category: 'concert',
  startsAt: FUTURE_DATE,
  price: 149_900,
  seatsAvailable: 25,
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'booking-1',
  userId: 'user-1',
  eventId: 'event-1',
  tickets: 2,
  totalPrice: 299_800,
  bookedAt: '2027-01-15T10:00:00.000Z',
  status: 'CONFIRMED',
  ...overrides,
});

export const makeBookingWithEvent = ({
  event,
  ...overrides
}: Partial<Omit<BookingWithEvent, 'event'>> & { event?: Partial<EventSummary> } = {}): BookingWithEvent => ({
  ...makeBooking(),
  event: {
    id: 'event-1',
    code: 'ROCK-1',
    name: 'Rock Night Live',
    venue: 'Phoenix Arena, Mumbai',
    category: 'concert',
    startsAt: FUTURE_DATE,
    price: 149_900,
    ...event,
  },
  cancellable: true,
  ...overrides,
});

export function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

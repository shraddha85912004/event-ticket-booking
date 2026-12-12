import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

type User = ReturnType<typeof userEvent.setup>;

export interface EventFormEntry {
  code?: string;
  name?: string;
  venue?: string;
  category?: string;
  startsAt?: string;
  price?: string;
  seats?: string;
}

export async function fillEventForm(user: User, entry: EventFormEntry) {
  const type = async (label: string, value?: string) => {
    if (value === undefined) return;
    const input = screen.getByLabelText(label);
    await user.clear(input);
    if (value) await user.type(input, value);
  };

  await type('Event code', entry.code);
  await type('Name', entry.name);
  await type('Venue', entry.venue);
  if (entry.category !== undefined) {
    await user.selectOptions(screen.getByLabelText('Category'), entry.category);
  }
  if (entry.startsAt !== undefined) {
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: entry.startsAt } });
  }
  await type('Price (₹)', entry.price);
  await type('Seats available', entry.seats);
}

export const validEventEntry: Required<EventFormEntry> = {
  code: 'conf-2027',
  name: ' Eventora DevSummit ',
  venue: 'Bangalore International Centre',
  category: 'conference',
  startsAt: '2099-06-15T19:30',
  price: '499.50',
  seats: '100',
};

export const validEventPayload = {
  code: 'CONF-2027',
  name: 'Eventora DevSummit',
  venue: 'Bangalore International Centre',
  category: 'conference',
  startsAt: new Date(2099, 5, 15, 19, 30).toISOString(),
  price: 49_950,
  seatsAvailable: 100,
};

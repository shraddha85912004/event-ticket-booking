import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../../components/EventCard';
import type { EventItem } from '../../types/api';
import { formatDateTime } from '../../utils/format';
import { makeEvent } from '../helpers/eventFixtures';

const startsAt = '2027-02-15T13:30:00.000Z';
const beforeStart = new Date('2027-02-01T00:00:00.000Z');

function renderCard(overrides: Partial<EventItem> = {}, now = beforeStart) {
  const onBook = vi.fn();
  const event = makeEvent({ startsAt, ...overrides });
  render(<EventCard event={event} now={now} onBook={onBook} />);
  return { event, onBook };
}

const bookButton = () => screen.getByRole('button', { name: /^book/i });

describe('EventCard - details', () => {
  it('shows the name, venue, category, date, price and seats', () => {
    renderCard();

    expect(screen.getByRole('heading', { name: 'Rock Night Live' })).toBeInTheDocument();
    expect(screen.getByText('Phoenix Arena, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
    expect(screen.getByText(formatDateTime(startsAt))).toBeInTheDocument();
    expect(screen.getByText('₹1,499')).toBeInTheDocument();
    expect(screen.getByText('25 seats left')).toBeInTheDocument();
  });

  it('uses the singular for a single seat', () => {
    renderCard({ seatsAvailable: 1 });

    expect(screen.getByText('1 seat left')).toBeInTheDocument();
  });
});

describe('EventCard - Book button', () => {
  it('is named after the event, enabled and reports the event when clicked', async () => {
    const { event, onBook } = renderCard();

    expect(screen.getByRole('button', { name: 'Book Rock Night Live' })).toBeEnabled();
    await userEvent.setup().click(bookButton());

    expect(onBook).toHaveBeenCalledTimes(1);
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('is disabled with a "Sold out" label when no seats are left', async () => {
    const { onBook } = renderCard({ seatsAvailable: 0 });

    expect(bookButton()).toBeDisabled();
    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.queryByText(/seats? left/)).not.toBeInTheDocument();
    await userEvent.setup().click(bookButton());
    expect(onBook).not.toHaveBeenCalled();
  });

  it('is disabled with an "Event started" label once the event has started', async () => {
    const { onBook } = renderCard({}, new Date('2027-02-15T14:00:00.000Z'));

    expect(bookButton()).toBeDisabled();
    expect(screen.getByText('Event started')).toBeInTheDocument();
    expect(screen.queryByText(/seats? left/)).not.toBeInTheDocument();
    await userEvent.setup().click(bookButton());
    expect(onBook).not.toHaveBeenCalled();
  });

  it('is disabled for an event starting exactly now', () => {
    renderCard({}, new Date(startsAt));

    expect(bookButton()).toBeDisabled();
  });

  it('is still enabled one second before the event starts', () => {
    renderCard({}, new Date(new Date(startsAt).getTime() - 1000));

    expect(bookButton()).toBeEnabled();
  });

  it('says "Event started" rather than "Sold out" when both apply', () => {
    renderCard({ seatsAvailable: 0 }, new Date('2027-02-15T14:00:00.000Z'));

    expect(screen.getByText('Event started')).toBeInTheDocument();
    expect(screen.queryByText('Sold out')).not.toBeInTheDocument();
  });
});

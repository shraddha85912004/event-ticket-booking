import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { bookEvent } from '../../api/events';
import { BookingModal } from '../../components/BookingModal';
import type { Booking, EventItem } from '../../types/api';
import { deferred, makeBooking, makeEvent } from '../helpers/eventFixtures';
import { apiError } from '../helpers/fixtures';

vi.mock('../../api/events');

const baseEvent = makeEvent({ id: 'event-1', name: 'Rock Night Live', price: 49_900, seatsAvailable: 10 });

function renderModal(overrides: Partial<EventItem> = {}) {
  const onClose = vi.fn();
  const onBooked = vi.fn();
  render(<BookingModal event={{ ...baseEvent, ...overrides }} onClose={onClose} onBooked={onBooked} />);
  return { onClose, onBooked, user: userEvent.setup() };
}

const ticketsInput = () => screen.getByLabelText('Number of tickets');
const confirmButton = () => screen.getByRole('button', { name: 'Confirm booking' });
const total = () => screen.getByText(/^Total:/);

async function setTickets(user: ReturnType<typeof userEvent.setup>, value: string) {
  await user.clear(ticketsInput());
  if (value) await user.type(ticketsInput(), value);
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('BookingModal - content', () => {
  it('is a dialog showing the event, the ticket price and a total for 1 ticket', () => {
    renderModal();

    expect(screen.getByRole('dialog', { name: 'Book tickets' })).toBeInTheDocument();
    expect(screen.getByText('Rock Night Live')).toBeInTheDocument();
    expect(screen.getByText('₹499 per ticket')).toBeInTheDocument();
    expect(ticketsInput()).toHaveValue(1);
    expect(total()).toHaveTextContent('Total: ₹499');
  });

  it('focuses the ticket field when it opens', () => {
    renderModal();

    expect(ticketsInput()).toHaveFocus();
  });

  it('updates the total as the ticket count changes', async () => {
    const { user } = renderModal();

    await setTickets(user, '3');

    expect(total()).toHaveTextContent('Total: ₹1,497');
  });
});

describe('BookingModal - choosing tickets', () => {
  it('steps the count up and down with the buttons', async () => {
    const { user } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Increase tickets' }));
    expect(ticketsInput()).toHaveValue(2);
    expect(total()).toHaveTextContent('Total: ₹998');

    await user.click(screen.getByRole('button', { name: 'Decrease tickets' }));
    expect(ticketsInput()).toHaveValue(1);
  });

  it('cannot step below 1', () => {
    renderModal();

    expect(screen.getByRole('button', { name: 'Decrease tickets' })).toBeDisabled();
  });

  it('cannot step above the seats available', async () => {
    const { user } = renderModal();

    await setTickets(user, '10');

    expect(screen.getByRole('button', { name: 'Increase tickets' })).toBeDisabled();
    expect(confirmButton()).toBeEnabled();
  });

  it('lets a single remaining seat be booked but no more', async () => {
    const { user } = renderModal({ seatsAvailable: 1 });

    expect(screen.getByRole('button', { name: 'Increase tickets' })).toBeDisabled();
    await setTickets(user, '2');

    expect(screen.getByText('You can book at most 1 ticket')).toBeInTheDocument();
  });

  it.each([
    ['', 'Enter a whole number of tickets'],
    ['2.5', 'Enter a whole number of tickets'],
    ['0', 'Book at least 1 ticket'],
    ['-2', 'Book at least 1 ticket'],
    ['11', 'You can book at most 10 tickets'],
  ])('rejects "%s" with "%s" and blocks the booking', async (value, message) => {
    const { user } = renderModal();

    await setTickets(user, value);

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(ticketsInput()).toBeInvalid();
    expect(confirmButton()).toBeDisabled();
    await user.click(confirmButton());
    expect(bookEvent).not.toHaveBeenCalled();
  });
});

describe('BookingModal - confirming', () => {
  it('books the chosen number of tickets and reports the booking', async () => {
    const booking: Booking = makeBooking({ tickets: 2, totalPrice: 99_800 });
    vi.mocked(bookEvent).mockResolvedValue(booking);
    const { user, onBooked } = renderModal();
    await setTickets(user, '2');

    await user.click(confirmButton());

    expect(bookEvent).toHaveBeenCalledWith('event-1', 2);
    expect(onBooked).toHaveBeenCalledTimes(1);
    expect(onBooked).toHaveBeenCalledWith(booking);
  });

  it("shows the server's message when the booking is refused and lets the user retry", async () => {
    vi.mocked(bookEvent).mockRejectedValue(apiError(409, 'Only 2 ticket(s) left for this event'));
    const { user, onBooked } = renderModal();

    await user.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 2 ticket(s) left for this event');
    expect(onBooked).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Book tickets' })).toBeInTheDocument();
    expect(confirmButton()).toBeEnabled();
  });

  it('clears the previous error when the user tries again', async () => {
    const retry = deferred<Booking>();
    vi.mocked(bookEvent)
      .mockRejectedValueOnce(apiError(409, 'Only 2 ticket(s) left for this event'))
      .mockReturnValueOnce(retry.promise);
    const { user } = renderModal();
    await user.click(confirmButton());
    await screen.findByRole('alert');

    await user.click(confirmButton());

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    retry.resolve(makeBooking());
  });

  it('disables the form while booking and sends the request only once', async () => {
    const pending = deferred<Booking>();
    vi.mocked(bookEvent).mockReturnValue(pending.promise);
    const { user, onClose, onBooked } = renderModal();

    await user.click(confirmButton());
    await user.click(screen.getByRole('button', { name: 'Booking…' }));
    await user.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: 'Booking…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(bookEvent).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    pending.resolve(makeBooking());
    await vi.waitFor(() => expect(onBooked).toHaveBeenCalledTimes(1));
  });
});

describe('BookingModal - closing', () => {
  it('closes with the Cancel button', async () => {
    const { user, onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(bookEvent).not.toHaveBeenCalled();
  });

  it('closes with the Escape key', async () => {
    const { user, onClose } = renderModal();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { cancelBooking, getMyBookings } from '../../api/bookings';
import { MyBookingsPage } from '../../pages/MyBookingsPage';
import { formatDateTime } from '../../utils/format';
import { FUTURE_DATE, makeBooking, makeBookingWithEvent, PAST_DATE } from '../helpers/eventFixtures';
import { apiError, userSession } from '../helpers/fixtures';
import { renderWithProviders } from '../helpers/render';

vi.mock('../../api/bookings');

const rock = makeBookingWithEvent({
  id: 'booking-rock',
  tickets: 2,
  totalPrice: 299_800,
  bookedAt: '2027-01-15T10:00:00.000Z',
});
const jazzCancelled = makeBookingWithEvent({
  id: 'booking-jazz',
  tickets: 1,
  totalPrice: 99_900,
  status: 'CANCELLED',
  cancellable: false,
  event: { id: 'event-jazz', name: 'Jazz Evening', venue: 'Blue Frog, Mumbai' },
});
const oldShow = makeBookingWithEvent({
  id: 'booking-old',
  cancellable: false,
  event: { id: 'event-old', name: 'Old Show', startsAt: PAST_DATE },
});

function renderPage() {
  renderWithProviders(<MyBookingsPage />, { session: userSession });
  return userEvent.setup();
}

const titles = () =>
  screen.getAllByRole('article').map((card) => within(card).getByRole('heading').textContent);
const cardFor = (eventName: string) =>
  within(screen.getByRole('heading', { name: eventName }).closest('article') as HTMLElement);
const cancelButtonName = (eventName: string) => `Cancel booking for ${eventName}`;

beforeEach(() => {
  vi.resetAllMocks();
});

describe('MyBookingsPage - loading the list', () => {
  it('shows a loading message, then the bookings in the order the server sent them', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([rock, jazzCancelled, oldShow]);

    renderPage();

    expect(screen.getByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
    expect(screen.getByText('Loading your bookings…')).toBeInTheDocument();
    await screen.findAllByRole('article');
    expect(titles()).toEqual(['Rock Night Live', 'Jazz Evening', 'Old Show']);
    expect(screen.queryByText('Loading your bookings…')).not.toBeInTheDocument();
  });

  it('shows an empty state with a link to the events', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText("You haven't booked any events yet.")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows the error with a retry button when loading fails', async () => {
    vi.mocked(getMyBookings)
      .mockRejectedValueOnce(apiError(500, 'Server exploded'))
      .mockResolvedValueOnce([rock]);
    const user = renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('article')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getMyBookings).toHaveBeenCalledTimes(2);
  });
});

describe('MyBookingsPage - booking details', () => {
  it('shows the event, ticket count, total price, booking time and status', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([rock]);

    renderPage();
    const card = within(await screen.findByRole('article'));

    expect(card.getByRole('heading', { name: 'Rock Night Live' })).toBeInTheDocument();
    expect(card.getByText('Phoenix Arena, Mumbai')).toBeInTheDocument();
    expect(card.getByText(formatDateTime(FUTURE_DATE))).toBeInTheDocument();
    expect(card.getByText('2 tickets')).toBeInTheDocument();
    expect(card.getByText('₹2,998')).toBeInTheDocument();
    expect(card.getByText(`Booked on ${formatDateTime(rock.bookedAt)}`)).toBeInTheDocument();
    expect(card.getByText('Confirmed')).toBeInTheDocument();
  });

  it('uses the singular for a single ticket', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([jazzCancelled]);

    renderPage();

    expect(await screen.findByText('1 ticket')).toBeInTheDocument();
  });

  it('marks a cancelled booking as cancelled', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([rock, jazzCancelled]);

    renderPage();
    await screen.findAllByRole('article');

    expect(cardFor('Jazz Evening').getByText('Cancelled')).toBeInTheDocument();
    expect(cardFor('Jazz Evening').queryByText('Confirmed')).not.toBeInTheDocument();
    expect(cardFor('Rock Night Live').getByText('Confirmed')).toBeInTheDocument();
  });
});

describe('MyBookingsPage - Cancel button', () => {
  it('appears only on bookings the server marks as cancellable', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([rock, jazzCancelled, oldShow]);

    renderPage();
    await screen.findAllByRole('article');

    expect(screen.getByRole('button', { name: cancelButtonName('Rock Night Live') })).toBeEnabled();
    expect(screen.queryByRole('button', { name: cancelButtonName('Jazz Evening') })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: cancelButtonName('Old Show') })).not.toBeInTheDocument();
  });

  it('explains why a confirmed booking can no longer be cancelled', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([rock, jazzCancelled, oldShow]);

    renderPage();
    await screen.findAllByRole('article');

    expect(cardFor('Old Show').getByText('Event started')).toBeInTheDocument();
    expect(cardFor('Rock Night Live').queryByText('Event started')).not.toBeInTheDocument();
    expect(cardFor('Jazz Evening').queryByText('Event started')).not.toBeInTheDocument();
  });
});

describe('MyBookingsPage - cancelling', () => {
  async function openCancelDialog(user: ReturnType<typeof userEvent.setup>, eventName = 'Rock Night Live') {
    await user.click(await screen.findByRole('button', { name: cancelButtonName(eventName) }));
    return screen.getByRole('alertdialog', { name: 'Cancel this booking?' });
  }

  it('asks for confirmation first and does not cancel until it is given', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([rock]);
    const user = renderPage();

    const dialog = await openCancelDialog(user);

    expect(dialog).toHaveTextContent('2 tickets for Rock Night Live');
    expect(cancelBooking).not.toHaveBeenCalled();
  });

  it('keeps the booking when the user backs out', async () => {
    vi.mocked(getMyBookings).mockResolvedValue([rock]);
    const user = renderPage();
    const dialog = await openCancelDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Keep booking' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(cancelBooking).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: cancelButtonName('Rock Night Live') })).toBeInTheDocument();
  });

  it('cancels after confirmation, shows a notice and refreshes the list', async () => {
    vi.mocked(getMyBookings)
      .mockResolvedValueOnce([rock])
      .mockResolvedValueOnce([{ ...rock, status: 'CANCELLED' as const, cancellable: false }]);
    vi.mocked(cancelBooking).mockResolvedValue(makeBooking({ id: 'booking-rock', status: 'CANCELLED' }));
    const user = renderPage();
    const dialog = await openCancelDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Your booking for Rock Night Live was cancelled');
    expect(cancelBooking).toHaveBeenCalledWith('booking-rock');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: cancelButtonName('Rock Night Live') })).not.toBeInTheDocument();
    expect(getMyBookings).toHaveBeenCalledTimes(2);
  });

  it('cancels only the booking that was chosen', async () => {
    const jazzConfirmed = makeBookingWithEvent({
      id: 'booking-jazz-2',
      event: { id: 'event-jazz', name: 'Jazz Evening' },
    });
    vi.mocked(getMyBookings).mockResolvedValue([rock, jazzConfirmed]);
    vi.mocked(cancelBooking).mockResolvedValue(makeBooking({ id: 'booking-jazz-2', status: 'CANCELLED' }));
    const user = renderPage();
    const dialog = await openCancelDialog(user, 'Jazz Evening');

    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    await screen.findByRole('status');
    expect(cancelBooking).toHaveBeenCalledTimes(1);
    expect(cancelBooking).toHaveBeenCalledWith('booking-jazz-2');
  });

  it("shows the server's message when the cancellation is refused and refreshes the list", async () => {
    vi.mocked(getMyBookings)
      .mockResolvedValueOnce([rock])
      .mockResolvedValueOnce([{ ...rock, status: 'CANCELLED' as const, cancellable: false }]);
    vi.mocked(cancelBooking).mockRejectedValue(apiError(409, 'This booking is already cancelled'));
    const user = renderPage();
    const dialog = await openCancelDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This booking is already cancelled');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await waitFor(() => expect(getMyBookings).toHaveBeenCalledTimes(2));
  });

  it('keeps showing the list when the refresh after a cancellation fails', async () => {
    vi.mocked(getMyBookings)
      .mockResolvedValueOnce([rock])
      .mockRejectedValueOnce(apiError(500, 'Server exploded'));
    vi.mocked(cancelBooking).mockResolvedValue(makeBooking({ id: 'booking-rock', status: 'CANCELLED' }));
    const user = renderPage();
    const dialog = await openCancelDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    await screen.findByRole('status');
    await waitFor(() => expect(getMyBookings).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

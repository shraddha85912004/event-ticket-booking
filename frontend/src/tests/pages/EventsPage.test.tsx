import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { bookEvent, listUpcoming, searchEvents } from '../../api/events';
import { EventsPage } from '../../pages/EventsPage';
import type { EventItem } from '../../types/api';
import { deferred, makeBooking, makeEvent, PAST_DATE } from '../helpers/eventFixtures';
import { apiError, userSession } from '../helpers/fixtures';
import { renderWithProviders } from '../helpers/render';

vi.mock('../../api/events');

const rock = makeEvent({ id: 'event-rock', name: 'Rock Night Live', seatsAvailable: 25 });
const jazz = makeEvent({ id: 'event-jazz', name: 'Jazz Evening', seatsAvailable: 0 });
const started = makeEvent({ id: 'event-old', name: 'Old Show', startsAt: PAST_DATE });

function renderPage() {
  renderWithProviders(<EventsPage />, { session: userSession });
  return userEvent.setup();
}

const titles = () =>
  screen.getAllByRole('article').map((card) => within(card).getByRole('heading').textContent);

beforeEach(() => {
  vi.resetAllMocks();
});

describe('EventsPage - loading the list', () => {
  it('shows a loading message, then the upcoming events', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);

    renderPage();

    expect(screen.getByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.getByText('Loading events…')).toBeInTheDocument();
    await screen.findAllByRole('article');
    expect(titles()).toEqual(['Rock Night Live', 'Jazz Evening']);
    expect(screen.queryByText('Loading events…')).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no upcoming events', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('No upcoming events yet. Check back soon!')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows the error with a retry button when loading fails', async () => {
    vi.mocked(listUpcoming)
      .mockRejectedValueOnce(apiError(500, 'Server exploded'))
      .mockResolvedValueOnce([rock]);
    const user = renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('article')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('disables Book for sold-out and already started events only', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz, started]);

    renderPage();
    await screen.findAllByRole('article');

    expect(screen.getByRole('button', { name: 'Book Rock Night Live' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Book Jazz Evening' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Book Old Show' })).toBeDisabled();
  });
});

describe('EventsPage - searching', () => {
  it('searches with the entered filters (rupees converted to paise) instead of listing', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);
    vi.mocked(searchEvents).mockResolvedValue([rock]);
    const user = renderPage();
    await screen.findAllByRole('article');

    await user.type(screen.getByLabelText('Name'), ' rock ');
    await user.selectOptions(screen.getByLabelText('Category'), 'concert');
    await user.type(screen.getByLabelText('Max price (₹)'), '2000');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(titles()).toEqual(['Rock Night Live']));
    expect(searchEvents).toHaveBeenCalledWith({ name: 'rock', category: 'concert', maxPrice: 200_000 });
    expect(listUpcoming).toHaveBeenCalledTimes(1);
  });

  it('lists all events again when searched with nothing entered', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);
    const user = renderPage();
    await screen.findAllByRole('article');

    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(listUpcoming).toHaveBeenCalledTimes(2));
    expect(searchEvents).not.toHaveBeenCalled();
  });

  it('does not search when the filters are invalid', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    const user = renderPage();
    await screen.findAllByRole('article');

    await user.type(screen.getByLabelText('Min price (₹)'), 'cheap');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByText('Enter an amount in rupees, like 499 or 499.50')).toBeInTheDocument();
    expect(searchEvents).not.toHaveBeenCalled();
    expect(titles()).toEqual(['Rock Night Live']);
  });

  it('explains when nothing matches', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    vi.mocked(searchEvents).mockResolvedValue([]);
    const user = renderPage();
    await screen.findAllByRole('article');

    await user.type(screen.getByLabelText('Name'), 'zzz');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/no events match your search/i)).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows the error when a search fails and keeps the filters', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    vi.mocked(searchEvents).mockRejectedValue(apiError(400, 'Invalid search'));
    const user = renderPage();
    await screen.findAllByRole('article');

    await user.type(screen.getByLabelText('Name'), 'rock');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid search');
    expect(screen.getByLabelText('Name')).toHaveValue('rock');
  });

  it('goes back to the full list on Reset', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);
    vi.mocked(searchEvents).mockResolvedValue([rock]);
    const user = renderPage();
    await screen.findAllByRole('article');
    await user.type(screen.getByLabelText('Name'), 'rock');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(titles()).toEqual(['Rock Night Live']));

    await user.click(screen.getByRole('button', { name: 'Reset' }));

    await waitFor(() => expect(titles()).toEqual(['Rock Night Live', 'Jazz Evening']));
    expect(listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('ignores a slow earlier response that arrives after a newer search', async () => {
    const slowInitialLoad = deferred<EventItem[]>();
    vi.mocked(listUpcoming).mockReturnValue(slowInitialLoad.promise);
    vi.mocked(searchEvents).mockResolvedValue([jazz]);
    const user = renderPage();

    await user.type(screen.getByLabelText('Name'), 'jazz');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(titles()).toEqual(['Jazz Evening']));
    await act(async () => {
      slowInitialLoad.resolve([rock, jazz]);
    });

    expect(titles()).toEqual(['Jazz Evening']);
  });
});

describe('EventsPage - booking', () => {
  async function openBookingDialog(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole('button', { name: 'Book Rock Night Live' }));
    return screen.getByRole('dialog', { name: 'Book tickets' });
  }

  it('opens the booking dialog for the chosen event and closes it on Cancel', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    const user = renderPage();

    const dialog = await openBookingDialog(user);
    expect(within(dialog).getByText('Rock Night Live')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bookEvent).not.toHaveBeenCalled();
  });

  it('books tickets, confirms with a link to My Bookings and refreshes the seat count', async () => {
    vi.mocked(listUpcoming)
      .mockResolvedValueOnce([rock])
      .mockResolvedValueOnce([{ ...rock, seatsAvailable: 23 }]);
    vi.mocked(bookEvent).mockResolvedValue(
      makeBooking({ eventId: 'event-rock', tickets: 2, totalPrice: 299_800 }),
    );
    const user = renderPage();
    const dialog = await openBookingDialog(user);

    const tickets = within(dialog).getByLabelText('Number of tickets');
    await user.clear(tickets);
    await user.type(tickets, '2');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    const notice = await screen.findByRole('status');
    expect(notice).toHaveTextContent('Booked 2 tickets for Rock Night Live');
    expect(notice).toHaveTextContent('₹2,998');
    expect(within(notice).getByRole('link', { name: 'View my bookings' })).toHaveAttribute('href', '/bookings');
    expect(bookEvent).toHaveBeenCalledWith('event-rock', 2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('23 seats left')).toBeInTheDocument();
  });

  it('keeps the dialog open and shows the server message when the booking fails', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    vi.mocked(bookEvent).mockRejectedValue(apiError(409, 'This event is sold out'));
    const user = renderPage();
    const dialog = await openBookingDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This event is sold out');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('refreshes with the active search after booking', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);
    vi.mocked(searchEvents).mockResolvedValue([rock]);
    vi.mocked(bookEvent).mockResolvedValue(makeBooking({ eventId: 'event-rock', tickets: 1 }));
    const user = renderPage();
    await screen.findAllByRole('article');
    await user.type(screen.getByLabelText('Name'), 'rock');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(titles()).toEqual(['Rock Night Live']));

    const dialog = await openBookingDialog(user);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    await screen.findByRole('status');
    await waitFor(() => expect(searchEvents).toHaveBeenCalledTimes(2));
    expect(searchEvents).toHaveBeenLastCalledWith({ name: 'rock' });
    expect(listUpcoming).toHaveBeenCalledTimes(1);
  });

  it('hides the success notice when the user searches again', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    vi.mocked(bookEvent).mockResolvedValue(makeBooking({ eventId: 'event-rock', tickets: 1 }));
    const user = renderPage();
    const dialog = await openBookingDialog(user);
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));
    await screen.findByRole('status');

    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });
});

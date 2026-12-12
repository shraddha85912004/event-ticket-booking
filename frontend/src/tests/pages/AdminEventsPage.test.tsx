import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addSeats, createEvent, deleteEvent, updateEvent } from '../../api/admin';
import { listUpcoming } from '../../api/events';
import { AdminEventsPage } from '../../pages/AdminEventsPage';
import { formatDateTime } from '../../utils/format';
import { FUTURE_DATE, makeEvent } from '../helpers/eventFixtures';
import { apiError, adminSession } from '../helpers/fixtures';
import { fillEventForm, validEventEntry, validEventPayload } from '../helpers/forms';
import { renderWithProviders } from '../helpers/render';

vi.mock('../../api/events');
vi.mock('../../api/admin');

const rock = makeEvent({ id: 'event-rock', code: 'ROCK-1', name: 'Rock Night Live', seatsAvailable: 25 });
const jazz = makeEvent({
  id: 'event-jazz',
  code: 'JAZZ-1',
  name: 'Jazz Evening',
  venue: 'Blue Frog, Mumbai',
  category: 'theatre',
  price: 99_900,
  seatsAvailable: 0,
});

function renderPage() {
  renderWithProviders(<AdminEventsPage />, { session: adminSession });
  return userEvent.setup();
}

const names = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[1].textContent);

beforeEach(() => {
  vi.resetAllMocks();
});

describe('AdminEventsPage - loading the list', () => {
  it('shows a loading message, then a table of upcoming events in the order the server sent them', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);

    renderPage();

    expect(screen.getByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
    expect(screen.getByText('Loading events…')).toBeInTheDocument();
    await screen.findByRole('table');
    expect(names()).toEqual(['Rock Night Live', 'Jazz Evening']);
    expect(screen.queryByText('Loading events…')).not.toBeInTheDocument();
  });

  it('shows the details an admin needs for each event', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);

    renderPage();
    await screen.findByRole('table');
    const [rockRow, jazzRow] = within(screen.getByRole('table')).getAllByRole('row').slice(1);

    expect(within(rockRow).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'ROCK-1',
      'Rock Night Live',
      'Phoenix Arena, Mumbai',
      'concert',
      formatDateTime(FUTURE_DATE),
      '₹1,499',
      '25',
      expect.stringContaining('Edit'),
    ]);
    expect(within(jazzRow).getByText('Sold out')).toBeInTheDocument();
  });

  it('shows an empty state that still lets the admin add an event', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText(/no upcoming events yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add event' })).toBeEnabled();
  });

  it('shows the error with a retry button when loading fails', async () => {
    vi.mocked(listUpcoming)
      .mockRejectedValueOnce(apiError(500, 'Server exploded'))
      .mockResolvedValueOnce([rock]);
    const user = renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(listUpcoming).toHaveBeenCalledTimes(2);
  });
});

describe('AdminEventsPage - adding an event', () => {
  const created = makeEvent({
    id: 'event-new',
    code: 'CONF-2027',
    name: 'Eventora DevSummit',
    category: 'conference',
    price: 49_950,
    seatsAvailable: 100,
  });

  it('creates the event, shows a notice and refreshes the table', async () => {
    vi.mocked(listUpcoming).mockResolvedValueOnce([rock]).mockResolvedValueOnce([rock, created]);
    vi.mocked(createEvent).mockResolvedValue(created);
    const user = renderPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Add event' }));
    await fillEventForm(user, validEventEntry);
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Created "Eventora DevSummit".');
    expect(createEvent).toHaveBeenCalledWith(validEventPayload);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(names()).toEqual(['Rock Night Live', 'Eventora DevSummit']));
    expect(listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('adds nothing when the dialog is closed', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    const user = renderPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Add event' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(createEvent).not.toHaveBeenCalled();
  });
});

describe('AdminEventsPage - editing an event', () => {
  it('opens the form with the event, saves changes, shows a notice and refreshes', async () => {
    const renamed = { ...rock, name: 'Rock Night Revival' };
    vi.mocked(listUpcoming).mockResolvedValueOnce([rock]).mockResolvedValueOnce([renamed]);
    vi.mocked(updateEvent).mockResolvedValue(renamed);
    const user = renderPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Edit Rock Night Live' }));
    expect(screen.getByRole('dialog', { name: 'Edit event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Event code')).toHaveValue('ROCK-1');
    await fillEventForm(user, { name: 'Rock Night Revival' });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved changes to "Rock Night Revival".');
    expect(updateEvent).toHaveBeenCalledWith(
      'event-rock',
      expect.objectContaining({ code: 'ROCK-1', name: 'Rock Night Revival', startsAt: FUTURE_DATE }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(names()).toEqual(['Rock Night Revival']));
  });
});

describe('AdminEventsPage - adding seats', () => {
  it('adds seats, shows the new total in a notice and refreshes', async () => {
    const withMore = { ...rock, seatsAvailable: 75 };
    vi.mocked(listUpcoming).mockResolvedValueOnce([rock]).mockResolvedValueOnce([withMore]);
    vi.mocked(addSeats).mockResolvedValue(withMore);
    const user = renderPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Add seats to Rock Night Live' }));
    await user.type(screen.getByLabelText('Seats to add'), '50');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Added seats to "Rock Night Live". It now has 75 seats available.',
    );
    expect(addSeats).toHaveBeenCalledWith('event-rock', 50);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('75')).toBeInTheDocument();
  });
});

describe('AdminEventsPage - deleting an event', () => {
  async function openDeleteDialog(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole('button', { name: 'Delete Rock Night Live' }));
    return screen.getByRole('alertdialog', { name: 'Delete this event?' });
  }

  it('asks for confirmation first and does not delete until it is given', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock, jazz]);
    const user = renderPage();

    const dialog = await openDeleteDialog(user);

    expect(dialog).toHaveTextContent('Rock Night Live');
    expect(deleteEvent).not.toHaveBeenCalled();
  });

  it('keeps the event when the admin backs out', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    const user = renderPage();
    const dialog = await openDeleteDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Keep event' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deleteEvent).not.toHaveBeenCalled();
    expect(names()).toEqual(['Rock Night Live']);
  });

  it('deletes after confirmation, shows a notice and refreshes the table', async () => {
    vi.mocked(listUpcoming).mockResolvedValueOnce([rock, jazz]).mockResolvedValueOnce([jazz]);
    vi.mocked(deleteEvent).mockResolvedValue(undefined);
    const user = renderPage();
    const dialog = await openDeleteDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted "Rock Night Live".');
    expect(deleteEvent).toHaveBeenCalledWith('event-rock');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(() => expect(names()).toEqual(['Jazz Evening']));
  });

  it("shows the server's message when the event has bookings, keeping the dialog and refreshing the table", async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    vi.mocked(deleteEvent).mockRejectedValue(apiError(409, 'Cannot delete an event that has bookings'));
    const user = renderPage();
    const dialog = await openDeleteDialog(user);

    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete event' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Cannot delete an event that has bookings');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    await waitFor(() => expect(listUpcoming).toHaveBeenCalledTimes(2));
  });
});

describe('AdminEventsPage - feedback', () => {
  it('keeps showing the table when the refresh after a change fails', async () => {
    vi.mocked(listUpcoming)
      .mockResolvedValueOnce([rock])
      .mockRejectedValueOnce(apiError(500, 'Server exploded'));
    vi.mocked(deleteEvent).mockResolvedValue(undefined);
    const user = renderPage();
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: 'Delete Rock Night Live' }));

    await user.click(screen.getByRole('button', { name: 'Yes, delete event' }));

    await screen.findByRole('status');
    await waitFor(() => expect(listUpcoming).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(names()).toEqual(['Rock Night Live']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides the previous notice when the admin starts another action', async () => {
    vi.mocked(listUpcoming).mockResolvedValue([rock]);
    vi.mocked(deleteEvent).mockResolvedValue(undefined);
    const user = renderPage();
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: 'Delete Rock Night Live' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete event' }));
    await screen.findByRole('status');

    await user.click(screen.getByRole('button', { name: 'Edit Rock Night Live' }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

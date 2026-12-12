import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addSeats, deleteEvent } from '../../api/admin';
import { listUpcoming } from '../../api/events';
import { AdminEventsPage } from '../../pages/AdminEventsPage';
import { makeEvent } from '../helpers/eventFixtures';
import { adminSession } from '../helpers/fixtures';
import { renderWithProviders } from '../helpers/render';

vi.mock('../../api/events');
vi.mock('../../api/admin');

const rock = makeEvent({
  id: 'event-rock',
  code: 'ROCK-1',
  name: 'Rock Night Live',
  seatsAvailable: 25,
});

function renderPage() {
  vi.mocked(listUpcoming).mockResolvedValue([rock]);
  renderWithProviders(<AdminEventsPage />, { session: adminSession });
  return userEvent.setup();
}

async function deleteRock() {
  vi.mocked(deleteEvent).mockResolvedValue(undefined);
  const user = renderPage();
  await user.click(await screen.findByRole('button', { name: 'Delete Rock Night Live' }));
  await user.click(screen.getByRole('button', { name: 'Yes, delete event' }));
  return user;
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('AdminEventsPage - results as toasts', () => {
  it('shows the result of an action as a toast in the top-right corner', async () => {
    await deleteRock();

    const toast = await screen.findByRole('status');

    expect(toast).toHaveTextContent('Deleted "Rock Night Live".');
    expect(toast).toHaveClass('fixed', 'top-4', 'right-4');
  });

  it('shows the result once, with no inline copy on the page', async () => {
    await deleteRock();
    await screen.findByRole('status');

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getAllByText(/Deleted "Rock Night Live"/)).toHaveLength(1);
  });

  it('uses a toast for every kind of result, such as added seats', async () => {
    vi.mocked(addSeats).mockResolvedValue({ ...rock, seatsAvailable: 75 });
    const user = renderPage();
    await user.click(await screen.findByRole('button', { name: 'Add seats to Rock Night Live' }));
    await user.type(screen.getByLabelText('Seats to add'), '50');

    await user.click(screen.getByRole('button', { name: 'Add seats' }));

    const toast = await screen.findByRole('status');
    expect(toast).toHaveTextContent(
      'Added seats to "Rock Night Live". It now has 75 seats available.',
    );
    expect(toast).toHaveClass('fixed', 'top-4', 'right-4');
  });

  it('goes away when dismissed', async () => {
    const user = await deleteRock();
    await screen.findByRole('status');

    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

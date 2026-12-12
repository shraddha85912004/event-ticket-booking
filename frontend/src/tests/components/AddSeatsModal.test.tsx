import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addSeats } from '../../api/admin';
import { AddSeatsModal } from '../../components/AddSeatsModal';
import type { EventItem } from '../../types/api';
import { deferred, makeEvent } from '../helpers/eventFixtures';
import { apiError } from '../helpers/fixtures';

vi.mock('../../api/admin');

const baseEvent = makeEvent({ id: 'event-1', name: 'Rock Night Live', seatsAvailable: 25 });

function renderModal(event: EventItem = baseEvent) {
  const onClose = vi.fn();
  const onAdded = vi.fn();
  render(<AddSeatsModal event={event} onClose={onClose} onAdded={onAdded} />);
  return { onClose, onAdded, user: userEvent.setup() };
}

const seatsInput = () => screen.getByLabelText('Seats to add');
const submitButton = () => screen.getByRole('button', { name: 'Add seats' });

beforeEach(() => {
  vi.resetAllMocks();
});

describe('AddSeatsModal - content', () => {
  it('is a dialog showing the event and its current seats, with focus on the field', () => {
    renderModal();

    expect(screen.getByRole('dialog', { name: 'Add seats' })).toBeInTheDocument();
    expect(screen.getByText('Rock Night Live')).toBeInTheDocument();
    expect(screen.getByText('25 seats available now')).toBeInTheDocument();
    expect(seatsInput()).toHaveValue('');
    expect(seatsInput()).toHaveFocus();
  });

  it('previews the new total once a valid number is typed', async () => {
    const { user } = renderModal();

    await user.type(seatsInput(), '50');

    expect(screen.getByText('New total: 75 seats')).toBeInTheDocument();
  });

  it('hides the preview while the input is not valid', async () => {
    const { user } = renderModal();

    await user.type(seatsInput(), 'abc');

    expect(screen.queryByText(/New total/)).not.toBeInTheDocument();
  });
});

describe('AddSeatsModal - validation', () => {
  it.each([
    ['', 'Enter a whole number of seats'],
    ['abc', 'Enter a whole number of seats'],
    ['2.5', 'Enter a whole number of seats'],
    ['0', 'Add at least 1 seat'],
    ['-3', 'Add at least 1 seat'],
    ['1000001', 'This event can take at most 9,99,975 more seats'],
  ])('rejects "%s" with "%s" without calling the API', async (value, message) => {
    const { user } = renderModal();
    if (value) await user.type(seatsInput(), value);

    await user.click(submitButton());

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(seatsInput()).toBeInvalid();
    expect(addSeats).not.toHaveBeenCalled();
  });

  it('respects the 10,00,000 seat limit of the whole event', async () => {
    const { user } = renderModal(makeEvent({ id: 'event-1', seatsAvailable: 999_990 }));
    await user.type(seatsInput(), '11');

    await user.click(submitButton());

    expect(screen.getByText('This event can take at most 10 more seats')).toBeInTheDocument();
    expect(addSeats).not.toHaveBeenCalled();
  });

  it('accepts exactly the number of seats that still fit', async () => {
    vi.mocked(addSeats).mockResolvedValue(makeEvent({ seatsAvailable: 1_000_000 }));
    const { user } = renderModal(makeEvent({ id: 'event-1', seatsAvailable: 999_990 }));
    await user.type(seatsInput(), '10');

    await user.click(submitButton());

    await vi.waitFor(() => expect(addSeats).toHaveBeenCalledWith('event-1', 10));
  });
});

describe('AddSeatsModal - submitting', () => {
  it('adds the seats and reports the updated event', async () => {
    const updated = makeEvent({ id: 'event-1', seatsAvailable: 75 });
    vi.mocked(addSeats).mockResolvedValue(updated);
    const { user, onAdded } = renderModal();
    await user.type(seatsInput(), ' 50 ');

    await user.click(submitButton());

    await vi.waitFor(() => expect(onAdded).toHaveBeenCalledWith(updated));
    expect(addSeats).toHaveBeenCalledWith('event-1', 50);
  });

  it("shows the server's message when the request is refused and allows a retry", async () => {
    vi.mocked(addSeats).mockRejectedValue(apiError(404, 'Event not found'));
    const { user, onAdded } = renderModal();
    await user.type(seatsInput(), '50');

    await user.click(submitButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Event not found');
    expect(onAdded).not.toHaveBeenCalled();
    expect(submitButton()).toBeEnabled();
  });

  it('shows a fallback message for an unexpected error', async () => {
    vi.mocked(addSeats).mockRejectedValue(new Error('TypeError: x is undefined'));
    const { user } = renderModal();
    await user.type(seatsInput(), '50');

    await user.click(submitButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not add the seats. Please try again.');
  });

  it('disables the form while adding and sends the request only once', async () => {
    const pending = deferred<EventItem>();
    vi.mocked(addSeats).mockReturnValue(pending.promise);
    const { user, onClose, onAdded } = renderModal();
    await user.type(seatsInput(), '50');

    await user.click(submitButton());
    await user.click(screen.getByRole('button', { name: 'Adding…' }));
    await user.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: 'Adding…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(addSeats).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    pending.resolve(makeEvent());
    await vi.waitFor(() => expect(onAdded).toHaveBeenCalledTimes(1));
  });
});

describe('AddSeatsModal - closing', () => {
  it('closes with Cancel or Escape without calling the API', async () => {
    const { user, onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(addSeats).not.toHaveBeenCalled();
  });
});

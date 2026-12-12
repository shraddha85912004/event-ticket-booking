import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createEvent, updateEvent } from '../../api/admin';
import { EventForm } from '../../components/EventForm';
import type { EventItem } from '../../types/api';
import { deferred, makeEvent } from '../helpers/eventFixtures';
import { apiError } from '../helpers/fixtures';
import { fillEventForm, validEventEntry, validEventPayload } from '../helpers/forms';

vi.mock('../../api/admin');

function renderForm(event?: EventItem) {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  render(<EventForm event={event} onClose={onClose} onSaved={onSaved} />);
  return { onClose, onSaved, user: userEvent.setup() };
}

const submitButton = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  vi.resetAllMocks();
});

describe('EventForm - creating', () => {
  it('is an "Add event" dialog with every field, empty, and focus on the code', () => {
    renderForm();

    expect(screen.getByRole('dialog', { name: 'Add event' })).toBeInTheDocument();
    for (const label of ['Event code', 'Name', 'Venue', 'Date and time', 'Price (₹)', 'Seats available']) {
      expect(screen.getByLabelText(label)).toHaveValue('');
    }
    expect(screen.getByLabelText('Category')).toHaveValue('');
    expect(screen.getByLabelText('Event code')).toHaveFocus();
    expect(submitButton('Create event')).toBeEnabled();
  });

  it('offers the four categories after a placeholder', () => {
    renderForm();

    const options = within(screen.getByLabelText('Category')).getAllByRole('option');

    expect(options.map((option) => option.textContent)).toEqual([
      'Select a category',
      'Concert',
      'Conference',
      'Sports',
      'Theatre',
    ]);
  });

  it('creates the event with a normalised payload and reports it', async () => {
    const created = makeEvent({ id: 'event-new', code: 'CONF-2027' });
    vi.mocked(createEvent).mockResolvedValue(created);
    const { user, onSaved } = renderForm();

    await fillEventForm(user, validEventEntry);
    await user.click(submitButton('Create event'));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(created));
    expect(createEvent).toHaveBeenCalledWith(validEventPayload);
    expect(updateEvent).not.toHaveBeenCalled();
  });

  it('shows every problem of an empty form without calling the API', async () => {
    const { user } = renderForm();

    await user.click(submitButton('Create event'));

    for (const message of [
      'Enter an event code',
      'Enter the event name',
      'Enter the venue',
      'Choose a category',
      'Choose the date and time',
      'Enter a price in rupees (0 for a free event)',
      'Enter a whole number of seats',
    ]) {
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(screen.getByLabelText('Event code')).toBeInvalid();
    expect(screen.getByLabelText('Price (₹)')).toBeInvalid();
    expect(createEvent).not.toHaveBeenCalled();
  });

  it('rejects an invalid price and seat count', async () => {
    const { user } = renderForm();
    await fillEventForm(user, { ...validEventEntry, price: 'cheap', seats: '0' });

    await user.click(submitButton('Create event'));

    expect(screen.getByText('Enter an amount in rupees, like 499 or 499.50')).toBeInTheDocument();
    expect(screen.getByText('Add at least 1 seat')).toBeInTheDocument();
    expect(createEvent).not.toHaveBeenCalled();
  });

  it('allows a free event', async () => {
    vi.mocked(createEvent).mockResolvedValue(makeEvent());
    const { user } = renderForm();
    await fillEventForm(user, { ...validEventEntry, price: '0' });

    await user.click(submitButton('Create event'));

    await vi.waitFor(() => expect(createEvent).toHaveBeenCalledWith({ ...validEventPayload, price: 0 }));
  });

  it("shows the server's message when the code is already taken and lets the user fix it", async () => {
    vi.mocked(createEvent).mockRejectedValue(apiError(409, 'An event with code "CONF-2027" already exists'));
    const { user, onSaved } = renderForm();
    await fillEventForm(user, validEventEntry);

    await user.click(submitButton('Create event'));

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with code "CONF-2027" already exists');
    expect(screen.getByRole('dialog', { name: 'Add event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Event code')).toHaveValue('conf-2027');
    expect(submitButton('Create event')).toBeEnabled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('shows a fallback message for an unexpected error, never its raw text', async () => {
    vi.mocked(createEvent).mockRejectedValue(new Error('TypeError: x is undefined'));
    const { user } = renderForm();
    await fillEventForm(user, validEventEntry);

    await user.click(submitButton('Create event'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save the event. Please try again.');
    expect(screen.queryByText(/TypeError/)).not.toBeInTheDocument();
  });

  it('clears the old error when the user tries again', async () => {
    const retry = deferred<EventItem>();
    vi.mocked(createEvent)
      .mockRejectedValueOnce(apiError(409, 'An event with code "CONF-2027" already exists'))
      .mockReturnValueOnce(retry.promise);
    const { user } = renderForm();
    await fillEventForm(user, validEventEntry);
    await user.click(submitButton('Create event'));
    await screen.findByRole('alert');

    await user.click(submitButton('Create event'));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    retry.resolve(makeEvent());
  });

  it('disables everything while saving and sends the request only once', async () => {
    const pending = deferred<EventItem>();
    vi.mocked(createEvent).mockReturnValue(pending.promise);
    const { user, onClose, onSaved } = renderForm();
    await fillEventForm(user, validEventEntry);

    await user.click(submitButton('Create event'));
    await user.click(submitButton('Creating…'));
    await user.keyboard('{Escape}');

    expect(submitButton('Creating…')).toBeDisabled();
    expect(submitButton('Cancel')).toBeDisabled();
    expect(screen.getByLabelText('Event code')).toBeDisabled();
    expect(createEvent).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    pending.resolve(makeEvent());
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  });
});

describe('EventForm - editing', () => {
  const event = makeEvent({
    id: 'event-1',
    code: 'ROCK-1',
    name: 'Rock Night Live',
    venue: 'Phoenix Arena, Mumbai',
    category: 'concert',
    startsAt: new Date(2099, 5, 15, 19, 30).toISOString(),
    price: 149_950,
    seatsAvailable: 25,
  });

  it('is an "Edit event" dialog pre-filled with the event, without a seats field', () => {
    renderForm(event);

    expect(screen.getByRole('dialog', { name: 'Edit event' })).toBeInTheDocument();
    expect(screen.getByLabelText('Event code')).toHaveValue('ROCK-1');
    expect(screen.getByLabelText('Name')).toHaveValue('Rock Night Live');
    expect(screen.getByLabelText('Venue')).toHaveValue('Phoenix Arena, Mumbai');
    expect(screen.getByLabelText('Category')).toHaveValue('concert');
    expect(screen.getByLabelText('Date and time')).toHaveValue('2099-06-15T19:30');
    expect(screen.getByLabelText('Price (₹)')).toHaveValue('1499.50');
    expect(screen.queryByLabelText('Seats available')).not.toBeInTheDocument();
    expect(screen.getByText(/25 seats available now/)).toBeInTheDocument();
    expect(submitButton('Save changes')).toBeEnabled();
  });

  it('saves every editable field and reports the updated event', async () => {
    const updated = makeEvent({ id: 'event-1', name: 'Rock Night Revival' });
    vi.mocked(updateEvent).mockResolvedValue(updated);
    const { user, onSaved } = renderForm(event);

    await fillEventForm(user, { name: 'Rock Night Revival', price: '1200' });
    await user.click(submitButton('Save changes'));

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(updated));
    expect(updateEvent).toHaveBeenCalledWith('event-1', {
      code: 'ROCK-1',
      name: 'Rock Night Revival',
      venue: 'Phoenix Arena, Mumbai',
      category: 'concert',
      startsAt: event.startsAt,
      price: 120_000,
    });
    expect(createEvent).not.toHaveBeenCalled();
  });

  it('validates the same rules as creating', async () => {
    const { user } = renderForm(event);

    await fillEventForm(user, { name: '', price: 'free' });
    await user.click(submitButton('Save changes'));

    expect(screen.getByText('Enter the event name')).toBeInTheDocument();
    expect(screen.getByText('Enter an amount in rupees, like 499 or 499.50')).toBeInTheDocument();
    expect(updateEvent).not.toHaveBeenCalled();
  });

  it("shows the server's message when the update is refused", async () => {
    vi.mocked(updateEvent).mockRejectedValue(apiError(404, 'Event not found'));
    const { user, onSaved } = renderForm(event);

    await user.click(submitButton('Save changes'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event not found');
    expect(onSaved).not.toHaveBeenCalled();
    expect(submitButton('Save changes')).toBeEnabled();
  });

  it('keeps a category outside the standard four, so saving never changes it silently', () => {
    renderForm(makeEvent({ category: 'workshop' }));

    expect(screen.getByLabelText('Category')).toHaveValue('workshop');
    expect(within(screen.getByLabelText('Category')).getByRole('option', { name: 'Workshop' })).toBeInTheDocument();
  });
});

describe('EventForm - closing', () => {
  it('closes with Cancel without calling the API', async () => {
    const { user, onClose } = renderForm();

    await user.click(submitButton('Cancel'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(createEvent).not.toHaveBeenCalled();
  });

  it('closes with the Escape key', async () => {
    const { user, onClose } = renderForm();

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

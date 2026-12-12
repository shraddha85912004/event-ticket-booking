import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createEvent, updateEvent } from '../../api/admin';
import { uploadImage } from '../../api/uploads';
import { EventForm } from '../../components/EventForm';
import { resolveImageUrl } from '../../events/imageUrl';
import type { EventItem } from '../../types/api';
import { deferred, makeEvent } from '../helpers/eventFixtures';
import { apiError } from '../helpers/fixtures';
import { fillEventForm, validEventEntry, validEventPayload } from '../helpers/forms';

vi.mock('../../api/admin');
vi.mock('../../api/uploads');

function renderForm(event?: EventItem) {
  const onSaved = vi.fn();
  render(<EventForm event={event} onClose={vi.fn()} onSaved={onSaved} />);
  return { onSaved, user: userEvent.setup() };
}

const imageFile = (name = 'poster.png') =>
  new File([new Uint8Array([1, 2, 3])], name, { type: 'image/png' });
const fileInput = () => screen.getByLabelText('Upload image');
const urlInput = () => screen.getByLabelText('Image URL');
const submit = (name: string) => screen.getByRole('button', { name });

const existing = makeEvent({
  id: 'event-1',
  code: 'ROCK-1',
  name: 'Rock Night Live',
  venue: 'Phoenix Arena, Mumbai',
  category: 'concert',
  startsAt: new Date(2099, 5, 15, 19, 30).toISOString(),
  price: 149_900,
  seatsAvailable: 25,
  imageUrl: '/uploads/poster.png',
});

/** The payload sent to the nth call of a mocked API function. */
const payloadOf = (mock: unknown, callIndex = 0, argIndex = 0) =>
  (mock as { mock: { calls: unknown[][] } }).mock.calls[callIndex][argIndex] as Record<
    string,
    unknown
  >;

beforeEach(() => {
  vi.resetAllMocks();
});

describe('EventForm image - creating', () => {
  it('has an optional image control, empty at first', () => {
    renderForm();

    expect(fileInput()).toBeInTheDocument();
    expect(urlInput()).toHaveValue('');
    expect(submit('Create event')).toBeEnabled();
  });

  it('sends the uploaded image with the event', async () => {
    vi.mocked(uploadImage).mockResolvedValue('/uploads/new.png');
    vi.mocked(createEvent).mockResolvedValue(makeEvent());
    const { user } = renderForm();
    await fillEventForm(user, validEventEntry);

    await user.upload(fileInput(), imageFile());
    await vi.waitFor(() => expect(urlInput()).toHaveValue('/uploads/new.png'));
    await user.click(submit('Create event'));

    await vi.waitFor(() =>
      expect(createEvent).toHaveBeenCalledWith({
        ...validEventPayload,
        imageUrl: '/uploads/new.png',
      }),
    );
  });

  it('sends a pasted link, trimmed', async () => {
    vi.mocked(createEvent).mockResolvedValue(makeEvent());
    const { user } = renderForm();
    await fillEventForm(user, validEventEntry);

    await user.type(urlInput(), '  https://example.com/poster.png  ');
    await user.click(submit('Create event'));

    await vi.waitFor(() =>
      expect(createEvent).toHaveBeenCalledWith({
        ...validEventPayload,
        imageUrl: 'https://example.com/poster.png',
      }),
    );
  });

  it('sends no imageUrl at all when no image was chosen', async () => {
    vi.mocked(createEvent).mockResolvedValue(makeEvent());
    const { user } = renderForm();
    await fillEventForm(user, validEventEntry);

    await user.click(submit('Create event'));

    await vi.waitFor(() => expect(createEvent).toHaveBeenCalledTimes(1));
    expect(payloadOf(createEvent)).not.toHaveProperty('imageUrl');
  });

  it.each(['javascript:alert(1)', 'poster.png', 'ftp://example.com/p.png'])(
    'rejects the link "%s" without calling the API',
    async (link) => {
      const { user } = renderForm();
      await fillEventForm(user, validEventEntry);

      await user.type(urlInput(), link);
      await user.click(submit('Create event'));

      expect(screen.getByText('Enter a link starting with http:// or https://')).toBeInTheDocument();
      expect(urlInput()).toBeInvalid();
      expect(createEvent).not.toHaveBeenCalled();
    },
  );

  it('blocks saving while an image is uploading', async () => {
    const pending = deferred<string>();
    vi.mocked(uploadImage).mockReturnValue(pending.promise);
    const { user } = renderForm();

    await user.upload(fileInput(), imageFile());

    expect(await screen.findByRole('status')).toHaveTextContent('Uploading…');
    expect(submit('Create event')).toBeDisabled();

    pending.resolve('/uploads/new.png');
    await vi.waitFor(() => expect(submit('Create event')).toBeEnabled());
  });

  it('shows a failed upload inside the form without closing it or blocking another try', async () => {
    vi.mocked(uploadImage).mockRejectedValue(apiError(413, 'Images can be at most 5 MB'));
    const { user } = renderForm();

    await user.upload(fileInput(), imageFile());

    expect(await screen.findByRole('alert')).toHaveTextContent('Images can be at most 5 MB');
    expect(screen.getByRole('dialog', { name: 'Add event' })).toBeInTheDocument();
    expect(submit('Create event')).toBeEnabled();
  });
});

describe('EventForm image - editing', () => {
  it('shows the current image in the field and the preview', () => {
    renderForm(existing);

    expect(urlInput()).toHaveValue('/uploads/poster.png');
    expect(screen.getByRole('img', { name: 'Image preview' })).toHaveAttribute(
      'src',
      resolveImageUrl('/uploads/poster.png')!,
    );
  });

  it('keeps the image when the admin only edits something else', async () => {
    vi.mocked(updateEvent).mockResolvedValue(existing);
    const { user } = renderForm(existing);

    await fillEventForm(user, { name: 'Rock Night Revival' });
    await user.click(submit('Save changes'));

    await vi.waitFor(() => expect(updateEvent).toHaveBeenCalledTimes(1));
    expect(payloadOf(updateEvent, 0, 1)).toMatchObject({
      name: 'Rock Night Revival',
      imageUrl: '/uploads/poster.png',
    });
  });

  it('removes the image when it is cleared, by sending null', async () => {
    vi.mocked(updateEvent).mockResolvedValue(existing);
    const { user } = renderForm(existing);

    await user.click(screen.getByRole('button', { name: 'Remove image' }));
    await user.click(submit('Save changes'));

    await vi.waitFor(() => expect(updateEvent).toHaveBeenCalledTimes(1));
    expect(payloadOf(updateEvent, 0, 1).imageUrl).toBeNull();
  });

  it('replaces the image with a newly uploaded one', async () => {
    vi.mocked(uploadImage).mockResolvedValue('/uploads/replacement.png');
    vi.mocked(updateEvent).mockResolvedValue(existing);
    const { user } = renderForm(existing);

    await user.upload(fileInput(), imageFile());
    await vi.waitFor(() => expect(urlInput()).toHaveValue('/uploads/replacement.png'));
    await user.click(submit('Save changes'));

    await vi.waitFor(() => expect(updateEvent).toHaveBeenCalledTimes(1));
    expect(payloadOf(updateEvent, 0, 1).imageUrl).toBe('/uploads/replacement.png');
  });

  it('sends no imageUrl for an event that had none and still has none', async () => {
    vi.mocked(updateEvent).mockResolvedValue(existing);
    const { user } = renderForm({ ...existing, imageUrl: null });

    await user.click(submit('Save changes'));

    await vi.waitFor(() => expect(updateEvent).toHaveBeenCalledTimes(1));
    expect(payloadOf(updateEvent, 0, 1)).not.toHaveProperty('imageUrl');
  });
});

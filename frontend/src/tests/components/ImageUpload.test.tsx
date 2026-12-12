import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { uploadImage } from '../../api/uploads';
import { ImageUpload } from '../../components/ImageUpload';
import { MAX_IMAGE_BYTES, resolveImageUrl } from '../../events/imageUrl';
import { deferred } from '../helpers/eventFixtures';
import { apiError } from '../helpers/fixtures';

vi.mock('../../api/uploads');

interface HarnessProps {
  initial?: string;
  error?: string;
  onChange?: (value: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

/** ImageUpload is controlled, so the tests hold its value the way EventForm does. */
function Harness({ initial = '', error, onChange, onUploadingChange }: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <ImageUpload
      value={value}
      error={error}
      onUploadingChange={onUploadingChange}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

function renderControl(props: HarnessProps = {}) {
  const onChange = vi.fn();
  const onUploadingChange = vi.fn();
  render(<Harness {...props} onChange={onChange} onUploadingChange={onUploadingChange} />);
  return { onChange, onUploadingChange, user: userEvent.setup() };
}

const fileInput = () => screen.getByLabelText('Upload image');
const urlInput = () => screen.getByLabelText('Image URL');
const preview = () => screen.getByRole('img', { name: 'Image preview' });
const imageFile = (name = 'poster.png', type = 'image/png') =>
  new File([new Uint8Array([1, 2, 3])], name, { type });

beforeEach(() => {
  vi.resetAllMocks();
});

describe('ImageUpload - content', () => {
  it('offers a file picker for the accepted types and an empty URL field, with no preview', () => {
    renderControl();

    expect(fileInput()).toHaveAttribute('type', 'file');
    expect(fileInput()).toHaveAttribute('accept', 'image/png,image/jpeg,image/webp');
    expect(urlInput()).toHaveValue('');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove image' })).not.toBeInTheDocument();
  });

  it('shows a preview of the current image with a way to remove it', () => {
    renderControl({ initial: '/uploads/poster.png' });

    expect(urlInput()).toHaveValue('/uploads/poster.png');
    expect(preview()).toHaveAttribute('src', resolveImageUrl('/uploads/poster.png')!);
    expect(screen.getByRole('button', { name: 'Remove image' })).toBeEnabled();
  });

  it('shows the validation error passed in and marks the field invalid', () => {
    renderControl({ error: 'Enter a link starting with http:// or https://' });

    expect(screen.getByText('Enter a link starting with http:// or https://')).toBeInTheDocument();
    expect(urlInput()).toBeInvalid();
  });
});

describe('ImageUpload - pasting a link', () => {
  it('reports every change and previews the link', async () => {
    const { user, onChange } = renderControl();

    await user.type(urlInput(), 'https://example.com/p.png');

    expect(onChange).toHaveBeenLastCalledWith('https://example.com/p.png');
    expect(preview()).toHaveAttribute('src', 'https://example.com/p.png');
  });

  it('removes the image with the Remove button', async () => {
    const { user, onChange } = renderControl({ initial: '/uploads/poster.png' });

    await user.click(screen.getByRole('button', { name: 'Remove image' }));

    expect(onChange).toHaveBeenLastCalledWith('');
    expect(urlInput()).toHaveValue('');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('says so when the previewed image cannot be loaded, and recovers when the link changes', async () => {
    const { user } = renderControl({ initial: 'https://example.com/broken.png' });

    fireEvent.error(preview());

    expect(screen.getByText('This image could not be loaded')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Image preview' })).not.toBeInTheDocument();

    await user.type(urlInput(), 'x');

    expect(screen.queryByText('This image could not be loaded')).not.toBeInTheDocument();
    expect(preview()).toBeInTheDocument();
  });
});

describe('ImageUpload - uploading a file', () => {
  it('uploads the chosen file and puts the returned url in the field', async () => {
    vi.mocked(uploadImage).mockResolvedValue('/uploads/new.png');
    const { user, onChange } = renderControl();

    await user.upload(fileInput(), imageFile());

    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith('/uploads/new.png'));
    expect(vi.mocked(uploadImage).mock.calls[0][0].name).toBe('poster.png');
    expect(urlInput()).toHaveValue('/uploads/new.png');
    expect(preview()).toHaveAttribute('src', resolveImageUrl('/uploads/new.png')!);
  });

  it('shows progress, locks the controls while uploading and reports the busy state', async () => {
    const pending = deferred<string>();
    vi.mocked(uploadImage).mockReturnValue(pending.promise);
    const { user, onUploadingChange } = renderControl();

    await user.upload(fileInput(), imageFile());

    expect(await screen.findByRole('status')).toHaveTextContent('Uploading…');
    expect(onUploadingChange).toHaveBeenLastCalledWith(true);
    expect(urlInput()).toBeDisabled();
    expect(fileInput()).toBeDisabled();

    pending.resolve('/uploads/new.png');
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(onUploadingChange).toHaveBeenLastCalledWith(false);
    expect(urlInput()).toBeEnabled();
  });

  it("shows the server's message when the upload is refused, keeping the current image", async () => {
    vi.mocked(uploadImage).mockRejectedValue(
      apiError(415, 'Only PNG, JPEG and WebP images are accepted'),
    );
    const { user, onChange, onUploadingChange } = renderControl({
      initial: 'https://example.com/old.png',
    });

    await user.upload(fileInput(), imageFile());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only PNG, JPEG and WebP images are accepted',
    );
    expect(urlInput()).toHaveValue('https://example.com/old.png');
    expect(onChange).not.toHaveBeenCalled();
    expect(onUploadingChange).toHaveBeenLastCalledWith(false);
    expect(urlInput()).toBeEnabled();
  });

  it('shows a fallback message for an unexpected error, never its raw text', async () => {
    vi.mocked(uploadImage).mockRejectedValue(new Error('TypeError: x is undefined'));
    const { user } = renderControl();

    await user.upload(fileInput(), imageFile());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not upload the image. Please try again.',
    );
    expect(screen.queryByText(/TypeError/)).not.toBeInTheDocument();
  });

  it('clears the message after a successful retry', async () => {
    vi.mocked(uploadImage)
      .mockRejectedValueOnce(apiError(415, 'Only PNG, JPEG and WebP images are accepted'))
      .mockResolvedValueOnce('/uploads/new.png');
    const { user } = renderControl();
    await user.upload(fileInput(), imageFile('first.png'));
    await screen.findByRole('alert');

    await user.upload(fileInput(), imageFile('second.png'));

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(urlInput()).toHaveValue('/uploads/new.png');
  });
});

describe('ImageUpload - files rejected before uploading', () => {
  // applyAccept is off so the tests can pick files the dialog would normally filter out
  const pick = (file: File) => userEvent.setup({ applyAccept: false }).upload(fileInput(), file);

  it.each([
    ['a PDF', imageFile('doc.pdf', 'application/pdf')],
    ['a GIF', imageFile('anim.gif', 'image/gif')],
    ['an SVG', imageFile('logo.svg', 'image/svg+xml')],
    ['a file without a type', imageFile('mystery', '')],
  ])('rejects %s without calling the API', async (_label, file) => {
    const { onChange } = renderControl();

    await pick(file);

    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PNG, JPEG or WebP image');
    expect(uploadImage).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('rejects a file over 5 MB', async () => {
    renderControl();
    const tooBig = imageFile();
    Object.defineProperty(tooBig, 'size', { value: MAX_IMAGE_BYTES + 1 });

    await pick(tooBig);

    expect(await screen.findByRole('alert')).toHaveTextContent('Images can be at most 5 MB');
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('accepts a file of exactly 5 MB', async () => {
    vi.mocked(uploadImage).mockResolvedValue('/uploads/big.png');
    renderControl();
    const exact = imageFile();
    Object.defineProperty(exact, 'size', { value: MAX_IMAGE_BYTES });

    await pick(exact);

    await waitFor(() => expect(uploadImage).toHaveBeenCalledTimes(1));
  });
});

import { ChangeEvent, useState } from 'react';
import { getErrorMessage } from '../api/errors';
import { uploadImage } from '../api/uploads';
import { IMAGE_MIME_TYPES, resolveImageUrl, validateImageFile } from '../events/imageUrl';
import { FormField } from './FormField';

interface ImageUploadProps {
  /** Current image path or URL; empty string means no image. */
  value: string;
  onChange: (value: string) => void;
  /** Validation message for the URL input, owned by the parent form. */
  error?: string;
  /** Lets the form disable submit while an upload is in flight. */
  onUploadingChange?: (uploading: boolean) => void;
}

const FILE_INPUT_ID = 'image-upload-file';

/** Combined file picker and URL input with preview, client validation and remove control. */
export function ImageUpload({ value, onChange, error, onUploadingChange }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = resolveImageUrl(value);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // allow re-selecting the same file
    if (!file) return;

    setUploadError(null);
    const problem = validateImageFile(file);
    if (problem) {
      setUploadError(problem);
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    try {
      onChange(await uploadImage(file));
    } catch (failure) {
      setUploadError(getErrorMessage(failure, 'Could not upload the image. Please try again.'));
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={FILE_INPUT_ID}
          type="file"
          accept={IMAGE_MIME_TYPES.join(',')}
          disabled={uploading}
          onChange={handleFile}
          className="peer sr-only"
        />
        <label
          htmlFor={FILE_INPUT_ID}
          className="cursor-pointer rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 peer-focus-visible:ring-2 peer-focus-visible:ring-violet-300 peer-disabled:cursor-not-allowed peer-disabled:opacity-50"
        >
          Upload image
        </label>
        <span className="text-xs text-slate-500">PNG, JPEG or WebP, up to 5 MB</span>
        {uploading && (
          <p role="status" className="text-sm font-medium text-violet-700">
            Uploading…
          </p>
        )}
      </div>

      {uploadError && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {uploadError}
        </p>
      )}

      <FormField
        id="image-url"
        label="Image URL"
        inputMode="url"
        autoComplete="off"
        placeholder="https://…"
        value={value}
        disabled={uploading}
        onChange={(event) => {
          setUploadError(null);
          onChange(event.target.value);
        }}
        error={error}
      />

      {value.trim() !== '' && (
        <div className="flex items-center gap-3">
          {src && src !== failedSrc && (
            <img
              src={src}
              alt="Image preview"
              onError={() => setFailedSrc(src)}
              className="h-20 w-32 rounded-lg object-cover ring-1 ring-slate-200"
            />
          )}
          {src && src === failedSrc && (
            <p className="text-sm text-amber-700">This image could not be loaded</p>
          )}
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={uploading}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
          >
            Remove image
          </button>
        </div>
      )}
    </div>
  );
}

import { FormEvent, useState } from 'react';
import { createEvent, updateEvent } from '../api/admin';
import { getErrorMessage } from '../api/errors';
import {
  emptyEventForm,
  EventFormErrors,
  EventFormValues,
  toEventInput,
  toEventUpdateInput,
  toFormValues,
  validateEventForm,
} from '../events/eventForm';
import { EVENT_CATEGORIES } from '../events/filters';
import { imageUrlPayload, validateImageUrl } from '../events/imageUrl';
import type { EventItem } from '../types/api';
import { formatCount } from '../utils/format';
import { FormField } from './FormField';
import { ImageUpload } from './ImageUpload';
import { Modal } from './Modal';
import { SelectField } from './SelectField';

interface EventFormProps {
  event?: EventItem;
  onClose: () => void;
  onSaved: (event: EventItem) => void;
}

const formatCategoryLabel = (category: string) =>
  category ? category.charAt(0).toUpperCase() + category.slice(1) : category;

/** Create/edit event modal dialog with client validation and server error handling. */
export function EventForm({ event, onClose, onSaved }: EventFormProps) {
  const mode = event ? 'edit' : 'create';
  const [values, setValues] = useState<EventFormValues>(() =>
    event ? toFormValues(event) : emptyEventForm,
  );
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [imageUrl, setImageUrl] = useState(event?.imageUrl ?? '');
  const [imageError, setImageError] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const categories: string[] = [...EVENT_CATEGORIES];
  if (event && !categories.includes(event.category)) {
    categories.push(event.category);
  }

  function updateField<K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (submitting || uploading) return;

    const nextErrors = validateEventForm(values, mode);
    const imageProblem = validateImageUrl(imageUrl);
    setErrors(nextErrors);
    setImageError(imageProblem ?? undefined);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0 || imageProblem) return;

    const image = imageUrlPayload(imageUrl, event?.imageUrl);
    const imageFields = image === undefined ? {} : { imageUrl: image };

    setSubmitting(true);
    try {
      const saved = event
        ? await updateEvent(event.id, { ...toEventUpdateInput(values), ...imageFields })
        : await createEvent({ ...toEventInput(values), ...imageFields });
      onSaved(saved);
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not save the event. Please try again.'));
      setSubmitting(false);
    }
  }

  const submitLabel = event
    ? submitting
      ? 'Saving…'
      : 'Save changes'
    : submitting
      ? 'Creating…'
      : 'Create event';

  return (
    <Modal
      title={event ? 'Edit event' : 'Add event'}
      titleId="event-form-title"
      onClose={onClose}
      busy={submitting}
      maxWidthClass="max-w-lg"
    >
      <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="event-code"
            label="Event code"
            value={values.code}
            onChange={(e) => updateField('code', e.target.value)}
            error={errors.code}
            disabled={submitting}
            autoFocus
          />

          <SelectField
            id="event-category"
            label="Category"
            value={values.category}
            onChange={(e) => updateField('category', e.target.value)}
            error={errors.category}
            disabled={submitting}
          >
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {formatCategoryLabel(category)}
              </option>
            ))}
          </SelectField>
        </div>

        <FormField
          id="event-name"
          label="Name"
          value={values.name}
          onChange={(e) => updateField('name', e.target.value)}
          error={errors.name}
          disabled={submitting}
        />

        <FormField
          id="event-venue"
          label="Venue"
          value={values.venue}
          onChange={(e) => updateField('venue', e.target.value)}
          error={errors.venue}
          disabled={submitting}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="event-starts-at"
            label="Date and time"
            type="datetime-local"
            value={values.startsAt}
            onChange={(e) => updateField('startsAt', e.target.value)}
            error={errors.startsAt}
            disabled={submitting}
          />

          <FormField
            id="event-price"
            label="Price (₹)"
            inputMode="decimal"
            value={values.price}
            onChange={(e) => updateField('price', e.target.value)}
            error={errors.price}
            disabled={submitting}
          />
        </div>

        {event ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {`${formatCount(event.seatsAvailable)} ${
              event.seatsAvailable === 1 ? 'seat' : 'seats'
            } available now`}
          </p>
        ) : (
          <FormField
            id="event-seats"
            label="Seats available"
            inputMode="numeric"
            value={values.seatsAvailable}
            onChange={(e) => updateField('seatsAvailable', e.target.value)}
            error={errors.seatsAvailable}
            disabled={submitting}
          />
        )}

        <ImageUpload
          value={imageUrl}
          onChange={(next) => {
            setImageUrl(next);
            setImageError(undefined);
          }}
          onUploadingChange={setUploading}
          error={imageError}
        />

        {submitError && (
          <p
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {submitError}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

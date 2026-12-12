import { FormEvent, useState } from 'react';
import { addSeats } from '../api/admin';
import { getErrorMessage } from '../api/errors';
import { MAX_SEATS, validateSeatCount } from '../events/seats';
import type { EventItem } from '../types/api';
import { formatCount } from '../utils/format';
import { FormField } from './FormField';
import { Modal } from './Modal';

interface AddSeatsModalProps {
  event: EventItem;
  onClose: () => void;
  onAdded: (event: EventItem) => void;
}

/** Modal dialog for admins to add seats to an event up to the 10,00,000 total cap. */
export function AddSeatsModal({ event, onClose, onAdded }: AddSeatsModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const remaining = Math.max(0, MAX_SEATS - event.seatsAvailable);
  const tooManyMessage = `This event can take at most ${formatCount(remaining)} more ${
    remaining === 1 ? 'seat' : 'seats'
  }`;

  const previewError = validateSeatCount(value, remaining, tooManyMessage);
  const previewTotal =
    previewError === null ? event.seatsAvailable + Number(value.trim()) : null;

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (submitting) return;

    const validationError = validateSeatCount(value, remaining, tooManyMessage);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setSubmitError(null);
    setSubmitting(true);
    try {
      const updated = await addSeats(event.id, Number(value.trim()));
      onAdded(updated);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Could not add the seats. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Add seats" titleId="add-seats-title" onClose={onClose} busy={submitting}>
      <p className="mt-1 font-semibold text-slate-800">{event.name}</p>
      <p className="text-sm text-slate-600">
        {`${formatCount(event.seatsAvailable)} ${
          event.seatsAvailable === 1 ? 'seat' : 'seats'
        } available now`}
      </p>

      <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-4">
        <FormField
          id="seats-to-add"
          label="Seats to add"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={error ?? undefined}
          disabled={submitting}
          autoFocus
        />

        {previewTotal !== null && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
            {`New total: ${formatCount(previewTotal)} seats`}
          </p>
        )}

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
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

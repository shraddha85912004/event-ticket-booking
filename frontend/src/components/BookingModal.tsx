import { FormEvent, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../api/errors';
import { bookEvent } from '../api/events';
import type { Booking, EventItem } from '../types/api';
import { formatDateTime, formatPrice } from '../utils/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

function validateTickets(value: string, seatsAvailable: number): string | null {
  const text = value.trim();
  if (!/^-?\d+$/.test(text)) return 'Enter a whole number of tickets';
  const tickets = Number(text);
  if (tickets < 1) return 'Book at least 1 ticket';
  if (tickets > seatsAvailable) {
    return `You can book at most ${seatsAvailable} ${seatsAvailable === 1 ? 'ticket' : 'tickets'}`;
  }
  return null;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [value, setValue] = useState('1');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validationError = validateTickets(value, event.seatsAvailable);
  const current = /^-?\d+$/.test(value.trim()) ? Number(value) : null;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(keyEvent: KeyboardEvent) {
      if (keyEvent.key === 'Escape' && !submitting) onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [submitting, onClose]);

  function step(delta: number) {
    if (current === null) return;
    setValue(String(Math.min(event.seatsAvailable, Math.max(1, current + delta))));
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (submitting || validationError) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      onBooked(await bookEvent(event.id, Number(value)));
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not complete the booking. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="booking-title" className="text-xl font-bold text-slate-900">
          Book tickets
        </h2>
        <p className="mt-1 font-semibold text-slate-800">{event.name}</p>
        <p className="text-sm text-slate-600">{event.venue}</p>
        <p className="text-sm text-slate-600">{formatDateTime(event.startsAt)}</p>
        <p className="mt-2 text-sm text-slate-600">{`${formatPrice(event.price)} per ticket`}</p>

        <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="ticket-count" className="block text-sm font-medium text-slate-700">
              Number of tickets
            </label>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={submitting || current === null || current <= 1}
                onClick={() => step(-1)}
                className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                −
              </button>
              <input
                ref={inputRef}
                id="ticket-count"
                type="number"
                inputMode="numeric"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={value}
                disabled={submitting}
                onChange={(changeEvent) => setValue(changeEvent.target.value)}
                aria-invalid={validationError ? true : undefined}
                aria-describedby={validationError ? 'ticket-count-error' : undefined}
                className="h-10 w-24 rounded-lg border border-slate-300 px-3 text-center text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 aria-[invalid=true]:border-rose-400"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={submitting || current === null || current >= event.seatsAvailable}
                onClick={() => step(1)}
                className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                +
              </button>
            </div>
            {validationError && (
              <p id="ticket-count-error" className="mt-1 text-sm text-rose-600">
                {validationError}
              </p>
            )}
          </div>

          <p className="text-lg font-semibold text-slate-900">
            Total: <span>{validationError ? '—' : formatPrice(event.price * Number(value))}</span>
          </p>

          {submitError && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {submitError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || validationError !== null}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

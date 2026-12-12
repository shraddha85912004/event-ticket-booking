import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../api/bookings';
import { getErrorMessage } from '../api/errors';
import { BookingCard } from '../components/BookingCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { BookingWithEvent } from '../types/api';

type Status = 'loading' | 'ready' | 'error';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [bookingToCancel, setBookingToCancel] = useState<BookingWithEvent | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++latestRequest.current;
    if (!silent) setStatus('loading');
    try {
      const result = await getMyBookings();
      if (requestId !== latestRequest.current) return;
      setBookings(result);
      setStatus('ready');
    } catch (error) {
      if (silent || requestId !== latestRequest.current) return;
      setErrorMessage(getErrorMessage(error, 'Could not load your bookings. Please try again.'));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmCancel(booking: BookingWithEvent) {
    try {
      await cancelBooking(booking.id);
    } catch (error) {
      void load({ silent: true });
      throw error;
    }
    setNotice(`Your booking for ${booking.event.name} was cancelled.`);
    void load({ silent: true });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">My bookings</h1>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800 ring-1 ring-emerald-200">
          {notice}
        </p>
      )}

      {status === 'loading' && (
        <p aria-live="polite" className="text-slate-600">
          Loading your bookings…
        </p>
      )}

      {status === 'error' && (
        <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-rose-800 ring-1 ring-rose-200">
          <p>{errorMessage}</p>
          <button type="button" onClick={() => void load()} className="mt-2 font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && bookings.length === 0 && (
        <div className="rounded-xl bg-white px-4 py-10 text-center ring-1 ring-slate-200">
          <p className="text-slate-600">You haven't booked any events yet.</p>
          <Link to="/" className="mt-3 inline-block font-semibold text-indigo-600 hover:text-indigo-500">
            Browse events
          </Link>
        </div>
      )}

      {status === 'ready' && bookings.length > 0 && (
        <ul className="grid gap-6 md:grid-cols-2">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} onCancel={setBookingToCancel} />
            </li>
          ))}
        </ul>
      )}

      {bookingToCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Cancel your ${bookingToCancel.tickets} ${
            bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'
          } for ${bookingToCancel.event.name}? The tickets will go back on sale.`}
          confirmLabel="Yes, cancel booking"
          pendingLabel="Cancelling…"
          cancelLabel="Keep booking"
          errorFallback="Could not cancel the booking. Please try again."
          onConfirm={() => confirmCancel(bookingToCancel)}
          onClose={() => setBookingToCancel(null)}
        />
      )}
    </div>
  );
}

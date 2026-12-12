import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Ticket,
  TicketCheck,
} from 'lucide-react';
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
    <div className="relative isolate min-h-screen w-full min-w-0 space-y-7 pb-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-32 -top-40 h-[450px] w-[450px] rounded-full bg-violet-300/30 blur-[120px]" />
        <div className="absolute -left-32 top-40 h-[350px] w-[350px] rounded-full bg-indigo-200/30 blur-[100px]" />
      </div>

      <section className="relative overflow-hidden rounded-[28px] border border-violet-100 bg-gradient-to-br from-violet-100 via-indigo-50 to-white px-6 py-9 sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[50px] border-violet-300/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-20 h-64 w-64 rounded-full bg-purple-300/20 blur-3xl"
        />
        <Ticket
          size={180}
          strokeWidth={0.8}
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 -rotate-12 text-violet-300/30 sm:block"
        />

        <div className="relative flex items-center gap-4 sm:gap-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-200 sm:h-16 sm:w-16">
            <TicketCheck size={29} aria-hidden="true" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            My{' '}
            <span className="bg-gradient-to-r from-violet-700 to-indigo-500 bg-clip-text text-transparent">
              bookings
            </span>
          </h1>
        </div>
      </section>

      {notice && (
        <p
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium leading-relaxed text-emerald-800 shadow-sm"
        >
          <CheckCircle2 size={21} aria-hidden="true" className="shrink-0 text-emerald-600" />
          {notice}
        </p>
      )}

      {status === 'loading' && (
        <div className="space-y-5">
          <p
            aria-live="polite"
            className="flex items-center gap-2.5 text-sm font-medium text-slate-600"
          >
            <Loader2 size={20} aria-hidden="true" className="animate-spin text-violet-600" />
            Loading your bookings…
          </p>

          <div aria-hidden="true" className="grid animate-pulse gap-6 md:grid-cols-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-[24px] border border-violet-100 bg-white shadow-sm"
              >
                <div className="h-1.5 bg-violet-200" />
                <div className="space-y-4 p-6">
                  <div className="flex justify-between gap-4">
                    <div className="h-5 w-2/3 rounded-lg bg-slate-200" />
                    <div className="h-6 w-20 rounded-full bg-violet-100" />
                  </div>
                  <div className="h-4 w-1/2 rounded-lg bg-slate-100" />
                  <div className="h-4 w-2/3 rounded-lg bg-slate-100" />
                  <div className="h-20 rounded-2xl bg-violet-50" />
                  <div className="flex items-center justify-between border-t border-dashed border-violet-100 pt-4">
                    <div className="h-4 w-32 rounded-lg bg-slate-100" />
                    <div className="h-9 w-20 rounded-xl bg-violet-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-[24px] border border-rose-200 bg-rose-50/80 p-6 text-rose-800 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertCircle size={22} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p className="text-sm font-medium leading-relaxed">{errorMessage}</p>
          </div>

          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-95"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && bookings.length === 0 && (
        <div className="relative overflow-hidden rounded-[28px] border border-white bg-white/90 px-6 py-16 text-center shadow-[0_4px_24px_rgba(79,46,160,0.08)] sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-56 w-56 -translate-x-1/2 rounded-full bg-violet-100/60 blur-3xl"
          />

          <div className="relative">
            <div className="mx-auto mb-6 flex h-24 w-24 -rotate-6 items-center justify-center rounded-[28px] bg-gradient-to-br from-violet-100 to-indigo-50 text-violet-600 shadow-sm">
              <Ticket size={44} strokeWidth={1.5} aria-hidden="true" />
            </div>

            <p className="text-base font-semibold text-slate-700">
              You haven&apos;t booked any events yet.
            </p>

            <Link
              to="/"
              className="group mt-6 inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition-all hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-300"
            >
              Browse events
              <ArrowRight
                size={17}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      )}

      {status === 'ready' && bookings.length > 0 && (
        <ul className="grid min-w-0 gap-6 md:grid-cols-2">
          {bookings.map((booking) => (
            <li key={booking.id} className="min-w-0">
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

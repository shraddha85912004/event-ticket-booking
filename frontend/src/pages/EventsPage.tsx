import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../api/errors';
import { listUpcoming, searchEvents } from '../api/events';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { SearchBar } from '../components/SearchBar';
import {
  emptyFilters,
  EventFilters,
  hasActiveFilters,
  toSearchParams,
} from '../events/filters';
import type { Booking, EventItem } from '../types/api';
import { formatPrice } from '../utils/format';

type Status = 'loading' | 'ready' | 'error';

export function EventsPage() {
  const [filters, setFilters] = useState<EventFilters>(emptyFilters);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(
    async (applied: EventFilters, { silent = false } = {}) => {
      const requestId = ++latestRequest.current;
      if (!silent) setStatus('loading');

      try {
        const result = hasActiveFilters(applied)
          ? await searchEvents(toSearchParams(applied))
          : await listUpcoming();
        if (requestId !== latestRequest.current) return;
        setEvents(result);
        setStatus('ready');
      } catch (error) {
        if (silent || requestId !== latestRequest.current) return;
        setErrorMessage(
          getErrorMessage(error, 'Could not load events. Please try again.'),
        );
        setStatus('error');
      }
    },
    [],
  );

  useEffect(() => {
    void load(emptyFilters);
  }, [load]);

  function handleSearch(next: EventFilters) {
    setFilters(next);
    setNotice(null);
    void load(next);
  }

  function handleBooked(booking: Booking) {
    const booked = selectedEvent;
    setSelectedEvent(null);
    if (booked) {
      const ticketWord = booking.tickets === 1 ? 'ticket' : 'tickets';
      setNotice(
        `Booked ${booking.tickets} ${ticketWord} for ${booked.name}. Total: ${formatPrice(
          booking.totalPrice,
        )}.`,
      );
    }
    void load(filters, { silent: true });
  }

  return (
    <div className="relative isolate min-h-screen pb-16">
      {/* Background decorative gradients */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-32 -top-40 h-[500px] w-[500px] rounded-full bg-violet-300/30 blur-[120px]" />
        <div className="absolute -left-40 top-40 h-[400px] w-[400px] rounded-full bg-indigo-200/40 blur-[120px]" />
      </div>

      {/* Hero Section */}
      <section className="relative mb-8 overflow-hidden rounded-[28px] border border-violet-100 bg-gradient-to-br from-violet-100 via-indigo-50 to-white px-7 py-12 sm:px-12">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-cover bg-center lg:block"
          style={{
            backgroundImage: `
              linear-gradient(
                to right,
                #ede9fe 0%,
                rgba(237, 233, 254, 0.5) 40%,
                rgba(109, 40, 217, 0.15) 100%
              ),
              url('https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80')
            `,
          }}
        />
        <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full border-[60px] border-violet-300/20" />
        <div className="pointer-events-none absolute -bottom-40 right-24 h-80 w-80 rounded-full bg-purple-300/20 blur-3xl" />

        <div className="relative z-10">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-violet-600" />
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-violet-700">
              Explore &amp; Book
            </span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            Upcoming{' '}
            <span className="bg-gradient-to-r from-violet-700 to-indigo-500 bg-clip-text text-transparent">
              events
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Discover exciting events, book your favourite experiences, and create unforgettable
            memories.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {['Live Music', 'Sports', 'Theatre', 'Conferences'].map((category) => (
              <span
                key={category}
                className="rounded-full border border-white bg-white/70 px-4 py-2 text-xs font-medium text-violet-800 shadow-sm backdrop-blur-md"
              >
                {category}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Booking Success Notification */}
      {notice && (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold">
              ✓
            </span>
            <p className="text-sm font-medium">{notice}</p>
          </div>

          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            View my bookings
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Search Section */}
      <section className="mb-10 rounded-[24px] border border-white bg-white/80 p-5 shadow-lg shadow-indigo-100/50 backdrop-blur-xl sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">Find your next experience</h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore events by category, location, date and budget.
          </p>
        </div>

        <SearchBar onSearch={handleSearch} />
      </section>

      {/* Results Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {hasActiveFilters(filters) ? 'Search results' : 'Discover events'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">Find something worth looking forward to.</p>
        </div>

        {status === 'ready' && (
          <span className="rounded-full border border-violet-100 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700">
            {events.length} {events.length === 1 ? 'event' : 'events'} found
          </span>
        )}
      </div>

      {/* Loading Skeleton */}
      {status === 'loading' && (
        <div
          aria-live="polite"
          aria-label="Loading events"
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          <p className="sr-only">Loading events…</p>
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="animate-pulse overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm"
            >
              <div className="h-44 bg-gradient-to-r from-violet-100 to-indigo-100" />
              <div className="space-y-4 p-5">
                <div className="h-5 w-3/4 rounded-lg bg-slate-200" />
                <div className="h-4 w-1/2 rounded-lg bg-slate-100" />
                <div className="h-4 w-2/3 rounded-lg bg-slate-100" />
                <div className="flex items-center justify-between pt-4">
                  <div className="h-4 w-24 rounded-lg bg-slate-100" />
                  <div className="h-10 w-28 rounded-xl bg-violet-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <div
          role="alert"
          className="rounded-3xl border border-rose-100 bg-white p-12 text-center shadow-sm"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-2xl text-rose-600">
            !
          </div>
          <h3 className="text-xl font-bold text-slate-900">Something went wrong</h3>
          <p className="mt-2 text-sm text-slate-500">{errorMessage}</p>
          <button
            type="button"
            onClick={() => void load(filters)}
            className="mt-6 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty State */}
      {status === 'ready' && events.length === 0 && (
        <div className="rounded-3xl border border-slate-100 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-violet-50 text-4xl">
            🎟️
          </div>
          <h3 className="text-xl font-bold text-slate-900">No events found</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            {hasActiveFilters(filters)
              ? 'No events match your search. Try changing or resetting the filters.'
              : 'No upcoming events yet. Check back soon!'}
          </p>
          {hasActiveFilters(filters) && (
            <button
              type="button"
              onClick={() => handleSearch(emptyFilters)}
              className="mt-6 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              Explore all events
            </button>
          )}
        </div>
      )}

      {/* Event Cards */}
      {status === 'ready' && events.length > 0 && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <li key={event.id} className="min-w-0 transition duration-300 hover:-translate-y-1">
              <EventCard event={event} onBook={setSelectedEvent} />
            </li>
          ))}
        </ul>
      )}

      {/* Booking Modal */}
      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}

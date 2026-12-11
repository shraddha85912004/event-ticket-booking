import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../api/errors';
import { listUpcoming, searchEvents } from '../api/events';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { SearchBar } from '../components/SearchBar';
import { emptyFilters, EventFilters, hasActiveFilters, toSearchParams } from '../events/filters';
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

  const load = useCallback(async (applied: EventFilters, { silent = false } = {}) => {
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
      setErrorMessage(getErrorMessage(error, 'Could not load events. Please try again.'));
      setStatus('error');
    }
  }, []);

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
        `Booked ${booking.tickets} ${ticketWord} for ${booked.name}. Total: ${formatPrice(booking.totalPrice)}.`,
      );
    }
    void load(filters, { silent: true });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Upcoming events</h1>

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800 ring-1 ring-emerald-200">
          {notice}{' '}
          <Link to="/bookings" className="font-semibold underline">
            View my bookings
          </Link>
        </p>
      )}

      <SearchBar onSearch={handleSearch} />

      {status === 'loading' && <p aria-live="polite" className="text-slate-600">Loading events…</p>}

      {status === 'error' && (
        <div role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-rose-800 ring-1 ring-rose-200">
          <p>{errorMessage}</p>
          <button
            type="button"
            onClick={() => void load(filters)}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && events.length === 0 && (
        <p className="rounded-xl bg-white px-4 py-10 text-center text-slate-600 ring-1 ring-slate-200">
          {hasActiveFilters(filters)
            ? 'No events match your search. Try changing or resetting the filters.'
            : 'No upcoming events yet. Check back soon!'}
        </p>
      )}

      {status === 'ready' && events.length > 0 && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <li key={event.id}>
              <EventCard event={event} onBook={setSelectedEvent} />
            </li>
          ))}
        </ul>
      )}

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

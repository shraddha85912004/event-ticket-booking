import type { EventItem } from '../types/api';
import { formatDateTime, formatPrice } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  now?: Date;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-100 text-violet-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-rose-100 text-rose-700',
};

export function EventCard({ event, onBook, now = new Date() }: EventCardProps) {
  const hasStarted = new Date(event.startsAt).getTime() <= now.getTime();
  const soldOut = event.seatsAvailable === 0;
  const unavailableReason = hasStarted ? 'Event started' : soldOut ? 'Sold out' : null;
  const seatsText = `${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'seat' : 'seats'} left`;

  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
            CATEGORY_STYLES[event.category] ?? 'bg-slate-100 text-slate-700'
          }`}
        >
          {event.category}
        </span>
        <span className="text-lg font-bold text-slate-900">{formatPrice(event.price)}</span>
      </div>

      <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-900">{event.name}</h2>
      <p className="mt-1 text-sm text-slate-600">{event.venue}</p>
      <time dateTime={event.startsAt} className="mt-1 text-sm font-medium text-slate-700">
        {formatDateTime(event.startsAt)}
      </time>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        {unavailableReason ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {unavailableReason}
          </span>
        ) : (
          <span className="text-sm text-slate-600">{seatsText}</span>
        )}
        <button
          type="button"
          aria-label={`Book ${event.name}`}
          disabled={unavailableReason !== null}
          onClick={() => onBook(event)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          Book
        </button>
      </div>
    </article>
  );
}

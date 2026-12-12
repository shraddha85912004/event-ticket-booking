import type { BookingStatus, BookingWithEvent } from '../types/api';
import { formatDateTime, formatPrice } from '../utils/format';

interface BookingCardProps {
  booking: BookingWithEvent;
  onCancel: (booking: BookingWithEvent) => void;
}

const STATUS_BADGES: Record<BookingStatus, { label: string; className: string }> = {
  CONFIRMED: { label: 'Confirmed', className: 'bg-emerald-100 text-emerald-700' },
  CANCELLED: { label: 'Cancelled', className: 'bg-slate-100 text-slate-600' },
};

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const { event } = booking;
  const badge = STATUS_BADGES[booking.status];
  const ticketsText = `${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`;

  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold leading-snug text-slate-900">{event.name}</h2>
          <p className="mt-1 text-sm text-slate-600">{event.venue}</p>
          <time dateTime={event.startsAt} className="text-sm font-medium text-slate-700">
            {formatDateTime(event.startsAt)}
          </time>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}>
          {badge.label}
        </span>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p className="text-sm text-slate-700">{ticketsText}</p>
        <p className="text-lg font-bold text-slate-900">
          <span>{formatPrice(booking.totalPrice)}</span>
        </p>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <p className="text-xs text-slate-500">{`Booked on ${formatDateTime(booking.bookedAt)}`}</p>
        {booking.cancellable ? (
          <button
            type="button"
            aria-label={`Cancel booking for ${event.name}`}
            onClick={() => onCancel(booking)}
            className="rounded-lg border border-rose-300 px-3 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
          >
            Cancel
          </button>
        ) : (
          booking.status === 'CONFIRMED' && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              Event started
            </span>
          )
        )}
      </div>
    </article>
  );
}

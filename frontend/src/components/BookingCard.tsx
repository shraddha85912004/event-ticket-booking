import {
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Ticket,
  XCircle,
} from 'lucide-react';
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
  const isCancelled = booking.status === 'CANCELLED';
  const StatusIcon = isCancelled ? XCircle : CheckCircle2;

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[24px] border border-white/80 bg-white/95 shadow-[0_4px_24px_rgba(79,46,160,0.08)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_35px_rgba(79,46,160,0.14)]">
      <div
        aria-hidden="true"
        className={`h-1.5 w-full ${
          isCancelled
            ? 'bg-gradient-to-r from-slate-300 to-slate-400'
            : 'bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500'
        }`}
      />

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div
              aria-hidden="true"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isCancelled
                  ? 'bg-slate-100 text-slate-400'
                  : 'bg-gradient-to-br from-violet-100 to-indigo-50 text-violet-600'
              }`}
            >
              <Ticket size={23} strokeWidth={1.8} />
            </div>

            <h2 className="min-w-0 break-words pt-1 text-lg font-bold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-violet-700">
              {event.name}
            </h2>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${badge.className}`}
          >
            <StatusIcon size={13} aria-hidden="true" />
            {badge.label}
          </span>
        </div>

        <div className="mt-5 flex items-start gap-2.5">
          <MapPin size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-violet-500" />
          <p className="min-w-0 break-words text-sm leading-relaxed text-slate-600">{event.venue}</p>
        </div>

        <div className="mt-3 flex items-start gap-2.5">
          <CalendarDays
            size={17}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-violet-500"
          />
          <time dateTime={event.startsAt} className="text-sm font-medium leading-relaxed text-slate-600">
            {formatDateTime(event.startsAt)}
          </time>
        </div>

        <div className="mt-auto pt-6">
          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
              isCancelled
                ? 'border-slate-100 bg-slate-50'
                : 'border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50/60'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ${
                  isCancelled ? 'text-slate-400' : 'text-violet-600'
                }`}
              >
                <Ticket size={20} aria-hidden="true" />
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Tickets
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-800">{ticketsText}</p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Total amount
              </p>
              <p
                className={`mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl ${
                  isCancelled ? 'text-slate-600' : 'text-violet-700'
                }`}
              >
                <span>{formatPrice(booking.totalPrice)}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="relative mx-0 flex items-center">
        <div className="absolute -left-3 h-6 w-6 rounded-full border border-violet-100 bg-[#f7f7fc]" />
        <div className="mx-4 w-full border-t-2 border-dashed border-violet-100" />
        <div className="absolute -right-3 h-6 w-6 rounded-full border border-violet-100 bg-[#f7f7fc]" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
        <div className="flex min-w-0 items-start gap-2">
          <CalendarCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-slate-400" />
          <p className="text-xs leading-relaxed text-slate-500">
            {`Booked on ${formatDateTime(booking.bookedAt)}`}
          </p>
        </div>

        {booking.cancellable ? (
          <button
            type="button"
            aria-label={`Cancel booking for ${event.name}`}
            onClick={() => onCancel(booking)}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition-all duration-200 hover:border-rose-300 hover:bg-rose-100 active:scale-95 sm:w-auto"
          >
            <XCircle size={16} aria-hidden="true" />
            Cancel
          </button>
        ) : (
          booking.status === 'CONFIRMED' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              <Clock size={13} aria-hidden="true" />
              Event started
            </span>
          )
        )}
      </div>
    </article>
  );
}

import {
  ArrowRight,
  CalendarDays,
  Clock,
  Drama,
  MapPin,
  Music2,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import type { EventItem } from '../types/api';
import { formatDateTime, formatPrice } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  now?: Date;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-600/90 text-white',
  conference: 'bg-sky-600/90 text-white',
  sports: 'bg-emerald-600/90 text-white',
  theatre: 'bg-rose-600/90 text-white',
};

const CATEGORY_ICONS = {
  concert: Music2,
  conference: Users,
  sports: Trophy,
  theatre: Drama,
};

const CATEGORY_IMAGES: Record<string, string> = {
  concert:
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80',
  conference:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
  sports:
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80',
  theatre:
    'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80',
};

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80';

export function EventCard({ event, onBook, now = new Date() }: EventCardProps) {
  const hasStarted = new Date(event.startsAt).getTime() <= now.getTime();
  const soldOut = event.seatsAvailable === 0;
  const unavailableReason = hasStarted ? 'Event started' : soldOut ? 'Sold out' : null;
  const seatsText = `${event.seatsAvailable} ${
    event.seatsAvailable === 1 ? 'seat' : 'seats'
  } left`;

  const CategoryIcon =
    CATEGORY_ICONS[event.category as keyof typeof CATEGORY_ICONS] ?? Ticket;
  const coverImage = CATEGORY_IMAGES[event.category] ?? DEFAULT_IMAGE;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-white/80 bg-white/90 shadow-[0_4px_24px_rgba(79,46,160,0.08)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_35px_rgba(79,46,160,0.16)]">
      {/* Event Cover Image */}
      <div className="relative h-44 overflow-hidden bg-violet-100">
        <img
          src={coverImage}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-slate-950/20" />

        {/* Category Badge */}
        <div className="absolute left-4 top-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize shadow-lg backdrop-blur-md ${
              CATEGORY_STYLES[event.category] ?? 'bg-slate-700/90 text-white'
            }`}
          >
            <CategoryIcon size={14} aria-hidden="true" />
            {event.category}
          </span>
        </div>

        {/* Price Badge */}
        <div className="absolute right-4 top-4 rounded-full bg-white/95 px-3.5 py-1.5 text-sm font-extrabold text-slate-900 shadow-lg backdrop-blur-md">
          {formatPrice(event.price)}
        </div>
      </div>

      {/* Event Details */}
      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg font-bold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-violet-700">
          {event.name}
        </h2>

        <div className="mt-3 flex items-start gap-2">
          <MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-violet-500" />
          <p className="text-sm leading-relaxed text-slate-500">{event.venue}</p>
        </div>

        <div className="mt-2.5 flex items-start gap-2">
          <CalendarDays size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-violet-500" />
          <time dateTime={event.startsAt} className="text-sm font-medium text-slate-600">
            {formatDateTime(event.startsAt)}
          </time>
        </div>

        {/* Card Footer */}
        <div className="mt-auto pt-5">
          <div className="border-t border-violet-100/80 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                {unavailableReason ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                    <Clock size={13} aria-hidden="true" />
                    {unavailableReason}
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                      <Ticket size={17} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Availability
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-700">{seatsText}</p>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label={`Book ${event.name}`}
                disabled={unavailableReason !== null}
                onClick={() => onBook(event)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition-all duration-200 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-300 active:scale-95 disabled:cursor-not-allowed disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-500 disabled:shadow-none"
              >
                Book
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

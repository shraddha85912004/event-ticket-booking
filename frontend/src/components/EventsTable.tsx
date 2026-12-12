import {
  CalendarDays,
  Drama,
  MapPin,
  Music2,
  Pencil,
  Plus,
  Ticket,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import type { EventItem } from '../types/api';
import { formatCount, formatDateTime, formatPrice } from '../utils/format';
import { EventImage } from './EventImage';

interface EventsTableProps {
  events: EventItem[];
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-100 text-violet-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-rose-100 text-rose-700',
};

const CATEGORY_ICONS = {
  concert: Music2,
  conference: Users,
  sports: Trophy,
  theatre: Drama,
};

const ACTION_BUTTON =
  'inline-flex w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 2xl:w-auto';

export function EventsTable({ events, onEdit, onAddSeats, onDelete }: EventsTableProps) {
  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-[24px] border border-violet-100 bg-white/90 shadow-[0_4px_24px_rgba(79,46,160,0.08)]">
      <div
        tabIndex={0}
        className="w-full max-w-full overflow-x-auto overscroll-x-contain focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400"
      >
        <table className="w-full min-w-[1050px] border-separate border-spacing-0 text-left text-sm 2xl:min-w-[1200px]">
          <thead className="bg-violet-50 text-xs font-bold uppercase tracking-wider text-violet-800">
            <tr>
              <th scope="col" className="whitespace-nowrap border-b border-violet-100 px-5 py-5">
                Code
              </th>
              <th scope="col" className="min-w-[180px] border-b border-violet-100 px-5 py-5">
                Name
              </th>
              <th scope="col" className="min-w-[180px] border-b border-violet-100 px-5 py-5">
                Venue
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-violet-100 px-5 py-5">
                Category
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-violet-100 px-5 py-5">
                Date &amp; time
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-violet-100 px-5 py-5">
                Price
              </th>
              <th scope="col" className="whitespace-nowrap border-b border-violet-100 px-5 py-5">
                Seats
              </th>
              <th
                scope="col"
                className="right-0 z-20 min-w-[145px] whitespace-nowrap border-b border-l border-violet-100 bg-violet-50 px-4 py-5 text-right md:sticky md:shadow-[-8px_0_16px_rgba(79,46,160,0.06)] 2xl:min-w-[300px]"
              >
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {events.map((event) => {
              const CategoryIcon =
                CATEGORY_ICONS[event.category as keyof typeof CATEGORY_ICONS] ?? Ticket;

              return (
                <tr
                  key={event.id}
                  className="group transition-colors duration-200 hover:bg-violet-50/50"
                >
                  <td className="whitespace-nowrap border-b border-violet-50 px-5 py-5">
                    <span className="inline-flex rounded-lg border border-violet-100 bg-violet-50 px-2.5 py-1.5 font-mono text-xs font-semibold text-violet-700">
                      {event.code}
                    </span>
                  </td>

                  <td className="min-w-[220px] border-b border-violet-50 px-5 py-5">
                    <div className="flex items-center gap-3">
                      <EventImage
                        name={event.name}
                        category={event.category}
                        imageUrl={event.imageUrl}
                        className="h-10 w-14 shrink-0 rounded-lg"
                      />
                      <span className="break-words font-bold leading-relaxed text-slate-900 transition-colors group-hover:text-violet-700">
                        {event.name}
                      </span>
                    </div>
                  </td>

                  <td className="min-w-[180px] border-b border-violet-50 px-5 py-5">
                    <div className="flex items-start gap-2">
                      <MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-violet-400" />
                      <span className="break-words text-sm leading-relaxed text-slate-600">
                        {event.venue}
                      </span>
                    </div>
                  </td>

                  <td className="whitespace-nowrap border-b border-violet-50 px-5 py-5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                        CATEGORY_STYLES[event.category] ?? 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <CategoryIcon size={13} aria-hidden="true" />
                      {event.category}
                    </span>
                  </td>

                  <td className="min-w-[170px] border-b border-violet-50 px-5 py-5">
                    <div className="flex items-start gap-2">
                      <CalendarDays
                        size={16}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-violet-400"
                      />
                      <time
                        dateTime={event.startsAt}
                        className="text-sm font-medium leading-relaxed text-slate-600"
                      >
                        {formatDateTime(event.startsAt)}
                      </time>
                    </div>
                  </td>

                  <td className="whitespace-nowrap border-b border-violet-50 px-5 py-5">
                    <span className="font-extrabold text-slate-900">
                      {formatPrice(event.price)}
                    </span>
                  </td>

                  <td className="whitespace-nowrap border-b border-violet-50 px-5 py-5">
                    {event.seatsAvailable === 0 ? (
                      <span className="inline-flex rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
                        Sold out
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700">
                        <Ticket size={14} aria-hidden="true" />
                        {formatCount(event.seatsAvailable)}
                      </span>
                    )}
                  </td>

                  <td className="right-0 z-10 min-w-[145px] border-b border-l border-violet-100 bg-white px-4 py-4 text-right transition-colors group-hover:bg-violet-50 md:sticky md:shadow-[-8px_0_16px_rgba(79,46,160,0.06)] 2xl:min-w-[300px]">
                    <div className="flex flex-col items-stretch justify-end gap-2 2xl:flex-row 2xl:items-center">
                      <button
                        type="button"
                        aria-label={`Edit ${event.name}`}
                        onClick={() => onEdit(event)}
                        className={`${ACTION_BUTTON} border-violet-200 bg-white text-violet-700 hover:border-violet-300 hover:bg-violet-100`}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        Edit
                      </button>

                      <button
                        type="button"
                        aria-label={`Add seats to ${event.name}`}
                        onClick={() => onAddSeats(event)}
                        className={`${ACTION_BUTTON} border-violet-100 bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm hover:from-violet-700 hover:to-indigo-700`}
                      >
                        <Plus size={15} aria-hidden="true" />
                        Add seats
                      </button>

                      <button
                        type="button"
                        aria-label={`Delete ${event.name}`}
                        onClick={() => onDelete(event)}
                        className={`${ACTION_BUTTON} border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-300 hover:bg-rose-100`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

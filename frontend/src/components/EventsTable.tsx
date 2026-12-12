import type { EventItem } from '../types/api';
import { formatCount, formatDateTime, formatPrice } from '../utils/format';

interface EventsTableProps {
  events: EventItem[];
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

/** Responsive table of upcoming events with edit, add-seats and delete actions. */
export function EventsTable({ events, onEdit, onAddSeats, onDelete }: EventsTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3">
              Code
            </th>
            <th scope="col" className="px-4 py-3">
              Name
            </th>
            <th scope="col" className="px-4 py-3">
              Venue
            </th>
            <th scope="col" className="px-4 py-3">
              Category
            </th>
            <th scope="col" className="px-4 py-3">
              Date &amp; time
            </th>
            <th scope="col" className="px-4 py-3">
              Price
            </th>
            <th scope="col" className="px-4 py-3">
              Seats
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {events.map((event) => (
            <tr key={event.id} className="hover:bg-slate-50/75">
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                {event.code}
              </td>
              <td className="px-4 py-3 font-medium text-slate-900">{event.name}</td>
              <td className="px-4 py-3 text-slate-600">{event.venue}</td>
              <td className="whitespace-nowrap px-4 py-3 capitalize text-slate-600">
                {event.category}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                {formatDateTime(event.startsAt)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                {formatPrice(event.price)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {event.seatsAvailable === 0 ? (
                  <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                    Sold out
                  </span>
                ) : (
                  <span className="font-medium text-slate-700">
                    {formatCount(event.seatsAvailable)}
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Edit ${event.name}`}
                    onClick={() => onEdit(event)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Add seats to ${event.name}`}
                    onClick={() => onAddSeats(event)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
                  >
                    Add seats
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${event.name}`}
                    onClick={() => onDelete(event)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

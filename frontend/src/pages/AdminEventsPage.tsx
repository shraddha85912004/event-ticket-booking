import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteEvent } from '../api/admin';
import { getErrorMessage } from '../api/errors';
import { listUpcoming } from '../api/events';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventForm } from '../components/EventForm';
import { EventsTable } from '../components/EventsTable';
import type { EventItem } from '../types/api';
import { formatCount } from '../utils/format';

type Status = 'loading' | 'ready' | 'error';

type ActiveModal =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'addSeats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

/** Admin dashboard for creating, editing, adding seats to and deleting upcoming events. */
export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++latestRequest.current;
    if (!silent) setStatus('loading');
    try {
      const result = await listUpcoming();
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
    void load();
  }, [load]);

  function openModal(next: ActiveModal) {
    setNotice(null);
    setModal(next);
  }

  function handleSaved(saved: EventItem) {
    const isEdit = modal?.kind === 'edit';
    setModal(null);
    setNotice(isEdit ? `Saved changes to "${saved.name}".` : `Created "${saved.name}".`);
    void load({ silent: true });
  }

  function handleAddedSeats(updated: EventItem) {
    setModal(null);
    const total = formatCount(updated.seatsAvailable);
    const unit = updated.seatsAvailable === 1 ? 'seat' : 'seats';
    setNotice(`Added seats to "${updated.name}". It now has ${total} ${unit} available.`);
    void load({ silent: true });
  }

  async function confirmDelete(event: EventItem) {
    try {
      await deleteEvent(event.id);
    } catch (error) {
      void load({ silent: true });
      throw error;
    }
    setNotice(`Deleted "${event.name}".`);
    void load({ silent: true });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Manage events</h1>
        <button
          type="button"
          onClick={() => openModal({ kind: 'create' })}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Add event
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800 ring-1 ring-emerald-200"
        >
          {notice}
        </p>
      )}

      {status === 'loading' && (
        <p aria-live="polite" className="text-slate-600">
          Loading events…
        </p>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 px-4 py-3 text-rose-800 ring-1 ring-rose-200"
        >
          <p>{errorMessage}</p>
          <button type="button" onClick={() => void load()} className="mt-2 font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && events.length === 0 && (
        <div className="rounded-xl bg-white px-4 py-10 text-center ring-1 ring-slate-200">
          <p className="text-slate-600">
            No upcoming events yet. Click &ldquo;Add event&rdquo; to create one.
          </p>
        </div>
      )}

      {status === 'ready' && events.length > 0 && (
        <EventsTable
          events={events}
          onEdit={(event) => openModal({ kind: 'edit', event })}
          onAddSeats={(event) => openModal({ kind: 'addSeats', event })}
          onDelete={(event) => openModal({ kind: 'delete', event })}
        />
      )}

      {modal?.kind === 'create' && (
        <EventForm onClose={() => setModal(null)} onSaved={handleSaved} />
      )}

      {modal?.kind === 'edit' && (
        <EventForm event={modal.event} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}

      {modal?.kind === 'addSeats' && (
        <AddSeatsModal
          event={modal.event}
          onClose={() => setModal(null)}
          onAdded={handleAddedSeats}
        />
      )}

      {modal?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete this event?"
          message={`Delete "${modal.event.name}"? This cannot be undone.`}
          confirmLabel="Yes, delete event"
          pendingLabel="Deleting…"
          cancelLabel="Keep event"
          errorFallback="Could not delete the event. Please try again."
          onConfirm={() => confirmDelete(modal.event)}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

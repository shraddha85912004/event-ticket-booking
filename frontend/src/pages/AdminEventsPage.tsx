import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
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
    <div className="relative isolate min-h-screen w-full min-w-0 space-y-7 pb-16">
      {/* Decorative Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-32 -top-40 h-[450px] w-[450px] rounded-full bg-violet-300/25 blur-[120px]" />
        <div className="absolute -left-32 top-40 h-[350px] w-[350px] rounded-full bg-indigo-200/30 blur-[100px]" />
      </div>

      {/* Page Header */}
      <section className="relative overflow-hidden rounded-[28px] border border-violet-100 bg-gradient-to-br from-violet-100 via-indigo-50 to-white px-6 py-8 sm:px-9 sm:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[50px] border-violet-300/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-20 h-64 w-64 rounded-full bg-purple-300/20 blur-3xl"
        />

        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-200 sm:flex">
              <CalendarDays size={27} aria-hidden="true" />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Manage{' '}
              <span className="bg-gradient-to-r from-violet-700 to-indigo-500 bg-clip-text text-transparent">
                events
              </span>
            </h1>
          </div>

          <button
            type="button"
            onClick={() => openModal({ kind: 'create' })}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition-all duration-200 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-300 active:scale-[0.98] sm:w-auto"
          >
            <Plus size={19} aria-hidden="true" />
            Add event
          </button>
        </div>
      </section>

      {notice && (
        <p
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-800 shadow-sm"
        >
          <CheckCircle2 size={21} aria-hidden="true" className="shrink-0 text-emerald-600" />
          {notice}
        </p>
      )}

      {status === 'loading' && (
        <div className="rounded-[24px] border border-violet-100 bg-white/90 p-6 shadow-sm">
          <p aria-live="polite" className="flex items-center gap-3 text-sm font-medium text-slate-600">
            <Loader2 size={20} aria-hidden="true" className="animate-spin text-violet-600" />
            Loading events…
          </p>

          <div aria-hidden="true" className="mt-6 animate-pulse space-y-4">
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className="flex items-center gap-5 rounded-xl border border-violet-50 p-4"
              >
                <div className="h-8 w-16 rounded-lg bg-violet-100" />
                <div className="h-4 flex-1 rounded-lg bg-slate-100" />
                <div className="hidden h-4 w-24 rounded-lg bg-slate-100 sm:block" />
                <div className="h-8 w-20 rounded-lg bg-violet-50" />
              </div>
            ))}
          </div>
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="rounded-[24px] border border-rose-200 bg-rose-50/80 p-6 shadow-sm"
        >
          <div className="flex items-center gap-3 text-rose-800">
            <AlertCircle size={22} aria-hidden="true" className="shrink-0" />
            <p className="text-sm font-medium">{errorMessage}</p>
          </div>

          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && events.length === 0 && (
        <div className="rounded-[24px] border border-violet-100 bg-white/90 px-6 py-16 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-50 text-violet-500">
            <CalendarDays size={36} aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-600">
            No upcoming events yet. Click &ldquo;Add event&rdquo; to create one.
          </p>
        </div>
      )}

      {status === 'ready' && events.length > 0 && (
        <div className="w-full min-w-0 max-w-full">
          <EventsTable
            events={events}
            onEdit={(event) => openModal({ kind: 'edit', event })}
            onAddSeats={(event) => openModal({ kind: 'addSeats', event })}
            onDelete={(event) => openModal({ kind: 'delete', event })}
          />
        </div>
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

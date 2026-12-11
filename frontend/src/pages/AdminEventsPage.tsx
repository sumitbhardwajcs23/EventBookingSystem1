import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Edit3, PlusCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { getApiErrorMessage } from '../api/client';
import { deleteEventApi, fetchEvents } from '../api/events';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../context/ToastContext';
import { AddSeatsDialog } from '../features/admin/AddSeatsDialog';
import { EventFormModal } from '../features/admin/EventFormModal';
import type { EventItem } from '../types/api';
import { CATEGORY_META, formatCurrency, formatEventDate } from '../utils/format';

export function AdminEventsPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const eventsQuery = useQuery({
    queryKey: ['events', 'admin'],
    queryFn: () => fetchEvents({ includePast: true, page: 1, limit: 50, sort: 'date' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteEventApi(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast('Event deleted.', 'success');
      setDeleteTarget(null);
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Failed to delete event.'), 'error');
      setDeleteTarget(null);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Manage Events</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create, update, add seats, or remove events from the catalogue.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
        >
          <CalendarPlus className="h-4 w-4" />
          Create event
        </button>
      </div>

      {eventsQuery.isLoading ? (
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-4 space-y-3">
            <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ) : eventsQuery.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(eventsQuery.error, 'Unable to load events.')}
        </div>
      ) : eventsQuery.data && eventsQuery.data.data.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="h-6 w-6" />}
          title="No events yet"
          description="Create your first event to start selling tickets."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {eventsQuery.data?.data.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                    {event.eventCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-white">{event.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{event.venue}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${CATEGORY_META[event.category].badgeClass}`}
                    >
                      {CATEGORY_META[event.category].label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                    {formatEventDate(event.eventDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {formatCurrency(event.ticketPrice)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700 dark:text-slate-300">
                    {event.seatsAvailable} / {event.totalSeats}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSeatsEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Add seats
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(event);
                          setFormOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EventFormModal
        open={formOpen}
        event={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
      />

      <AddSeatsDialog event={seatsEvent} onClose={() => setSeatsEvent(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" (${deleteTarget.eventCode}) will be removed from public listings while preserving existing booking history.`
            : ''
        }
        confirmLabel="Delete event"
        cancelLabel="Cancel"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/client';
import { fetchEventById } from '../api/events';
import { EventForm } from '../features/admin/EventForm';

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const eventQuery = useQuery({
    queryKey: ['event', id],
    queryFn: () => fetchEventById(id!),
    enabled: Boolean(id),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/admin/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-primary-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events Management
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-primary-900 dark:text-white">Edit Event</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Update event details, featured placement, pricing, or total seat capacity.
        </p>
      </div>

      {eventQuery.isLoading ? (
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-4 space-y-3">
            <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-10 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      ) : eventQuery.isError || !eventQuery.data ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(eventQuery.error, 'Unable to load event details.')}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
          <EventForm
            event={eventQuery.data}
            onSuccess={() => navigate('/admin/events')}
            onCancel={() => navigate('/admin/events')}
          />
        </div>
      )}
    </div>
  );
}

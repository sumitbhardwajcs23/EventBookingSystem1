import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EventForm } from '../features/admin/EventForm';

export function CreateEventPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-primary-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Admin Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-primary-900 dark:text-white">
          Create New Event
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Publish a new live experience with venue, city, pricing, and seating capacity.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900">
        <EventForm
          event={null}
          onSuccess={() => navigate('/admin')}
          onCancel={() => navigate('/admin')}
        />
      </div>
    </div>
  );
}

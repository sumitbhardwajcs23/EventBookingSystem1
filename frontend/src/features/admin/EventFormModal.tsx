import { X } from 'lucide-react';
import { useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { EventItem } from '../../types/api';
import { EventForm } from './EventForm';

interface EventFormModalProps {
  open: boolean;
  event: EventItem | null;
  onClose: () => void;
}

export function EventFormModal({ open, event, onClose }: EventFormModalProps) {
  const isEditing = Boolean(event);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        className="pb-safe max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="event-form-title" className="text-lg font-bold text-primary-900 dark:text-white">
            {isEditing ? 'Edit event' : 'Create event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <EventForm event={event} onSuccess={() => onClose()} onCancel={onClose} />
      </div>
    </div>
  );
}

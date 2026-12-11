import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getApiErrorMessage } from '../../api/client';
import { addSeatsApi } from '../../api/events';
import { useToast } from '../../context/ToastContext';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { EventItem } from '../../types/api';

interface AddSeatsDialogProps {
  event: EventItem | null;
  onClose: () => void;
}

export function AddSeatsDialog({ event, onClose }: AddSeatsDialogProps) {
  const [seatsInput, setSeatsInput] = useState('10');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  useEffect(() => {
    setSeatsInput('10');
    setErrorMsg(null);
  }, [event]);

  const mutation = useMutation({
    mutationFn: (seats: number) => addSeatsApi(event!.id, seats),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(
        `Added seats to "${updated.name}" (${updated.seatsAvailable} / ${updated.totalSeats} available).`,
        'success',
      );
      onClose();
    },
    onError: (err) => {
      setErrorMsg(getApiErrorMessage(err, 'Failed to add seats.'));
    },
  });

  useFocusTrap(dialogRef, Boolean(event), () => {
    if (!mutation.isPending) onClose();
  });

  if (!event) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = Number(seatsInput);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setErrorMsg('Please enter a whole number of seats (at least 1).');
      return;
    }
    mutation.mutate(parsed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-seats-title"
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between">
          <h2 id="add-seats-title" className="text-lg font-bold text-slate-900 dark:text-white">
            Add seats
          </h2>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            aria-label="Close add seats dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {event.name} ({event.seatsAvailable} / {event.totalSeats} seats currently)
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="add-seats-input"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Seats to add
            </label>
            <input
              id="add-seats-input"
              type="number"
              min={1}
              step={1}
              value={seatsInput}
              onChange={(e) => setSeatsInput(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {mutation.isPending ? 'Adding...' : 'Confirm add seats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

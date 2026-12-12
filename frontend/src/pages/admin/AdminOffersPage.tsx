import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Tag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  deleteAdminPromotionApi,
  fetchAdminPromotions,
  updateAdminPromotionApi,
} from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { useToast } from '../../context/ToastContext';
import { PromotionFormModal } from '../../features/admin/PromotionFormModal';
import type { AdminPromotionItem } from '../../types/api';

function formatShortDate(iso: string | null): string {
  if (!iso) return 'No limit';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export function AdminOffersPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<AdminPromotionItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPromotionItem | null>(null);

  const promosQuery = useQuery({
    queryKey: ['admin-promotions'],
    queryFn: fetchAdminPromotions,
  });

  const toggleMutation = useMutation({
    mutationFn: (promo: AdminPromotionItem) =>
      updateAdminPromotionApi(promo.id, { isActive: !promo.isActive }),
    onSuccess: (updated) => {
      showToast(
        `${updated.code} ${updated.isActive ? 'activated' : 'paused'}.`,
        'success',
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-promotions'] });
      void queryClient.invalidateQueries({ queryKey: ['promotions'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Unable to update promotion.'), 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminPromotionApi(id),
    onSuccess: () => {
      showToast('Offer removed.', 'success');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-promotions'] });
      void queryClient.invalidateQueries({ queryKey: ['promotions'] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, 'Unable to delete offer.'), 'error');
      setDeleteTarget(null);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
            Offers &amp; Promotions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Configure authentic ticket promotions, validity windows, and active visibility on `/offers`.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPromo(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Create Offer
        </button>
      </div>

      {promosQuery.isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
      ) : promosQuery.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(promosQuery.error, 'Unable to load offers.')}
        </div>
      ) : !promosQuery.data || promosQuery.data.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-6 w-6" />}
          title="No offers configured yet"
          description="Create an offer to display verified deals on the StagePass offers page."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer Name</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Start Date</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {promosQuery.data.map((promo) => (
                <tr key={promo.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {promo.code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-primary-900 dark:text-white">{promo.title}</p>
                    <p className="max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                      {promo.description}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {promo.discountLabel}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {formatShortDate(promo.startsAt)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {formatShortDate(promo.expiresAt)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <button
                      type="button"
                      disabled={toggleMutation.isPending}
                      onClick={() => toggleMutation.mutate(promo)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        promo.isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {promo.isActive ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPromo(promo);
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(promo)}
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

      <PromotionFormModal
        open={modalOpen}
        promotion={editingPromo}
        onClose={() => {
          setModalOpen(false);
          setEditingPromo(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this offer?"
        description={
          deleteTarget
            ? `Offer "${deleteTarget.code}" (${deleteTarget.title}) will be permanently removed.`
            : ''
        }
        confirmLabel="Delete offer"
        cancelLabel="Cancel"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

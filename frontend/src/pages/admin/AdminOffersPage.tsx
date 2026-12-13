import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart2, Edit3, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  deleteAdminPromotionApi,
  fetchAdminPromotionsOverview,
  fetchPromotionRedemptions,
  updateAdminPromotionApi,
} from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { useToast } from '../../context/ToastContext';
import { PromotionFormModal } from '../../features/admin/PromotionFormModal';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import type { AdminPromotionItem } from '../../types/api';
import { formatCurrency, formatEventDate } from '../../utils/format';

function formatShortDate(iso: string | null): string {
  if (!iso) return 'No limit';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

function deriveStatus(promo: AdminPromotionItem): 'active' | 'scheduled' | 'expired' | 'inactive' {
  if (promo.status) return promo.status;
  const now = Date.now();
  if (!promo.isActive) return 'inactive';
  if (promo.startsAt && new Date(promo.startsAt).getTime() > now) return 'scheduled';
  if (promo.expiresAt && new Date(promo.expiresAt).getTime() < now) return 'expired';
  return 'active';
}

export function AdminOffersPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<AdminPromotionItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPromotionItem | null>(null);
  const [redemptionPromoId, setRedemptionPromoId] = useState<string | null>(null);
  const redemptionDialogRef = useRef<HTMLDivElement>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'scheduled' | 'expired' | 'inactive'>('all');
  const [expiryFilter, setExpiryFilter] = useState<'all' | 'expiring7' | 'expired' | 'nolimit'>('all');

  useFocusTrap(
    redemptionDialogRef,
    Boolean(redemptionPromoId),
    () => setRedemptionPromoId(null),
  );

  const promosQuery = useQuery({
    queryKey: ['admin-promotions'],
    queryFn: fetchAdminPromotionsOverview,
  });

  const redemptionsQuery = useQuery({
    queryKey: ['admin-promotion-redemptions', redemptionPromoId],
    queryFn: () => fetchPromotionRedemptions(redemptionPromoId!),
    enabled: Boolean(redemptionPromoId),
  });

  const toggleMutation = useMutation({
    mutationFn: (promo: AdminPromotionItem) =>
      updateAdminPromotionApi(promo.id, { isActive: !promo.isActive }),
    onSuccess: (updated) => {
      showToast(`${updated.code} ${updated.isActive ? 'activated' : 'paused'}.`, 'success');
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

  const allPromos = useMemo(() => promosQuery.data?.data ?? [], [promosQuery.data?.data]);
  const summary = promosQuery.data?.summary;

  const filteredPromos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const now = Date.now();
    const sevenDaysMs = 7 * 86400_000;

    return allPromos.filter((promo) => {
      if (
        q &&
        !promo.code.toLowerCase().includes(q) &&
        !promo.title.toLowerCase().includes(q) &&
        !promo.description.toLowerCase().includes(q)
      ) {
        return false;
      }

      const st = deriveStatus(promo);
      if (statusFilter !== 'all' && st !== statusFilter) return false;

      if (expiryFilter === 'nolimit' && promo.expiresAt !== null) return false;
      if (expiryFilter === 'expired' && (!promo.expiresAt || new Date(promo.expiresAt).getTime() >= now)) {
        return false;
      }
      if (expiryFilter === 'expiring7') {
        if (!promo.expiresAt) return false;
        const expMs = new Date(promo.expiresAt).getTime();
        if (expMs < now || expMs > now + sevenDaysMs) return false;
      }
      return true;
    });
  }, [allPromos, searchTerm, statusFilter, expiryFilter]);

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs font-medium text-slate-500 dark:text-slate-400">
        <Link to="/admin" className="hover:text-primary-600">
          Admin
        </Link>{' '}
        / <span className="text-primary-900 dark:text-white">Offers &amp; Promotions</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
            Offers &amp; Promotions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Configure promo codes, usage limits, category/city targeting, and track live redemptions.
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

      {/* 6 Offers KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Offers</p>
          <p className="mt-1 text-xl font-extrabold text-primary-900 dark:text-white">
            {summary?.totalOffers ?? allPromos.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Offers</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {summary?.activeOffers ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Scheduled Offers</p>
          <p className="mt-1 text-xl font-extrabold text-amber-600 dark:text-amber-400">
            {summary?.scheduledOffers ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Expired Offers</p>
          <p className="mt-1 text-xl font-extrabold text-rose-600 dark:text-rose-400">
            {summary?.expiredOffers ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Redemptions</p>
          <p className="mt-1 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {(summary?.totalRedemptions ?? 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Discount Given
          </p>
          <p className="mt-1 text-xl font-extrabold text-primary-600 dark:text-primary-400">
            {formatCurrency(summary?.totalDiscountGiven ?? 0)}
          </p>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search offers"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by promo code or offer title..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="scheduled">Scheduled</option>
          <option value="expired">Expired</option>
          <option value="inactive">Paused</option>
        </select>

        <select
          aria-label="Filter by expiry"
          value={expiryFilter}
          onChange={(e) => setExpiryFilter(e.target.value as typeof expiryFilter)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="all">Any Expiry</option>
          <option value="expiring7">Expiring in 7 days</option>
          <option value="nolimit">No Expiry Limit</option>
          <option value="expired">Already Expired</option>
        </select>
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
      ) : filteredPromos.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-6 w-6" />}
          title="No offers match your criteria"
          description="Create a promotional campaign or clear search and status filters."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer &amp; Rules</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Validity Window</th>
                <th className="px-4 py-3">Analytics</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredPromos.map((promo) => {
                const st = deriveStatus(promo);
                return (
                  <tr key={promo.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {promo.code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-primary-900 dark:text-white">{promo.title}</p>
                      <p className="max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                        {promo.description}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {promo.minBookingAmount > 0 && (
                          <span>Min {formatCurrency(promo.minBookingAmount)}</span>
                        )}
                        {promo.maxDiscount !== null && promo.maxDiscount !== undefined && (
                          <span>• Cap {formatCurrency(promo.maxDiscount)}</span>
                        )}
                        {promo.totalUsageLimit !== null && (
                          <span>• Limit {promo.totalUsageLimit}</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {promo.discountLabel}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <p>{formatShortDate(promo.startsAt)}</p>
                      <p className="text-slate-400">to {formatShortDate(promo.expiresAt)}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <p className="font-semibold text-primary-900 dark:text-white">
                        {promo.redemptionCount ?? 0} uses ({promo.uniqueUsers ?? 0} users)
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {formatCurrency(promo.totalDiscountGiven ?? 0)} given
                        {promo.remainingUses !== null && promo.remainingUses !== undefined
                          ? ` • ${promo.remainingUses} left`
                          : ''}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        disabled={toggleMutation.isPending}
                        onClick={() => toggleMutation.mutate(promo)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          st === 'active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : st === 'scheduled'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : st === 'expired'
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {st === 'inactive' ? 'Paused' : st}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRedemptionPromoId(promo.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 dark:border-indigo-900 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
                        >
                          <BarChart2 className="h-3.5 w-3.5" />
                          Redemptions
                        </button>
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
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Redemption History Modal */}
      {redemptionPromoId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="presentation"
        >
          <div
            ref={redemptionDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="redemption-modal-title"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2
                  id="redemption-modal-title"
                  className="text-lg font-bold text-primary-900 dark:text-white"
                >
                  Redemption History
                </h2>
                {redemptionsQuery.data?.promotion && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {redemptionsQuery.data.promotion.code} — {redemptionsQuery.data.promotion.title}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setRedemptionPromoId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4">
              {redemptionsQuery.isLoading ? (
                <div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ) : redemptionsQuery.isError ? (
                <p className="text-sm text-rose-600">
                  {getApiErrorMessage(redemptionsQuery.error, 'Unable to load redemption history.')}
                </p>
              ) : (redemptionsQuery.data?.data ?? []).length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No redemptions recorded for this promo code yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                    <thead className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Event</th>
                        <th className="py-2 pr-3">Discount</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Redeemed At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {redemptionsQuery.data?.data.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold text-primary-900 dark:text-white">
                              {r.userName}
                            </p>
                            <p className="text-slate-400">{r.userEmail}</p>
                          </td>
                          <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                            {r.eventName}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(r.discountAmount)}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold ${
                                r.status === 'APPLIED'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-2.5 text-slate-500 dark:text-slate-400">
                            {formatEventDate(r.redeemedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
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
            ? `Are you sure you want to delete promo code ${deleteTarget.code}? Existing bookings are preserved.`
            : ''
        }
        confirmLabel="Delete offer"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

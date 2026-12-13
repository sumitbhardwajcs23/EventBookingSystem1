import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  History,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  deleteTicketTierApi,
  fetchAdminInventory,
  updateTicketTierApi,
} from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { useToast } from '../../context/ToastContext';
import { TicketTierFormModal } from '../../features/admin/TicketTierFormModal';
import type { TicketTierItem } from '../../types/api';
import { formatCurrency, formatEventDate } from '../../utils/format';

export function AdminInventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedEventId = searchParams.get('eventId') ?? '';
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<TicketTierItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TicketTierItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const inventoryQuery = useQuery({
    queryKey: ['admin-inventory', selectedEventId],
    queryFn: () => fetchAdminInventory(selectedEventId || undefined),
  });

  const eventLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const ev of inventoryQuery.data?.events ?? []) {
      map.set(ev.id, `${ev.eventCode} · ${ev.name}`);
    }
    return map;
  }, [inventoryQuery.data?.events]);

  const toggleStatusMutation = useMutation({
    mutationFn: (tier: TicketTierItem) =>
      updateTicketTierApi(tier.id, {
        isActive: !tier.isActive,
        reason: tier.isActive ? 'Paused ticket sales' : 'Resumed ticket sales',
      }),
    onSuccess: (updated) => {
      setActionError(null);
      showToast(
        `${updated.name} sales ${updated.isActive ? 'enabled' : 'paused'}.`,
        'success',
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, 'Unable to update tier status.');
      setActionError(msg);
      showToast(msg, 'error');
    },
  });

  const quickAdjustMutation = useMutation({
    mutationFn: ({ tierId, delta }: { tierId: string; delta: number }) =>
      updateTicketTierApi(tierId, {
        deltaQuantity: delta,
        reason: delta > 0 ? `Quick stock add (+${delta})` : `Quick stock adjustment (${delta})`,
      }),
    onSuccess: (updated) => {
      setActionError(null);
      showToast(`Updated ${updated.name} inventory to ${updated.totalQuantity}.`, 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, 'Inventory adjustment failed.');
      setActionError(msg);
      showToast(msg, 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (tierId: string) => deleteTicketTierApi(tierId),
    onSuccess: () => {
      setActionError(null);
      setDeleteTarget(null);
      showToast('Ticket category removed.', 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, 'Unable to delete ticket category.');
      setActionError(msg);
      setDeleteTarget(null);
      showToast(msg, 'error');
    },
  });

  const data = inventoryQuery.data;
  const summary = data?.summary;
  const events = data?.events ?? [];
  const tiers = data?.tiers ?? [];
  const adjustments = data?.adjustments ?? [];

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs font-medium text-slate-500 dark:text-slate-400">
        <Link to="/admin" className="hover:text-primary-600">
          Admin
        </Link>{' '}
        / <span className="text-primary-900 dark:text-white">Ticket Inventory</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
            Ticket Inventory Management
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Configure ticket categories, pricing, live stock adjustments, and audit history per event.
          </p>
        </div>

        <button
          type="button"
          disabled={events.length === 0}
          onClick={() => {
            setActionError(null);
            setEditingTier(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Create Ticket Category
        </button>
      </div>

      {/* Event Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <label
            htmlFor="inventory-event-select"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            Event Filter
          </label>
          <select
            id="inventory-event-select"
            aria-label="Select event"
            value={selectedEventId}
            onChange={(e) => {
              const next = new URLSearchParams(searchParams);
              if (e.target.value) next.set('eventId', e.target.value);
              else next.delete('eventId');
              setSearchParams(next);
            }}
            className="min-w-[260px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 sm:max-w-md dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="">All Events ({events.length})</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.eventCode} — {ev.name} ({ev.seatsAvailable}/{ev.totalSeats} seats left)
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400">
          {tiers.length} configured categor{tiers.length === 1 ? 'y' : 'ies'}
        </span>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {inventoryQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : inventoryQuery.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(inventoryQuery.error, 'Unable to load ticket inventory.')}
        </div>
      ) : (
        <>
          {/* 6 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Tickets</p>
              <p className="mt-1 text-xl font-extrabold text-primary-900 dark:text-white">
                {(summary?.totalTickets ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Sold Tickets</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {(summary?.soldTickets ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Available Tickets
              </p>
              <p className="mt-1 text-xl font-extrabold text-primary-600 dark:text-primary-400">
                {(summary?.availableTickets ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Reserved Tickets
              </p>
              <p className="mt-1 text-xl font-extrabold text-amber-600 dark:text-amber-400">
                {(summary?.reservedTickets ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Cancelled Tickets
              </p>
              <p className="mt-1 text-xl font-extrabold text-slate-700 dark:text-slate-300">
                {(summary?.cancelledTickets ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Utilization</p>
              <p className="mt-1 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {summary?.utilizationPercentage ?? 0}%
              </p>
            </div>
          </div>

          {/* Ticket Categories Table */}
          {tiers.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title="No ticket categories configured"
              description="Create ticket tiers like General Admission, VIP, or Early Bird to manage per-tier pricing and capacity."
              action={
                events.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTier(null);
                      setModalOpen(true);
                    }}
                    className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
                  >
                    Create First Category
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Ticket Category</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Total / Sold / Avail</th>
                    <th className="px-4 py-3">Sale Window</th>
                    <th className="px-4 py-3">Sales Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {tiers.map((tier) => (
                    <tr key={tier.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-primary-900 dark:text-white">
                          {tier.name}
                        </p>
                        {tier.description && (
                          <p className="max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                            {tier.description}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {eventLookup.get(tier.eventId) ?? tier.eventId.slice(0, 8)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary-900 dark:text-white">
                        {formatCurrency(tier.price)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-primary-900 dark:text-white">
                            {tier.totalQuantity}
                          </span>
                          <span className="text-slate-400">/</span>
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            {tier.soldQuantity} sold
                          </span>
                          <span className="text-slate-400">/</span>
                          <span className="font-medium text-primary-600 dark:text-primary-400">
                            {tier.availableQuantity} left
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {tier.saleStartsAt || tier.saleEndsAt
                          ? `${tier.saleStartsAt ? tier.saleStartsAt.slice(0, 10) : 'Now'} → ${
                              tier.saleEndsAt ? tier.saleEndsAt.slice(0, 10) : 'Event start'
                            }`
                          : 'Always open'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <button
                          type="button"
                          disabled={toggleStatusMutation.isPending}
                          onClick={() => toggleStatusMutation.mutate(tier)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                            tier.isActive
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {tier.isActive ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Active
                            </>
                          ) : (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" />
                              Paused
                            </>
                          )}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={quickAdjustMutation.isPending}
                            onClick={() => quickAdjustMutation.mutate({ tierId: tier.id, delta: 10 })}
                            title="Add 10 tickets"
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-primary-600 hover:bg-blue-50 dark:border-slate-700 dark:text-primary-400"
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStatusMutation.mutate(tier)}
                            aria-label={tier.isActive ? `Disable ${tier.name}` : `Enable ${tier.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                          >
                            {tier.isActive ? (
                              <PauseCircle className="h-3.5 w-3.5" />
                            ) : (
                              <PlayCircle className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              setEditingTier(tier);
                              setModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tier)}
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

          {/* Inventory Audit History */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-primary-600 dark:text-primary-400" />
              <h2 className="text-base font-bold text-primary-900 dark:text-white">
                Inventory Adjustment Audit History
              </h2>
            </div>

            {adjustments.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                No inventory adjustments recorded yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                  <thead className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">When</th>
                      <th className="py-2 pr-4">Category</th>
                      <th className="py-2 pr-4">Delta</th>
                      <th className="py-2 pr-4">Capacity</th>
                      <th className="py-2 pr-4">Admin</th>
                      <th className="py-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {adjustments.slice(0, 15).map((adj) => (
                      <tr key={adj.id}>
                        <td className="whitespace-nowrap py-2.5 pr-4 text-slate-500 dark:text-slate-400">
                          {formatEventDate(adj.createdAt)}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-4 font-semibold text-primary-900 dark:text-white">
                          {adj.ticketTierName ?? 'Event Inventory'}
                        </td>
                        <td
                          className={`whitespace-nowrap py-2.5 pr-4 font-bold ${
                            adj.deltaQuantity >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {adj.deltaQuantity >= 0 ? `+${adj.deltaQuantity}` : adj.deltaQuantity}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                          {adj.previousTotal} → {adj.newTotal}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                          {adj.actorName ?? 'Admin'}
                        </td>
                        <td className="py-2.5 text-slate-600 dark:text-slate-300">{adj.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <TicketTierFormModal
        open={modalOpen}
        events={events}
        defaultEventId={selectedEventId}
        tier={editingTier}
        onClose={() => {
          setModalOpen(false);
          setEditingTier(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete ticket category?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.name}" (${deleteTarget.totalQuantity} seats)? Categories with sold tickets cannot be deleted.`
            : ''
        }
        confirmLabel="Confirm Delete"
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

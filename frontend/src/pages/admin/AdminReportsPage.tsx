import { useQuery } from '@tanstack/react-query';
import { BarChart3, Download } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAdminStats } from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { RevenueChart } from '../../features/admin/RevenueChart';
import type { AdminStatsRange } from '../../types/api';
import { formatCurrency, formatEventDate, getCategoryMeta } from '../../utils/format';

export function AdminReportsPage() {
  const [range, setRange] = useState<AdminStatsRange>('30d');

  const statsQuery = useQuery({
    queryKey: ['admin-stats', range],
    queryFn: () => fetchAdminStats(range),
  });

  const handleExportCsv = () => {
    if (!statsQuery.data) return;
    const rows = [
      ['Event Name', 'Category', 'City', 'Confirmed Bookings', 'Tickets Sold', 'Confirmed Revenue (INR)'],
      ...statsQuery.data.topEvents.map((ev) => [
        ev.name,
        ev.category,
        ev.city,
        String(ev.bookingsCount ?? 0),
        String(ev.ticketsSold ?? 0),
        String(ev.revenue ?? 0),
      ]),
    ];
    const csv = rows
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stagepass-report-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const stats = statsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real-time revenue breakdown, ticket sales velocity, and category utilization from confirmed bookings.
          </p>
        </div>

        <button
          type="button"
          disabled={!stats}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-primary-900 shadow-xs hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
        >
          <Download className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          Export CSV
        </button>
      </div>

      {statsQuery.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(statsQuery.error, 'Unable to load reports.')}
        </div>
      ) : (
        <>
          <RevenueChart
            series={stats?.revenueSeries ?? []}
            range={range}
            onRangeChange={setRange}
            periodRevenue={stats?.periodRevenue ?? 0}
            previousRevenue={stats?.previousRevenue ?? 0}
            isLoading={statsQuery.isLoading}
            isError={statsQuery.isError}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-bold text-primary-900 dark:text-white">
                  Event Performance
                </h2>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                  <thead className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">Event</th>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Sold</th>
                      <th className="px-3 py-2 text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(stats?.topEvents ?? []).map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-primary-900 dark:text-white">
                            {ev.name}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {getCategoryMeta(ev.category).label} • {ev.city}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-slate-600 dark:text-slate-300">
                          {formatEventDate(ev.eventDate)}
                        </td>
                        <td className="px-3 py-2.5 font-medium">
                          {ev.ticketsSold ?? 0} ({ev.bookingsCount ?? 0} bookings)
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-primary-900 dark:text-white">
                          {formatCurrency(ev.revenue ?? 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-primary-900 dark:text-white">
                  Category Utilization
                </h2>
                <Link
                  to="/admin/analytics/categories"
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Open Full Analytics →
                </Link>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                  <thead className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">Category</th>
                      <th className="px-3 py-2">Total Seats</th>
                      <th className="px-3 py-2">Avg Price</th>
                      <th className="px-3 py-2">Available</th>
                      <th className="py-2 pl-3 text-right">Sell-through</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(stats?.inventorySummary ?? []).map((cat) => (
                      <tr key={cat.category}>
                        <td className="py-2.5 pr-3 font-semibold text-primary-900 dark:text-white">
                          {getCategoryMeta(cat.category).label}
                        </td>
                        <td className="px-3 py-2.5">{(cat.totalSeats ?? 0).toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2.5">{formatCurrency(cat.avgPrice ?? 0)}</td>
                        <td className="px-3 py-2.5">{(cat.availableSeats ?? 0).toLocaleString('en-IN')}</td>
                        <td className="py-2.5 pl-3 text-right font-bold text-indigo-600 dark:text-indigo-400">
                          {cat.salesRate ?? 0}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

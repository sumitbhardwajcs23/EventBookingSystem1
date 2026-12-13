import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown, Download, Lightbulb, PieChart, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategoryUtilizationAnalytics } from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { fetchCategories } from '../../api/events';
import { EmptyState } from '../../components/EmptyState';
import { CategoryCharts } from '../../features/admin/CategoryCharts';
import type { CategoryUtilizationItem } from '../../types/api';
import { formatCurrency } from '../../utils/format';

type SortField = 'totalRevenue' | 'ticketsSold' | 'utilizationPercentage' | 'totalEvents';

export function AdminCategoryAnalyticsPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'completed'>('all');

  const [sortBy, setSortBy] = useState<SortField>('totalRevenue');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const categoriesListQuery = useQuery({
    queryKey: ['categories', 'all-for-analytics'],
    queryFn: () => fetchCategories(true),
  });

  const analyticsQuery = useQuery({
    queryKey: [
      'admin-category-analytics',
      { dateFrom, dateTo, categoryFilter, cityFilter, statusFilter },
    ],
    queryFn: () =>
      fetchCategoryUtilizationAnalytics({
        ...(dateFrom ? { dateFrom: `${dateFrom}T00:00:00.000Z` } : {}),
        ...(dateTo ? { dateTo: `${dateTo}T23:59:59.999Z` } : {}),
        ...(categoryFilter ? { category: categoryFilter } : {}),
        ...(cityFilter ? { city: cityFilter } : {}),
        status: statusFilter,
      }),
  });

  const sortedCategories = useMemo(() => {
    const rows = [...(analyticsQuery.data?.categories ?? [])];
    rows.sort((a, b) => {
      const diff = a[sortBy] - b[sortBy];
      return sortDir === 'asc' ? diff : -diff;
    });
    return rows;
  }, [analyticsQuery.data?.categories, sortBy, sortDir]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleExportCsv = () => {
    if (!analyticsQuery.data) return;
    const rows = [
      [
        'Category',
        'Total Events',
        'Tickets Sold',
        'Total Capacity',
        'Available Tickets',
        'Revenue (INR)',
        'Utilization %',
        'Status',
      ],
      ...sortedCategories.map((c: CategoryUtilizationItem) => [
        c.name,
        String(c.totalEvents),
        String(c.ticketsSold),
        String(c.totalCapacity),
        String(c.availableTickets),
        String(c.totalRevenue),
        `${c.utilizationPercentage}%`,
        c.performanceStatus,
      ]),
    ];
    const csv = rows
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'stagepass-category-utilization.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const summary = analyticsQuery.data?.summary;
  const insights = analyticsQuery.data?.insights ?? [];
  const cities = analyticsQuery.data?.cities ?? [];
  const categoryOptions = categoriesListQuery.data ?? [];

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs font-medium text-slate-500 dark:text-slate-400">
        <Link to="/admin" className="hover:text-primary-600">
          Admin
        </Link>{' '}
        / <span className="text-primary-900 dark:text-white">Category Utilization</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
            Category Utilization Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live capacity utilization, revenue yield, booking velocity, and insights computed from confirmed sales.
          </p>
        </div>

        <button
          type="button"
          disabled={!analyticsQuery.data}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-primary-900 shadow-xs hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
        >
          <Download className="h-4 w-4 text-primary-600" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label
            htmlFor="analytics-date-from"
            className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400"
          >
            From Date
          </label>
          <input
            id="analytics-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="analytics-date-to"
            className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400"
          >
            To Date
          </label>
          <input
            id="analytics-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label
            htmlFor="analytics-category"
            className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400"
          >
            Category
          </label>
          <select
            id="analytics-category"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="">All Categories</option>
            {categoryOptions.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="analytics-city"
            className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400"
          >
            City
          </label>
          <select
            id="analytics-city"
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="analytics-status"
            className="block text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400"
          >
            Event Status
          </label>
          <select
            id="analytics-status"
            aria-label="Filter by event status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'upcoming' | 'completed')}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="all">All Events</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
              setCategoryFilter('');
              setCityFilter('');
              setStatusFilter('all');
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {analyticsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : analyticsQuery.isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {getApiErrorMessage(analyticsQuery.error, 'Unable to load category analytics.')}
        </div>
      ) : sortedCategories.length === 0 ? (
        <EmptyState
          icon={<PieChart className="h-6 w-6" />}
          title="No category data available"
          description="Try widening the date range, city, or category filters to view utilization analytics."
        />
      ) : (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Events</p>
              <p className="mt-1 text-xl font-extrabold text-primary-900 dark:text-white">
                {summary?.totalEvents ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {summary?.upcomingEvents ?? 0} upcoming • {summary?.completedEvents ?? 0} completed
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tickets Sold</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {(summary?.ticketsSold ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {summary?.bookingCount ?? 0} confirmed bookings
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Capacity
              </p>
              <p className="mt-1 text-xl font-extrabold text-primary-900 dark:text-white">
                {(summary?.totalCapacity ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {(summary?.availableTickets ?? 0).toLocaleString('en-IN')} available
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Revenue</p>
              <p className="mt-1 text-xl font-extrabold text-primary-600 dark:text-primary-400">
                {formatCurrency(summary?.totalRevenue ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Overall Utilization
              </p>
              <p className="mt-1 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {summary?.overallUtilization ?? 0}%
              </p>
            </div>
          </div>

          {/* 5 Data-Driven Charts */}
          <CategoryCharts
            categories={sortedCategories}
            trends={analyticsQuery.data?.trends ?? []}
          />

          {/* Data-Driven Insights */}
          {insights.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                <h2 className="text-base font-bold text-primary-900 dark:text-white">
                  Data-Verified Category Insights
                </h2>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {insights.map((ins) => (
                  <div
                    key={ins.type}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                      {ins.title}
                    </p>
                    <p className="mt-1 text-sm font-bold text-primary-900 dark:text-white">
                      {ins.categoryName}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {ins.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Category Performance Table */}
          <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <table
              aria-label="Category performance"
              className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800"
            >
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('totalEvents')}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-primary-600"
                    >
                      Total Events
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('ticketsSold')}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-primary-600"
                    >
                      Tickets Sold
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Total Capacity</th>
                  <th className="px-4 py-3">Available Tickets</th>
                  <th className="px-4 py-3">Avg Price</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('totalRevenue')}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-primary-600"
                    >
                      Revenue
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('utilizationPercentage')}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-primary-600"
                    >
                      Utilization %
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Performance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {sortedCategories.map((row) => (
                  <tr key={row.slug} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary-900 dark:text-white">
                      {row.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                      {row.totalEvents}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-emerald-600 dark:text-emerald-400">
                      {row.ticketsSold.toLocaleString('en-IN')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                      {row.totalCapacity.toLocaleString('en-IN')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                      {row.availableTickets.toLocaleString('en-IN')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                      {formatCurrency(row.averageTicketPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-primary-900 dark:text-white">
                      {formatCurrency(row.totalRevenue)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">
                      {row.utilizationPercentage}%
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          row.performanceStatus === 'High Demand'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : row.performanceStatus === 'Healthy'
                              ? 'bg-blue-50 text-primary-700 dark:bg-blue-950/60 dark:text-blue-300'
                              : row.performanceStatus === 'Needs Promotion'
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {row.performanceStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}

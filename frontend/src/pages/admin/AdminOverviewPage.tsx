import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  CalendarPlus,
  CheckCircle2,
  Eye,
  IndianRupee,
  Layers,
  Plus,
  Settings,
  Star,
  Tag,
  Ticket,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { fetchAdminBookings, fetchAdminStats } from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { createCategoryApi, fetchCategories, fetchEvents, updateCategoryApi } from '../../api/events';
import { EmptyState } from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BookingDetailsModal } from '../../features/admin/BookingDetailsModal';
import { RevenueChart } from '../../features/admin/RevenueChart';
import type { AdminBookingItem, AdminStatsRange, CategoryItem } from '../../types/api';
import {
  formatCurrency,
  formatEventDate,
  getCategoryMeta,
  getEventBannerUrl,
} from '../../utils/format';

type OverviewTab = 'overview' | 'bookings' | 'categories';

export function AdminOverviewPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [range, setRange] = useState<AdminStatsRange>('30d');
  const [activeTab, setActiveTab] = useState<OverviewTab>('overview');
  const [selectedBooking, setSelectedBooking] = useState<AdminBookingItem | null>(null);
  const [newSlug, setNewSlug] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [catError, setCatError] = useState('');

  const statsQuery = useQuery({
    queryKey: ['admin-stats', range],
    queryFn: () => fetchAdminStats(range),
  });

  const recentBookingsQuery = useQuery({
    queryKey: ['admin-overview-bookings'],
    queryFn: () => fetchAdminBookings({ page: 1, limit: 8 }),
  });

  const previewEventsQuery = useQuery({
    queryKey: ['events', 'admin-overview-preview'],
    queryFn: () => fetchEvents({ page: 1, limit: 3, sort: 'date', includeUnpublished: true }),
  });

  const categoriesQuery = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => fetchCategories(true),
    enabled: activeTab === 'categories',
  });

  const createCategoryMutation = useMutation({
    mutationFn: () =>
      createCategoryApi({
        slug: newSlug.trim().toLowerCase(),
        name: newCatName.trim(),
      }),
    onSuccess: () => {
      showToast('Category added.', 'success');
      setNewSlug('');
      setNewCatName('');
      setCatError('');
      void queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => {
      setCatError(getApiErrorMessage(err, 'Unable to create category.'));
    },
  });

  const toggleCategoryMutation = useMutation({
    mutationFn: (cat: CategoryItem) => updateCategoryApi(cat.slug, { isActive: !cat.isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  const handleCreateCategory = (e: FormEvent) => {
    e.preventDefault();
    if (!newSlug.trim() || !newCatName.trim()) {
      setCatError('Both slug and name are required.');
      return;
    }
    createCategoryMutation.mutate();
  };

  const firstName = user?.name?.split(' ')[0] || 'Admin';
  const stats = statsQuery.data;
  const recentBookings = recentBookingsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Welcome back, {firstName}! Here&apos;s what&apos;s happening with your events today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <span>Last {range === '7d' ? '7' : range === '90d' ? '90' : '30'} Days</span>
          </div>
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
          >
            <CalendarPlus className="h-4 w-4" />
            Create Event
          </Link>
        </div>
      </div>

      {/* Quick View Switcher (keeps single-click Overview, All Bookings & Categories accessible) */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          onClick={() => setActiveTab('overview')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bookings'}
          onClick={() => setActiveTab('bookings')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'bookings'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          All Bookings
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          onClick={() => setActiveTab('categories')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'categories'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          Categories
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* 4 KPI Cards */}
          {statsQuery.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : statsQuery.isError || !stats ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {getApiErrorMessage(statsQuery.error, 'Unable to load dashboard statistics.')}
            </div>
          ) : (
            <section
              aria-label="Platform statistics"
              className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4"
            >
              {/* Total Revenue */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <IndianRupee className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total Revenue
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-primary-900 dark:text-white">
                      {formatCurrency(stats.totalRevenue)}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Confirmed revenue
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-indigo-400" />
              </div>

              {/* Total Bookings */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                    <Ticket className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total Bookings
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-primary-900 dark:text-white">
                      {stats.totalBookings.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      {stats.confirmedBookings} confirmed • {stats.totalTicketsSold} tickets
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-blue-400" />
              </div>

              {/* Total Events */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Star className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total Events
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-primary-900 dark:text-white">
                      {stats.totalEvents}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      {stats.upcomingEvents} upcoming live
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-emerald-400" />
              </div>

              {/* Registered Users */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                    <Users className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Registered Users
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-primary-900 dark:text-white">
                      {stats.registeredUsers.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {stats.activeUsers} active accounts
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-amber-400" />
              </div>
            </section>
          )}

          {/* Row 2: Revenue Analytics + Top Events */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RevenueChart
                series={stats?.revenueSeries ?? []}
                range={range}
                onRangeChange={setRange}
                periodRevenue={stats?.periodRevenue ?? 0}
                previousRevenue={stats?.previousRevenue ?? 0}
                isLoading={statsQuery.isLoading}
                isError={statsQuery.isError}
              />
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <h2 className="text-base font-bold text-primary-900 dark:text-white">
                    Top Events
                  </h2>
                </div>
                <Link
                  to="/admin/events"
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  View All →
                </Link>
              </div>

              <div className="mt-4 space-y-3">
                {(stats?.topEvents ?? []).slice(0, 4).map((ev, index) => {
                  const catMeta = getCategoryMeta(ev.category);
                  const banner = getEventBannerUrl({
                    name: ev.name,
                    category: ev.category,
                    imageUrl: ev.imageUrl,
                  });
                  return (
                    <Link
                      key={ev.id}
                      to={`/admin/events/${ev.id}/edit`}
                      className="flex items-center justify-between gap-3 rounded-xl p-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-4 text-xs font-bold text-slate-400">{index + 1}</span>
                        <img
                          src={banner}
                          alt={ev.name}
                          className="h-11 w-14 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-primary-900 dark:text-white">
                            {ev.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {catMeta.label} • {ev.city}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-primary-900 dark:text-white">
                          {formatCurrency(ev.revenue)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {ev.ticketsSold} sold
                        </p>
                      </div>
                    </Link>
                  );
                })}
                {(stats?.topEvents ?? []).length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No event sales recorded yet.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Row 3: Recent Bookings + Event Management */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-base font-bold text-primary-900 dark:text-white">
                    Recent Bookings
                  </h2>
                </div>
                <Link
                  to="/admin/bookings"
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  View All →
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No bookings recorded yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                    <thead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="py-2.5 pr-3">Booking ID</th>
                        <th className="px-3 py-2.5">User</th>
                        <th className="px-3 py-2.5">Event</th>
                        <th className="px-3 py-2.5">Tickets</th>
                        <th className="px-3 py-2.5">Amount</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="py-2.5 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {recentBookings.slice(0, 5).map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="whitespace-nowrap py-3 pr-3 font-mono text-slate-500">
                            #{b.id.slice(0, 6).toUpperCase()}
                          </td>
                          <td className="px-3 py-3 font-medium text-primary-900 dark:text-white">
                            {b.user.name}
                          </td>
                          <td className="max-w-[160px] truncate px-3 py-3 text-slate-600 dark:text-slate-300">
                            {b.event.name}
                          </td>
                          <td className="px-3 py-3 font-semibold text-primary-900 dark:text-white">
                            {b.tickets}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 font-semibold text-primary-900 dark:text-white">
                            {formatCurrency(b.totalPrice)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                b.status === 'confirmed'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(b)}
                              aria-label={`View booking ${b.id}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-base font-bold text-primary-900 dark:text-white">
                    Event Management
                  </h2>
                </div>
                <Link
                  to="/admin/events"
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  View All →
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
                {(previewEventsQuery.data?.data ?? []).slice(0, 3).map((ev) => {
                  const banner = getEventBannerUrl(ev);
                  const isPublished = ev.isPublished ?? true;
                  return (
                    <Link
                      key={ev.id}
                      to={`/admin/events/${ev.id}/edit`}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5 transition-colors hover:border-indigo-300 dark:border-slate-800"
                    >
                      <img
                        src={banner}
                        alt={ev.name}
                        className="h-14 w-20 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-primary-900 dark:text-white">
                          {ev.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {formatEventDate(ev.eventDate)}
                        </p>
                        <p
                          className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold ${
                            isPublished
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isPublished ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {isPublished ? 'Published' : 'Draft'} • {ev.seatsAvailable} seats left
                        </p>
                      </div>
                    </Link>
                  );
                })}
                {(previewEventsQuery.data?.data ?? []).length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No upcoming events created yet.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Row 4: Ticket Inventory + Quick Actions + Platform Settings */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-primary-900 dark:text-white">
                  Ticket Inventory
                </h2>
                <Link
                  to="/admin/inventory"
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  View All →
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {(stats?.inventorySummary ?? []).slice(0, 4).map((row) => (
                  <div key={row.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-primary-900 dark:text-white">
                        {getCategoryMeta(row.category).label}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {(row.availableSeats ?? 0).toLocaleString('en-IN')} seats • {row.salesRate ?? 0}% sold
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.min(100, Math.max(4, row.salesRate))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-bold text-primary-900 dark:text-white">
                  Quick Actions
                </h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link
                  to="/admin/events/new"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-primary-900 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  <Plus className="h-4 w-4 text-indigo-600" />
                  <span>Add Event</span>
                </Link>
                <Link
                  to="/admin/bookings"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-primary-900 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  <Ticket className="h-4 w-4 text-blue-600" />
                  <span>View Bookings</span>
                </Link>
                <Link
                  to="/admin/users"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-primary-900 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  <Users className="h-4 w-4 text-emerald-600" />
                  <span>Manage Users</span>
                </Link>
                <Link
                  to="/admin/offers"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-primary-900 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                >
                  <Tag className="h-4 w-4 text-amber-600" />
                  <span>Create Offer</span>
                </Link>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-base font-bold text-primary-900 dark:text-white">
                    Platform Settings
                  </h2>
                </div>
                <Link
                  to="/admin/settings"
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  View Settings →
                </Link>
              </div>
              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-6 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                <p className="mt-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  System Online
                </p>
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                  All APIs, authentication, and transactional seat locks are running smoothly.
                </p>
              </div>
            </section>
          </div>
        </>
      )}

      {/* Compatibility All Bookings Tab */}
      {activeTab === 'bookings' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-primary-900 dark:text-white">All Bookings</h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open Full Bookings Manager →
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <EmptyState
              icon={<Ticket className="h-6 w-6" />}
              title="No bookings found"
              description="Customer bookings will appear here once tickets are reserved."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Attendee</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Tickets</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {recentBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-primary-900 dark:text-white">{b.user.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{b.user.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-primary-900 dark:text-white">{b.event.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {b.event.eventCode} • {b.event.venue}
                        </p>
                      </td>
                      <td className="px-4 py-3">{b.tickets}</td>
                      <td className="px-4 py-3 font-semibold">{formatCurrency(b.totalPrice)}</td>
                      <td className="px-4 py-3 capitalize">{b.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Compatibility Categories Tab */}
      {activeTab === 'categories' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold text-primary-900 dark:text-white">Add Category</h2>
            {catError && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                {catError}
              </div>
            )}
            <form onSubmit={handleCreateCategory} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="cat-slug"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Slug (lowercase)
                </label>
                <input
                  id="cat-slug"
                  type="text"
                  placeholder="e.g. workshops"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="cat-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Display name
                </label>
                <input
                  id="cat-name"
                  type="text"
                  placeholder="e.g. Workshops"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={createCategoryMutation.isPending}
                className="w-full rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
              >
                {createCategoryMutation.isPending ? 'Adding...' : 'Add category'}
              </button>
            </form>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {(categoriesQuery.data ?? []).map((cat) => (
                  <tr key={cat.slug}>
                    <td className="px-4 py-3 font-mono text-xs">{cat.slug}</td>
                    <td className="px-4 py-3 font-medium">{cat.name}</td>
                    <td className="px-4 py-3">{cat.isActive ? 'Active' : 'Hidden'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleCategoryMutation.mutate(cat)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium"
                      >
                        {cat.isActive ? 'Hide' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <BookingDetailsModal booking={selectedBooking} onClose={() => setSelectedBooking(null)} />
    </div>
  );
}

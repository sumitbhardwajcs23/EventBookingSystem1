import {
  BarChart3,
  Bell,
  CalendarDays,
  ChevronDown,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Search,
  Settings,
  ShieldCheck,
  Tag,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { fetchAdminBookings } from '../api/admin';
import { fetchEvents } from '../api/events';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatEventDate } from '../utils/format';

const SIDEBAR_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/events', label: 'Events', icon: CalendarDays, end: false },
  { to: '/admin/inventory', label: 'Ticket Inventory', icon: Layers, end: false },
  { to: '/admin/bookings', label: 'Bookings', icon: Ticket, end: false },
  { to: '/admin/users', label: 'Users', icon: Users, end: false },
  { to: '/admin/offers', label: 'Offers & Promotions', icon: Tag, end: false },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3, end: false },
  { to: '/admin/analytics/categories', label: 'Category Utilization', icon: PieChart, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const recentBookingsQuery = useQuery({
    queryKey: ['admin-header-notifications'],
    queryFn: () => fetchAdminBookings({ page: 1, limit: 4 }),
    staleTime: 30_000,
  });

  const eventsAlertQuery = useQuery({
    queryKey: ['events', 'admin-header-alerts'],
    queryFn: () => fetchEvents({ page: 1, limit: 20, sort: 'date', includeUnpublished: true }),
    staleTime: 30_000,
  });

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setNotificationsOpen(false);
        setProfileMenuOpen(false);
        setSidebarOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickSearch.trim();
    if (!trimmed) {
      navigate('/admin/events');
      return;
    }
    navigate(`/admin/bookings?q=${encodeURIComponent(trimmed)}`);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const lowSeatEvents = (eventsAlertQuery.data?.data ?? []).filter(
    (ev) => ev.seatsAvailable > 0 && ev.seatsAvailable <= 10,
  );
  const recentBookings = recentBookingsQuery.data?.data ?? [];
  const alertCount = recentBookings.length + lowSeatEvents.length;

  const initials = (user?.name ?? 'A')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div>
        <div className="flex items-center justify-between px-2 pb-6">
          <Link to="/admin" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 -rotate-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Ticket className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-lg font-extrabold leading-tight tracking-tight text-primary-900 dark:text-white">
                StagePass
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Events. Live.
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin sidebar" className="space-y-1">
          {SIDEBAR_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-primary-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-2 text-xs font-bold text-primary-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-amber-500" />
            <span>Admin Panel</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Manage your events and users efficiently.
          </p>
          <Link
            to="/"
            className="mt-2.5 inline-block text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            View public storefront →
          </Link>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-primary-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="presentation">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link
                to="/admin"
                className="hidden rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-primary-900 hover:bg-slate-200 sm:inline-flex dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Admin
              </Link>

              <form onSubmit={handleQuickSearch} className="relative min-w-0 w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search events, users, or bookings..."
                  aria-label="Global admin search"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-primary-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </form>
            </div>

            <div className="relative flex items-center gap-2 sm:gap-3">
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  onClick={() => {
                    setNotificationsOpen((prev) => !prev);
                    setProfileMenuOpen(false);
                  }}
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {alertCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                      {Math.min(alertCount, 9)}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        Recent Activity & Alerts
                      </p>
                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        className="text-xs text-slate-400 hover:text-slate-700"
                      >
                        Close
                      </button>
                    </div>
                    <div className="mt-3 max-h-64 space-y-2.5 overflow-y-auto text-xs">
                      {lowSeatEvents.map((ev) => (
                        <Link
                          key={ev.id}
                          to="/admin/events"
                          onClick={() => setNotificationsOpen(false)}
                          className="block rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 hover:bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30"
                        >
                          <p className="font-semibold text-amber-900 dark:text-amber-200">
                            Low inventory: {ev.name}
                          </p>
                          <p className="text-amber-700 dark:text-amber-300">
                            Only {ev.seatsAvailable} seats remaining
                          </p>
                        </Link>
                      ))}
                      {recentBookings.map((bk) => (
                        <Link
                          key={bk.id}
                          to="/admin/bookings"
                          onClick={() => setNotificationsOpen(false)}
                          className="block rounded-lg border border-slate-200 p-2.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                        >
                          <p className="font-semibold text-primary-900 dark:text-white">
                            {bk.user.name} booked {bk.tickets}{' '}
                            {bk.tickets === 1 ? 'ticket' : 'tickets'}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {bk.event.name} • {formatCurrency(bk.totalPrice)} •{' '}
                            {formatEventDate(bk.bookedAt)}
                          </p>
                        </Link>
                      ))}
                      {alertCount === 0 && (
                        <p className="py-4 text-center text-slate-500 dark:text-slate-400">
                          All systems quiet. No new alerts.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={profileMenuOpen}
                  onClick={() => {
                    setProfileMenuOpen((prev) => !prev);
                    setNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    {initials}
                  </span>
                  <span className="hidden text-left sm:block">
                    <span className="block text-xs font-bold leading-tight text-primary-900 dark:text-white">
                      {user?.name ?? 'Administrator'}
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Administrator
                    </span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                    <Link
                      to="/admin/settings"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Admin Settings
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      Public Site
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

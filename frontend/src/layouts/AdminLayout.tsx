import { CalendarPlus, LayoutDashboard } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { NavBar } from '../components/NavBar';

export function AdminLayout() {
  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-primary-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-primary-900 dark:bg-slate-950 dark:text-slate-100">
      <NavBar />
      <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <NavLink to="/admin" end className={tabClass}>
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </NavLink>
            <NavLink to="/admin/events/new" className={tabClass}>
              <CalendarPlus className="h-4 w-4" />
              Create Event
            </NavLink>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Admin Control Center
          </span>
        </div>
      </div>
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}

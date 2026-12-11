import { useQuery } from '@tanstack/react-query';
import { LogOut, Mail, Shield, Ticket, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchMe } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: fetchMe,
  });

  const profile = meQuery.data?.user ?? user;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white shadow-sm">
              <User className="h-7 w-7" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-primary-900 dark:text-white">
                {profile?.name ?? 'User Profile'}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                <Mail className="h-4 w-4" />
                {profile?.email}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-primary-700 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300">
            <Shield className="h-3.5 w-3.5" />
            {profile?.role ?? 'USER'}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700"
          >
            <Ticket className="h-4 w-4" />
            My Bookings
          </Link>
          <Link
            to="/events"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Browse Events
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-primary-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
            >
              Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

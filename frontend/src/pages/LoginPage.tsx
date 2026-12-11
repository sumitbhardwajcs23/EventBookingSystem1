import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { getApiErrorMessage } from '../api/client';
import { StagePassLogo } from '../components/StagePassLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);

  const state = location.state as {
    redirectTo?: string;
    pendingTickets?: number;
    from?: { pathname: string; search: string };
  } | null;

  const redirectParam = searchParams.get('redirect');
  const ticketsParam = searchParams.get('tickets');

  const computePostLoginTarget = (): string => {
    if (redirectParam) {
      return ticketsParam ? `${redirectParam}?tickets=${encodeURIComponent(ticketsParam)}` : redirectParam;
    }
    if (state?.redirectTo) {
      return state.pendingTickets
        ? `${state.redirectTo}?tickets=${state.pendingTickets}`
        : state.redirectTo;
    }
    if (state?.from?.pathname && state.from.pathname !== '/login') {
      return `${state.from.pathname}${state.from.search ?? ''}`;
    }
    return '/';
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      showToast('Welcome back!', 'success');
      navigate(computePostLoginTarget(), { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to sign in.'));
    }
  };

  const signupSearch = location.search || '';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-6">
        <StagePassLogo />
        <h1 className="mt-4 text-xl font-bold text-primary-900 dark:text-white">Sign in</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Access your account to book tickets and manage bookings
        </p>
      </div>

      {(redirectParam || state?.redirectTo) && (
        <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-primary-800 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200">
          Sign in to continue your ticket booking — your selection is saved.
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            {...register('email')}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          {errors.password && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {errors.password.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
        New to StagePass?{' '}
        <Link
          to={`/register${signupSearch}`}
          state={location.state}
          className="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Lock, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { changePasswordApi } from '../../api/auth';
import { getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must include a letter')
      .regex(/[0-9]/, 'Password must include a digit'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((vals) => vals.newPassword === vals.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

const PREFS_KEY = 'stagepass_admin_prefs';

function loadPrefs(): { emailAlerts: boolean; lowSeatAlerts: boolean } {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { emailAlerts: true, lowSeatAlerts: true };
    const parsed = JSON.parse(raw) as Partial<{ emailAlerts: boolean; lowSeatAlerts: boolean }>;
    return {
      emailAlerts: parsed.emailAlerts ?? true,
      lowSeatAlerts: parsed.lowSeatAlerts ?? true,
    };
  } catch {
    return { emailAlerts: true, lowSeatAlerts: true };
  }
}

export function AdminSettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState(loadPrefs);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const passwordMutation = useMutation({
    mutationFn: (values: PasswordFormValues) =>
      changePasswordApi({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: (res) => {
      setPasswordError('');
      setPasswordMessage(res.message || 'Password updated successfully.');
      showToast('Credentials saved and password updated.', 'success');
      reset();
    },
    onError: (err) => {
      setPasswordMessage('');
      setPasswordError(getApiErrorMessage(err, 'Unable to update password.'));
    },
  });

  const togglePref = (key: 'emailAlerts' | 'lowSeatAlerts') => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-primary-900 dark:text-white">
          Admin Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your administrator credentials, security preferences, and alert notifications.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <User className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-base font-bold text-primary-900 dark:text-white">
                {user?.name ?? 'Administrator'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Role</dt>
              <dd className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Shield className="h-3 w-3" />
                {user?.role ?? 'ADMIN'}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Account Status</dt>
              <dd className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Active
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Notification Preferences
            </h3>
            <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Booking confirmation alerts</span>
              <input
                type="checkbox"
                checked={prefs.emailAlerts}
                onChange={() => togglePref('emailAlerts')}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
            <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Low ticket inventory warnings</span>
              <input
                type="checkbox"
                checked={prefs.lowSeatAlerts}
                onChange={() => togglePref('lowSeatAlerts')}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          </div>
        </section>

        {/* Password Change Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
            <Lock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-primary-900 dark:text-white">
              Change Password
            </h2>
          </div>

          <form
            onSubmit={handleSubmit((v) => passwordMutation.mutate(v))}
            className="mt-5 max-w-md space-y-4"
            noValidate
          >
            {passwordMessage && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
              >
                {passwordMessage}
              </div>
            )}

            {passwordError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
              >
                {passwordError}
              </div>
            )}

            <div>
              <label
                htmlFor="current-password"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                {...register('currentPassword')}
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {errors.currentPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.currentPassword.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                {...register('newPassword')}
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {errors.newPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                {...register('confirmPassword')}
                className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-primary-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={passwordMutation.isPending}
              className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-60"
            >
              {passwordMutation.isPending ? 'Updating...' : 'Update password'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

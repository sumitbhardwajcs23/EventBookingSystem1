import { HelpCircle, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary-900 dark:text-white">
          About StagePass
        </h1>
        <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300">
          StagePass is an event discovery and ticket booking platform designed around real-time
          seat accuracy, atomic reservations, and effortless booking management for concerts,
          sports, theatre, and conferences.
        </p>
        <div className="mt-5">
          <Link
            to="/events"
            className="inline-flex rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700"
          >
            Explore Events
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section
          id="help"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-primary-600">
            <HelpCircle className="h-5 w-5" />
            <h2 className="text-lg font-bold text-primary-900 dark:text-white">Help Center</h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Browse events without signing in. Sign in when ready to reserve seats, and cancel
            eligible confirmed bookings anytime before an event starts from My Bookings.
          </p>
        </section>

        <section
          id="contact"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-primary-600">
            <Mail className="h-5 w-5" />
            <h2 className="text-lg font-bold text-primary-900 dark:text-white">Contact Us</h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Need help with a booking or organizer inquiry? Reach our support desk at{' '}
            <span className="font-semibold text-primary-700 dark:text-primary-400">
              support@stagepass.local
            </span>
            .
          </p>
        </section>

        <section
          id="terms"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-primary-600">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="text-lg font-bold text-primary-900 dark:text-white">
              Terms of Service
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            All ticket prices snapshot at booking time. Cancellations restore seats to inventory
            automatically and are permitted exclusively prior to the scheduled event start time.
          </p>
        </section>

        <section
          id="privacy"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2 text-primary-600">
            <Lock className="h-5 w-5" />
            <h2 className="text-lg font-bold text-primary-900 dark:text-white">Privacy Policy</h2>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Passwords are salted and hashed with bcrypt, and API requests are secured via signed
            JWT bearer tokens.
          </p>
        </section>

        <section
          id="faqs"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-lg font-bold text-primary-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            You can browse events and check live seat counts without signing in. Authentication is
            required to reserve seats or view My Bookings.
          </p>
        </section>

        <section
          id="refunds"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-lg font-bold text-primary-900 dark:text-white">
            Refund &amp; Cancellation Policy
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Confirmed bookings can be cancelled cleanly from My Bookings any time prior to the
            event&apos;s scheduled start time, immediately restoring your reserved seats.
          </p>
        </section>
      </div>
    </div>
  );
}

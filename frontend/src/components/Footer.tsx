import { Link } from 'react-router-dom';
import { StagePassLogo } from './StagePassLogo';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <StagePassLogo />
            <p className="mt-3 text-sm font-semibold text-primary-900 dark:text-slate-200">
              Discover Events. Book Tickets. Make Memories.
            </p>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              StagePass connects audiences with concerts, stadium sports, theatre, stand-up comedy,
              workshops, and technology conferences across India.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 min-[380px]:grid-cols-2 sm:grid-cols-3 md:col-span-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Company</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/about" className="hover:text-primary-600 dark:hover:text-primary-400">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#contact"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#help"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#faqs"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    FAQs
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Categories</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to="/events?category=concert"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Music &amp; Concerts
                  </Link>
                </li>
                <li>
                  <Link
                    to="/events?category=sports"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Sports
                  </Link>
                </li>
                <li>
                  <Link
                    to="/events?category=theatre"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Theatre
                  </Link>
                </li>
                <li>
                  <Link
                    to="/events?category=comedy"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Comedy
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Policies</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link
                    to="/about#terms"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#privacy"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#refunds"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Refund &amp; Cancellation Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Follow Us</h3>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Stay connected with tour announcements and stage highlights.
            </p>
            <div className="mt-3 flex items-center gap-2.5">
              {[
                { label: 'YouTube', short: 'YT', href: 'https://youtube.com' },
                { label: 'Instagram', short: 'IG', href: 'https://instagram.com' },
                { label: 'X', short: 'X', href: 'https://x.com' },
                { label: 'LinkedIn', short: 'in', href: 'https://linkedin.com' },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {social.short}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:mt-10 sm:flex-row sm:items-center dark:border-slate-800">
          <p>© 2026 StagePass. All rights reserved. Demo catalog showcased for verification.</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link to="/about#privacy" className="hover:text-slate-900 dark:hover:text-white">
              Privacy Policy
            </Link>
            <span>|</span>
            <Link to="/about#terms" className="hover:text-slate-900 dark:hover:text-white">
              Terms &amp; Conditions
            </Link>
            <span>|</span>
            <Link to="/about#refunds" className="hover:text-slate-900 dark:hover:text-white">
              Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

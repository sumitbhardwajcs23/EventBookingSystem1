import { Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { StagePassLogo } from './StagePassLogo';

export function Footer() {
  const [email, setEmail] = useState('');
  const { showToast } = useToast();

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    showToast('Thanks! You are subscribed to StagePass updates.', 'success');
    setEmail('');
  };

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-3">
            <StagePassLogo />
            <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
              Live. Book. Enjoy.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400 dark:text-slate-500">
              Trusted ticket booking for concerts, sports, theatre, and conferences across India.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Quick Links</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/" className="hover:text-primary-600 dark:hover:text-primary-400">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="hover:text-primary-600 dark:hover:text-primary-400">
                    Events
                  </Link>
                </li>
                <li>
                  <Link
                    to="/my-bookings"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    My Bookings
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-primary-600 dark:hover:text-primary-400">
                    About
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
                    Concerts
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
                    to="/events?category=conference"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Conferences
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Support</h3>
              <ul className="mt-3 space-y-2 text-sm">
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
                    to="/about#terms"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Terms of Service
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
                    to="/about#contact"
                    className="hover:text-primary-600 dark:hover:text-primary-400"
                  >
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="md:col-span-4 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Follow Us</h3>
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
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 transition hover:border-primary-300 hover:text-primary-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {social.short}
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Mail className="h-4 w-4 text-primary-600" />
                <span>Stay Updated</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Get the latest events and offers.
              </p>
              <form onSubmit={handleSubscribe} className="mt-3 flex gap-2">
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-primary-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-primary-700"
                >
                  Subscribe
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 dark:border-slate-800">
          <p>© 2026 StagePass. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <Link to="/about#privacy" className="hover:text-slate-900 dark:hover:text-white">
              Privacy
            </Link>
            <span>|</span>
            <Link to="/about#terms" className="hover:text-slate-900 dark:hover:text-white">
              Terms
            </Link>
            <span>|</span>
            <Link to="/about#help" className="hover:text-slate-900 dark:hover:text-white">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

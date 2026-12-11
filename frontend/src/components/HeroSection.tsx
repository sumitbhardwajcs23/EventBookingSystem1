import { Zap } from 'lucide-react';
import { SearchBar } from './SearchBar';

interface HeroSectionProps {
  cities: string[];
}

export function HeroSection({ cities }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden bg-white dark:bg-slate-950">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-full lg:block lg:w-3/5"
      >
        <img
          src="/images/hero-concert.jpg"
          alt=""
          className="h-full w-full object-cover object-center opacity-90 dark:opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-transparent dark:from-slate-950 dark:via-slate-950/75" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white to-transparent dark:from-slate-950" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pb-12 lg:pt-14">
        <div className="flex items-start justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              India&apos;s Premier Event Ticket Platform
            </span>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-5xl">
              Book Tickets.
              <br />
              Live the <span className="text-primary-600 dark:text-primary-400">Experience.</span>
            </h1>

            <p className="mt-3 text-base text-slate-600 dark:text-slate-300 sm:text-lg">
              Concerts, Sports, Theatre, Conferences and more &ndash; all in one place.
            </p>
          </div>

          <p className="hidden max-w-[200px] pt-8 text-right font-serif text-lg italic leading-snug text-slate-700 dark:text-slate-200 xl:block">
            Your Next Unforgettable Moment Awaits...
          </p>
        </div>

        <div className="mt-8 max-w-4xl">
          <SearchBar cities={cities} />
        </div>
      </div>
    </section>
  );
}

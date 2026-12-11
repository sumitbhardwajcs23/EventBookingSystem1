import { Calendar, MapPin, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

interface SearchBarProps {
  cities: string[];
  initialQuery?: string;
  initialDate?: string;
  initialCity?: string;
  onSearch?: (params: { q: string; dateFrom: string; city: string }) => void;
}

export function SearchBar({
  cities,
  initialQuery = '',
  initialDate = '',
  initialCity = '',
  onSearch,
}: SearchBarProps) {
  const [q, setQ] = useState(initialQuery);
  const [dateFrom, setDateFrom] = useState(initialDate);
  const [city, setCity] = useState(initialCity);
  const navigate = useNavigate();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch({ q: q.trim(), dateFrom, city });
      return;
    }
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (city) params.set('city', city);
    const qs = params.toString();
    navigate(qs ? `/events?${qs}` : '/events');
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Search events"
      className="flex flex-col items-stretch divide-y divide-slate-200 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-lg dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-900 md:flex-row md:items-center md:divide-x md:divide-y-0"
    >
      <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <label htmlFor="hero-search-q" className="sr-only">
          Search for events, artists or venues
        </label>
        <input
          id="hero-search-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search for events, artists or venues..."
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
        />
      </div>

      <div className="flex items-center gap-2 px-3 py-2 md:w-44">
        <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
        <label htmlFor="hero-search-date" className="sr-only">
          Select Date
        </label>
        <input
          id="hero-search-date"
          type="date"
          aria-label="Select Date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="w-full bg-transparent text-sm text-slate-700 focus:outline-none dark:text-slate-200"
        />
      </div>

      <div className="flex items-center gap-2 px-3 py-2 md:w-44">
        <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
        <label htmlFor="hero-search-city" className="sr-only">
          Select City
        </label>
        <select
          id="hero-search-city"
          aria-label="All Cities"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="w-full bg-transparent text-sm text-slate-700 focus:outline-none dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="pt-2 md:pl-2 md:pt-0">
        <button
          type="submit"
          className="w-full rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 md:w-auto"
        >
          Search
        </button>
      </div>
    </form>
  );
}

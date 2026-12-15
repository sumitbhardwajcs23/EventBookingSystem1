import { Calendar, Layers, MapPin, RotateCcw, Search } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCity } from '../context/CityContext';
import type { CategoryItem } from '../types/api';

interface SearchBarProps {
  cities: string[];
  categories?: CategoryItem[];
  initialQuery?: string;
  initialDate?: string;
  initialCity?: string;
  initialCategory?: string;
  onLiveChange?: (params: { q: string; dateFrom: string; city: string; category: string }) => void;
  onSearch?: (params: { q: string; dateFrom: string; city: string; category: string }) => void;
}

const DEFAULT_CATEGORIES: Array<{ slug: string; name: string }> = [
  { slug: 'concert', name: 'Music & Concerts' },
  { slug: 'sports', name: 'Sports' },
  { slug: 'theatre', name: 'Theatre' },
  { slug: 'comedy', name: 'Comedy' },
  { slug: 'conference', name: 'Conferences' },
  { slug: 'festivals', name: 'Festivals' },
  { slug: 'workshops', name: 'Workshops' },
  { slug: 'arts', name: 'Arts & Culture' },
];

export function SearchBar({
  cities,
  categories,
  initialQuery = '',
  initialDate = '',
  initialCity = '',
  initialCategory = '',
  onLiveChange,
  onSearch,
}: SearchBarProps) {
  const { selectedCity, setSelectedCity } = useCity();
  const [q, setQ] = useState(initialQuery);
  const [dateFrom, setDateFrom] = useState(initialDate);
  const [city, setCity] = useState(initialCity || selectedCity);
  const [category, setCategory] = useState(initialCategory);
  const navigate = useNavigate();
  const prevSelectedCityRef = useRef(selectedCity);

  useEffect(() => {
    if (!initialCity && selectedCity !== prevSelectedCityRef.current) {
      prevSelectedCityRef.current = selectedCity;
      setCity(selectedCity);
    }
  }, [selectedCity, initialCity]);

  const emitChange = (next: { q: string; dateFrom: string; city: string; category: string }) => {
    onLiveChange?.({
      q: next.q.trim(),
      dateFrom: next.dateFrom,
      city: next.city,
      category: next.category,
    });
  };

  const catOptions = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch({ q: q.trim(), dateFrom, city, category });
      return;
    }
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (city) params.set('city', city);
    if (category) params.set('category', category);
    const qs = params.toString();
    navigate(qs ? `/events?${qs}` : '/events');
  };

  const handleClear = () => {
    setQ('');
    setDateFrom('');
    setCity('');
    setSelectedCity('');
    setCategory('');
    emitChange({ q: '', dateFrom: '', city: '', category: '' });
  };

  const hasValues = Boolean(q || dateFrom || city || category);

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Search events"
      className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-md dark:border-slate-700 dark:bg-slate-900 lg:flex lg:flex-row lg:items-center lg:gap-2 lg:p-2.5"
    >
      <div className="col-span-2 flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 px-3 py-2.5 sm:col-span-1 lg:flex-1 lg:py-2 dark:border-slate-800">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <label htmlFor="hero-search-q" className="sr-only">
          Search events, artists, organizers, or venues
        </label>
        <input
          id="hero-search-q"
          type="search"
          value={q}
          onChange={(e) => {
            const nextQ = e.target.value;
            setQ(nextQ);
            emitChange({ q: nextQ, dateFrom, city, category });
          }}
          placeholder="Search events, artists, organizers, or venues..."
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
        />
      </div>

      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 px-3 py-2.5 dark:border-slate-800 lg:w-36 lg:py-2 xl:w-40">
        <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
        <label htmlFor="hero-search-city" className="sr-only">
          Select City
        </label>
        <select
          id="hero-search-city"
          aria-label="All Cities"
          value={city}
          onChange={(e) => {
            const nextCity = e.target.value;
            setCity(nextCity);
            setSelectedCity(nextCity);
            emitChange({ q, dateFrom, city: nextCity, category });
          }}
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

      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 px-3 py-2.5 dark:border-slate-800 lg:w-40 lg:py-2">
        <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
        <label htmlFor="hero-search-date" className="sr-only">
          Select Date
        </label>
        <input
          id="hero-search-date"
          type="date"
          aria-label="Select Date"
          value={dateFrom}
          onChange={(e) => {
            const nextDate = e.target.value;
            setDateFrom(nextDate);
            emitChange({ q, dateFrom: nextDate, city, category });
          }}
          className="w-full bg-transparent text-sm text-slate-700 focus:outline-none dark:text-slate-200"
        />
      </div>

      <div className="col-span-2 flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 px-3 py-2.5 sm:col-span-1 lg:w-44 lg:py-2 dark:border-slate-800">
        <Layers className="h-4 w-4 shrink-0 text-slate-400" />
        <label htmlFor="hero-search-category" className="sr-only">
          Select Category
        </label>
        <select
          id="hero-search-category"
          aria-label="Select Category"
          value={category}
          onChange={(e) => {
            const nextCategory = e.target.value;
            setCategory(nextCategory);
            emitChange({ q, dateFrom, city, category: nextCategory });
          }}
          className="w-full bg-transparent text-sm text-slate-700 focus:outline-none dark:bg-slate-900 dark:text-slate-200"
        >
          <option value="">All Categories</option>
          {catOptions.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="col-span-2 flex flex-wrap items-center gap-2 lg:w-auto lg:flex-nowrap">
        <button
          type="submit"
          className="min-h-[42px] flex-1 whitespace-nowrap rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 lg:flex-none"
        >
          Search Events
        </button>
        {hasValues && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        )}
      </div>
    </form>
  );
}

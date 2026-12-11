import { RotateCcw, Search } from 'lucide-react';
import type { EventCategory, EventSortOption } from '../../types/api';

export interface FilterState {
  q: string;
  category: EventCategory | '';
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
  sort: EventSortOption;
}

interface FilterPanelProps {
  searchText: string;
  filters: FilterState;
  onSearchTextChange: (value: string) => void;
  onFilterChange: (patch: Partial<FilterState>) => void;
  onClear: () => void;
  hasFilters: boolean;
}

export function FilterPanel({
  searchText,
  filters,
  onSearchTextChange,
  onFilterChange,
  onClear,
  hasFilters,
}: FilterPanelProps) {
  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white';

  return (
    <section
      aria-label="Event search and filters"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-5">
          <label htmlFor="event-search-input" className="sr-only">
            Search events or venues
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="event-search-input"
              type="search"
              value={searchText}
              onChange={(e) => onSearchTextChange(e.target.value)}
              placeholder="Search events or venues..."
              className={`${inputClass} pl-9`}
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="filter-category" className="sr-only">
            Category
          </label>
          <select
            id="filter-category"
            aria-label="Category"
            value={filters.category}
            onChange={(e) =>
              onFilterChange({ category: e.target.value as EventCategory | '' })
            }
            className={inputClass}
          >
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="filter-sort"
            aria-label="Sort by"
            value={filters.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value as EventSortOption })}
            className={inputClass}
          >
            <option value="date">Date: Soonest</option>
            <option value="-date">Date: Latest</option>
            <option value="price">Price: Low to High</option>
            <option value="-price">Price: High to Low</option>
          </select>
        </div>

        <div className="flex items-center md:col-span-2">
          <button
            type="button"
            onClick={onClear}
            disabled={!hasFilters && !searchText && filters.sort === 'date'}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear filters
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label
            htmlFor="filter-date-from"
            className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            From date
          </label>
          <input
            id="filter-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onFilterChange({ dateFrom: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="filter-date-to"
            className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            To date
          </label>
          <input
            id="filter-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => onFilterChange({ dateTo: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="filter-min-price"
            className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Min price (₹)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min={0}
            placeholder="0"
            value={filters.minPrice}
            onChange={(e) => onFilterChange({ minPrice: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="filter-max-price"
            className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Max price (₹)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min={0}
            placeholder="Any"
            value={filters.maxPrice}
            onChange={(e) => onFilterChange({ maxPrice: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>
    </section>
  );
}

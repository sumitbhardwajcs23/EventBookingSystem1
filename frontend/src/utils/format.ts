import type { EventCategory, EventItem } from '../types/api';

export function formatCurrency(amount: number): string {
  const isWhole = Number.isInteger(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatEventDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

export interface CategoryMeta {
  label: string;
  badgeClass: string;
  iconBg: string;
}

export const CATEGORY_META_MAP: Record<string, CategoryMeta> = {
  concert: {
    label: 'Concerts',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
  },
  sports: {
    label: 'Sports',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
  },
  theatre: {
    label: 'Theatre',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
  },
  conference: {
    label: 'Conferences',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
  },
  movies: {
    label: 'Movies & Shows',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
  },
  arts: {
    label: 'Arts & Culture',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    iconBg: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
  },
  others: {
    label: 'Others',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    iconBg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
};

export function getCategoryMeta(category: EventCategory): CategoryMeta {
  const key = category.toLowerCase();
  if (CATEGORY_META_MAP[key]) {
    return CATEGORY_META_MAP[key]!;
  }
  const label = key.charAt(0).toUpperCase() + key.slice(1);
  return {
    label,
    badgeClass: CATEGORY_META_MAP.others!.badgeClass,
    iconBg: CATEGORY_META_MAP.others!.iconBg,
  };
}

export function getEventBannerUrl(event: Pick<EventItem, 'imageUrl' | 'category'>): string {
  if (event.imageUrl) {
    return event.imageUrl;
  }
  switch (event.category.toLowerCase()) {
    case 'concert':
      return '/images/event-concert.jpg';
    case 'conference':
      return '/images/event-conference.jpg';
    case 'sports':
      return '/images/event-sports.jpg';
    case 'theatre':
    case 'movies':
      return '/images/event-theatre.jpg';
    default:
      return '/images/event-sufi.jpg';
  }
}

export function getEventCityDisplay(event: Pick<EventItem, 'city' | 'venue'>): string {
  if (event.city && event.city.trim()) {
    return event.city;
  }
  const parts = event.venue.split(',');
  return parts.length > 1 ? parts[parts.length - 1]!.trim() : event.venue;
}

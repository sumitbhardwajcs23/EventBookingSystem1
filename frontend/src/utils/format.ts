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

export function formatEventTime(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

export interface CategoryMeta {
  label: string;
  badgeClass: string;
  iconBg: string;
  banner: string;
}

export const CATEGORY_META_MAP: Record<string, CategoryMeta> = {
  concert: {
    label: 'Music & Concerts',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    banner: '/images/event-concert.jpg',
  },
  sports: {
    label: 'Sports',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    banner: '/images/event-sports.jpg',
  },
  theatre: {
    label: 'Theatre',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    banner: '/images/event-theatre.jpg',
  },
  comedy: {
    label: 'Comedy',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
    iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    banner: '/images/event-comedy.jpg',
  },
  conference: {
    label: 'Conferences',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    banner: '/images/event-conference.jpg',
  },
  festivals: {
    label: 'Festivals',
    badgeClass:
      'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800',
    iconBg: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-400',
    banner: '/images/event-festival.jpg',
  },
  workshops: {
    label: 'Workshops',
    badgeClass:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    iconBg: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    banner: '/images/event-workshop.jpg',
  },
  arts: {
    label: 'Arts & Culture',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    iconBg: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
    banner: '/images/event-arts.jpg',
  },
  movies: {
    label: 'Movies & Shows',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
    iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    banner: '/images/event-theatre.jpg',
  },
  others: {
    label: 'Others',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    iconBg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    banner: '/images/event-concert.jpg',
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
    banner: CATEGORY_META_MAP.others!.banner,
  };
}

export function getEventBannerUrl(
  event: Pick<EventItem, 'imageUrl' | 'category'> & { name?: string },
): string {
  if (event.imageUrl) {
    return event.imageUrl;
  }
  const cat = event.category.toLowerCase();
  const title = (event.name ?? '').toLowerCase();

  if (cat === 'sports') {
    if (title.includes('badminton')) return '/images/event-badminton.svg';
    if (title.includes('basketball')) return '/images/event-basketball.svg';
    if (title.includes('tennis')) return '/images/event-tennis.svg';
    if (title.includes('kabaddi')) return '/images/event-kabaddi.svg';
    if (title.includes('football')) return '/images/event-football.jpg';
    return '/images/event-sports.jpg';
  }
  if (cat === 'theatre') {
    if (title.includes('musical') || title.includes('monsoon')) return '/images/event-musical.svg';
    if (title.includes('chronicles') || title.includes('clockwork') || title.includes('drama')) {
      return '/images/event-drama.svg';
    }
    return '/images/event-theatre.jpg';
  }
  if (cat === 'concert') {
    if (title.includes('rock')) return '/images/event-rock.jpg';
    if (title.includes('sufi') || title.includes('classical') || title.includes('acoustic')) {
      return '/images/event-sufi.jpg';
    }
    if (title.includes('electronic') || title.includes('synthwave') || title.includes('festival')) {
      return '/images/event-festival.jpg';
    }
    return '/images/event-concert.jpg';
  }
  return getCategoryMeta(event.category).banner;
}

export function getBannerFromEventCode(eventCode: string): string {
  const prefix = eventCode.split('-')[0]?.toUpperCase() ?? '';
  switch (prefix) {
    case 'SPT':
      return '/images/event-sports.jpg';
    case 'THR':
      return '/images/event-theatre.jpg';
    case 'CMD':
      return '/images/event-comedy.jpg';
    case 'CNF':
      return '/images/event-conference.jpg';
    case 'FES':
      return '/images/event-festival.jpg';
    case 'WRK':
      return '/images/event-workshop.jpg';
    case 'ART':
      return '/images/event-arts.jpg';
    default:
      return '/images/event-concert.jpg';
  }
}

export function getEventCityDisplay(event: Pick<EventItem, 'city' | 'venue'>): string {
  if (event.city && event.city.trim()) {
    return event.city.trim();
  }
  const parts = event.venue.split(',');
  return parts.length > 1 ? parts[parts.length - 1]!.trim() : event.venue;
}

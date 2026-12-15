import {
  ChevronLeft,
  ChevronRight,
  Drama,
  Laugh,
  Music,
  Palette,
  Sparkles,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCity } from '../../context/CityContext';
import type { CategoryItem } from '../../types/api';
import { getCategoryMeta } from '../../utils/format';

function CategoryTileIcon({ slug }: { slug: string }) {
  switch (slug.toLowerCase()) {
    case 'concert':
      return <Music className="h-4 w-4" />;
    case 'sports':
      return <Trophy className="h-4 w-4" />;
    case 'theatre':
      return <Drama className="h-4 w-4" />;
    case 'comedy':
      return <Laugh className="h-4 w-4" />;
    case 'conference':
      return <Users className="h-4 w-4" />;
    case 'festivals':
      return <Sparkles className="h-4 w-4" />;
    case 'workshops':
      return <Wrench className="h-4 w-4" />;
    case 'arts':
      return <Palette className="h-4 w-4" />;
    default:
      return <Sparkles className="h-4 w-4" />;
  }
}

const DEFAULT_STAGEPASS_CATEGORIES: CategoryItem[] = [
  { slug: 'concert', name: 'Music & Concerts', isActive: true, sortOrder: 1 },
  { slug: 'sports', name: 'Sports', isActive: true, sortOrder: 2 },
  { slug: 'theatre', name: 'Theatre', isActive: true, sortOrder: 3 },
  { slug: 'comedy', name: 'Comedy', isActive: true, sortOrder: 4 },
  { slug: 'conference', name: 'Conferences', isActive: true, sortOrder: 5 },
  { slug: 'festivals', name: 'Festivals', isActive: true, sortOrder: 6 },
  { slug: 'workshops', name: 'Workshops', isActive: true, sortOrder: 7 },
  { slug: 'arts', name: 'Arts & Culture', isActive: true, sortOrder: 8 },
];

interface CategoryCarouselProps {
  categories?: CategoryItem[];
  activeCategory?: string;
  onSelectCategory?: (slug: string) => void;
}

export function CategoryCarousel({
  categories,
  activeCategory = '',
  onSelectCategory,
}: CategoryCarouselProps) {
  const { selectedCity } = useCity();
  const navigate = useNavigate();
  const trackRef = useRef<HTMLDivElement>(null);
  const items =
    categories && categories.length > 0 ? categories : DEFAULT_STAGEPASS_CATEGORIES;

  const handleClick = (slug: string) => {
    if (onSelectCategory) {
      onSelectCategory(activeCategory === slug ? '' : slug);
      return;
    }
    const params = new URLSearchParams();
    params.set('category', slug);
    if (selectedCity) params.set('city', selectedCity);
    navigate(`/events?${params.toString()}`);
  };

  const scrollTrack = (dir: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el || typeof el.scrollBy !== 'function') return;
    el.scrollBy({ left: dir === 'right' ? 280 : -280, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="Browse by Category"
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-2xl">
            Browse by Category
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Jump straight into your favourite live experiences.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            aria-label="Scroll categories left"
            onClick={() => scrollTrack('left')}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll categories right"
            onClick={() => scrollTrack('right')}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="no-scrollbar mt-4 flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible md:grid-cols-4"
      >
        {items.map((cat) => {
          const meta = getCategoryMeta(cat.slug);
          const selected = activeCategory.toLowerCase() === cat.slug.toLowerCase();
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => handleClick(cat.slug)}
              aria-pressed={selected}
              className={`group relative w-[42%] min-w-[132px] shrink-0 snap-start overflow-hidden rounded-2xl border text-left shadow-sm transition sm:w-auto sm:min-w-0 ${
                selected
                  ? 'border-primary-600 ring-2 ring-primary-500/30 dark:border-primary-400'
                  : 'border-slate-200/80 bg-white hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="relative h-24 w-full overflow-hidden bg-slate-900 sm:h-28">
                <img
                  src={meta.banner}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-2.5 sm:p-3">
                  <span
                    className={`line-clamp-1 text-xs font-bold sm:text-sm ${
                      selected ? 'text-blue-300' : 'text-white'
                    }`}
                  >
                    {cat.name || meta.label}
                  </span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg shadow-sm ${meta.iconBg}`}
                  >
                    <CategoryTileIcon slug={cat.slug} />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

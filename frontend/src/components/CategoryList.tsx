import {
  Drama,
  Laugh,
  Music,
  Palette,
  Sparkles,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { CategoryItem } from '../types/api';
import { getCategoryMeta } from '../utils/format';

function CategoryIcon({ slug }: { slug: string }) {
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

const FALLBACK_CATEGORIES: CategoryItem[] = [
  { slug: 'concert', name: 'Music & Concerts', isActive: true, sortOrder: 1 },
  { slug: 'sports', name: 'Sports', isActive: true, sortOrder: 2 },
  { slug: 'theatre', name: 'Theatre', isActive: true, sortOrder: 3 },
  { slug: 'comedy', name: 'Comedy', isActive: true, sortOrder: 4 },
  { slug: 'conference', name: 'Conferences', isActive: true, sortOrder: 5 },
  { slug: 'festivals', name: 'Festivals', isActive: true, sortOrder: 6 },
  { slug: 'workshops', name: 'Workshops', isActive: true, sortOrder: 7 },
  { slug: 'arts', name: 'Arts & Culture', isActive: true, sortOrder: 8 },
];

interface CategoryListProps {
  categories?: CategoryItem[];
  activeCategory?: string;
  onSelectCategory?: (slug: string) => void;
  showAllChip?: boolean;
}

export function CategoryList({
  categories,
  activeCategory = '',
  onSelectCategory,
  showAllChip = false,
}: CategoryListProps) {
  const navigate = useNavigate();
  const items = categories && categories.length > 0 ? categories : FALLBACK_CATEGORIES;

  const handleClick = (slug: string) => {
    if (onSelectCategory) {
      onSelectCategory(activeCategory === slug ? '' : slug);
      return;
    }
    navigate(`/events?category=${encodeURIComponent(slug)}`);
  };

  return (
    <section aria-label="Event categories" className="mx-auto max-w-7xl py-1">
      <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto whitespace-nowrap pb-1">
        {showAllChip && (
          <button
            type="button"
            onClick={() => handleClick('')}
            aria-pressed={!activeCategory}
            className={`inline-flex shrink-0 items-center rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              !activeCategory
                ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-700 hover:border-primary-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            All
          </button>
        )}
        {items.map((cat) => {
          const isSelected = activeCategory.toLowerCase() === cat.slug.toLowerCase();
          const meta = getCategoryMeta(cat.slug);
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => handleClick(cat.slug)}
              aria-pressed={isSelected}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-sm transition sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm ${
                isSelected
                  ? 'border-primary-600 bg-primary-600 text-white shadow-md'
                  : 'border-slate-200 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              <span
                className={`hidden h-6 w-6 items-center justify-center rounded-lg sm:flex ${
                  isSelected ? 'bg-white/20 text-white' : meta.iconBg
                }`}
              >
                <CategoryIcon slug={cat.slug} />
              </span>
              <span>{cat.name || meta.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

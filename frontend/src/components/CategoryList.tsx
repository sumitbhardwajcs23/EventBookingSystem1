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
}

export function CategoryList({
  categories,
  activeCategory = '',
  onSelectCategory,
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
    <section aria-label="Event categories" className="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8">
      <div className="no-scrollbar flex flex-nowrap items-center gap-2.5 overflow-x-auto whitespace-nowrap pb-1 lg:justify-center">
        {items.map((cat) => {
          const isSelected = activeCategory.toLowerCase() === cat.slug.toLowerCase();
          const meta = getCategoryMeta(cat.slug);
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => handleClick(cat.slug)}
              aria-pressed={isSelected}
              className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-sm transition ${
                isSelected
                  ? 'border-primary-600 bg-primary-600 text-white shadow-md'
                  : 'border-slate-200 bg-white text-slate-800 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${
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

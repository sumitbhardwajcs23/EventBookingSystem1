import { Home, Search, Ticket, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useCity } from '../context/CityContext';

export function MobileBottomNav() {
  const location = useLocation();
  const { selectedCity } = useCity();

  const exploreTo = selectedCity
    ? `/events?city=${encodeURIComponent(selectedCity)}`
    : '/events';

  const items = [
    {
      key: 'home',
      label: 'Home',
      to: '/',
      icon: Home,
      isActive: location.pathname === '/',
    },
    {
      key: 'explore',
      label: 'Explore',
      to: exploreTo,
      icon: Search,
      isActive:
        location.pathname === '/events' ||
        location.pathname.startsWith('/events/') ||
        location.pathname === '/offers',
    },
    {
      key: 'bookings',
      label: 'My Bookings',
      to: '/my-bookings',
      icon: Ticket,
      isActive: location.pathname === '/my-bookings',
    },
    {
      key: 'profile',
      label: 'Profile',
      to: '/profile',
      icon: User,
      isActive: location.pathname === '/profile',
    },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              to={item.to}
              aria-current={item.isActive ? 'page' : undefined}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] transition-colors ${
                item.isActive
                  ? 'font-semibold text-primary-600 dark:text-primary-400'
                  : 'font-medium text-slate-500 hover:text-primary-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className={`h-5 w-5 ${item.isActive ? 'stroke-[2.25]' : ''}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

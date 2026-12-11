import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { fetchEventCities } from '../api/events';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { useTheme } from '../context/ThemeContext';
import { StagePassLogo } from './StagePassLogo';

export function NavBar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { selectedCity, setSelectedCity } = useCity();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [navSearchText, setNavSearchText] = useState('');
  const profileRef = useRef<HTMLDivElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const citiesQuery = useQuery({
    queryKey: ['events', 'cities'],
    queryFn: fetchEventCities,
  });

  const urlCity = searchParams.get('city');
  // The URL is the source of truth while browsing the events listing.
  // Also clear stale context when /events is opened without a city parameter.
  useEffect(() => {
    if (location.pathname === '/events') {
      const cityFromUrl = urlCity ?? '';
      if (cityFromUrl !== selectedCity) setSelectedCity(cityFromUrl);
    }
  }, [location.pathname, urlCity, selectedCity, setSelectedCity]);

  // Keep the quick-search field aligned with browser back/forward navigation.
  useEffect(() => {
    if (location.pathname === '/events') {
      setNavSearchText(searchParams.get('q') ?? '');
    }
  }, [location.pathname, searchParams]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (searchPanelRef.current && !searchPanelRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setProfileOpen(false);
    navigate('/');
  };

  const handleCitySelect = (city: string) => {
    // Update shared state immediately so the choice survives navigation to /events.
    setSelectedCity(city);

    if (location.pathname === '/events') {
      const next = new URLSearchParams(searchParams);
      if (city) next.set('city', city);
      else next.delete('city');
      next.delete('page');
      setSearchParams(next);
    }
  };

  const handleNavSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    // Preserve active event filters (e.g. category/date) while changing the query.
    const params = new URLSearchParams(searchParams);
    const query = navSearchText.trim();
    if (query) params.set('q', query);
    else params.delete('q');

    if (selectedCity) params.set('city', selectedCity);
    else params.delete('city');
    params.delete('page');

    const qs = params.toString();
    setSearchOpen(false);
    setMenuOpen(false);
    navigate(qs ? `/events?${qs}` : '/events');
  };

  const activeCategory = (searchParams.get('category') ?? '').trim().toLowerCase();
  const featuredNavCategories = new Set(['concert', 'sports', 'theatre']);

  const buildEventsLink = (category?: string) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (selectedCity) params.set('city', selectedCity);
    const qs = params.toString();
    return qs ? `/events?${qs}` : '/events';
  };

  interface NavItemConfig {
    key: string;
    label: string;
    mobileLabel?: string;
    to: string;
    isActive: boolean;
    mobileOnly?: boolean;
  }

  const navItems: NavItemConfig[] = [
    { key: 'home', label: 'Home', to: '/', isActive: location.pathname === '/' },
    {
      key: 'explore',
      label: 'Explore Events',
      to: buildEventsLink(),
      isActive:
        (location.pathname === '/events' && !featuredNavCategories.has(activeCategory)) ||
        location.pathname.startsWith('/events/'),
    },
    {
      key: 'concert',
      label: 'Concerts',
      to: buildEventsLink('concert'),
      isActive: location.pathname === '/events' && activeCategory === 'concert',
    },
    {
      key: 'sports',
      label: 'Sports',
      to: buildEventsLink('sports'),
      isActive: location.pathname === '/events' && activeCategory === 'sports',
    },
    {
      key: 'theatre',
      label: 'Theatre',
      to: buildEventsLink('theatre'),
      isActive: location.pathname === '/events' && activeCategory === 'theatre',
    },
    {
      key: 'offers',
      label: 'Offers',
      to: '/offers',
      isActive: location.pathname === '/offers',
    },
    {
      key: 'my-bookings',
      label: 'My Bookings',
      to: '/my-bookings',
      isActive: location.pathname === '/my-bookings',
    },
    {
      key: 'about',
      label: 'About',
      to: '/about',
      isActive: location.pathname === '/about',
      mobileOnly: true,
    },
    ...(isAdmin
      ? [
          {
            key: 'admin',
            label: 'Admin',
            mobileLabel: 'Admin Dashboard',
            to: '/admin',
            isActive: location.pathname.startsWith('/admin'),
          },
        ]
      : []),
  ];

  const getNavItemClass = (isActive: boolean, extra = '') =>
    `relative inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
      isActive
        ? 'bg-primary-50 font-semibold text-primary-700 ring-1 ring-inset ring-primary-200 dark:bg-primary-950/70 dark:text-primary-300 dark:ring-primary-800'
        : 'font-medium text-slate-600 hover:bg-slate-100/80 hover:text-primary-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
    } ${extra}`.trim();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8"
      >
        <Link to="/" className="shrink-0">
          <StagePassLogo />
        </Link>

        <div className="hidden items-center gap-1.5 lg:flex">
          {navItems
            .filter((item) => !item.mobileOnly)
            .map((item) => (
              <Link
                key={item.key}
                to={item.to}
                aria-current={item.isActive ? 'page' : undefined}
                className={getNavItemClass(item.isActive)}
              >
                <span>{item.label}</span>
                {item.isActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 -bottom-0.5 h-0.5 rounded-full bg-primary-600 dark:bg-primary-400"
                  />
                )}
              </Link>
            ))}
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 md:flex">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary-600 dark:text-primary-400" />
            <label htmlFor="nav-city-selector" className="sr-only">
              Choose city
            </label>
            <select
              id="nav-city-selector"
              aria-label="Choose city"
              value={selectedCity}
              onChange={(e) => handleCitySelect(e.target.value)}
              className="bg-transparent font-medium text-slate-700 focus:outline-none dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="">All Cities</option>
              {(citiesQuery.data ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div ref={searchPanelRef} className="relative flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Quick search events"
              aria-expanded={searchOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-primary-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            {searchOpen && (
              <form
                role="search"
                onSubmit={handleNavSearchSubmit}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchOpen(false);
                  }
                }}
                className="absolute right-0 top-12 z-50 flex w-72 items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900 sm:w-80"
              >
                <Search className="ml-1.5 h-4 w-4 shrink-0 text-slate-400" />
                <label htmlFor="nav-quick-search-input" className="sr-only">
                  Search catalog from navbar
                </label>
                <input
                  ref={searchInputRef}
                  id="nav-quick-search-input"
                  aria-label="Search catalog from navbar"
                  type="search"
                  value={navSearchText}
                  onChange={(e) => setNavSearchText(e.target.value)}
                  placeholder="Search events, artists, venues..."
                  className="w-full min-w-0 bg-transparent text-sm text-primary-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700"
                >
                  Go
                </button>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-primary-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <span className="hidden h-5 w-px bg-slate-200 dark:bg-slate-700 md:inline-block" />

          {isAuthenticated && user ? (
            <div ref={profileRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setProfileOpen((p) => !p)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <User className="h-4 w-4 text-primary-600 dark:text-primary-400" />
                <span>{user.name}</span>
                {isAdmin && (
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-primary-700 dark:bg-blue-950 dark:text-blue-300">
                    ADMIN
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
                >
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <User className="h-4 w-4 text-slate-400" />
                    Profile
                  </Link>
                  <Link
                    to="/my-bookings"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Ticket className="h-4 w-4 text-slate-400" />
                    My Bookings
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ShieldCheck className="h-4 w-4 text-primary-600" />
                      Admin Dashboard
                    </Link>
                  )}
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/login"
                className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
              >
                Sign Up
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 lg:hidden">
          <div className="flex flex-col gap-1.5">
            <div className="mb-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 md:hidden">
              <MapPin className="h-4 w-4 text-primary-600 dark:text-primary-400" />
              <select
                aria-label="Mobile city selector"
                value={selectedCity}
                onChange={(e) => {
                  handleCitySelect(e.target.value);
                  setMenuOpen(false);
                }}
                className="w-full bg-transparent text-slate-800 focus:outline-none dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">All Cities</option>
                {(citiesQuery.data ?? []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {navItems.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                aria-current={item.isActive ? 'page' : undefined}
                className={getNavItemClass(item.isActive, 'w-full justify-between px-3 py-2')}
              >
                <span>{item.mobileLabel ?? item.label}</span>
                {item.isActive && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-primary-600 dark:bg-primary-400"
                  />
                )}
              </Link>
            ))}

            <div className="mt-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {isAuthenticated && user ? (
                <div className="flex items-center justify-between">
                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="text-sm font-semibold text-slate-900 dark:text-white"
                  >
                    {user.name}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-lg bg-primary-600 px-3 py-2 text-center text-sm font-semibold text-white"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

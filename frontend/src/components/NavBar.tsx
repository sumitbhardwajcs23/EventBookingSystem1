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
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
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
  useEffect(() => {
    if (location.pathname === '/events' && urlCity !== null && urlCity !== selectedCity) {
      setSelectedCity(urlCity);
    }
  }, [location.pathname, urlCity, selectedCity, setSelectedCity]);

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
    setSelectedCity(city);
    if (location.pathname === '/events') {
      const next = new URLSearchParams(searchParams);
      if (city) {
        next.set('city', city);
      } else {
        next.delete('city');
      }
      next.delete('page');
      setSearchParams(next);
    }
  };

  const handleNavSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (navSearchText.trim()) {
      params.set('q', navSearchText.trim());
    }
    if (selectedCity) {
      params.set('city', selectedCity);
    }
    const qs = params.toString();
    setSearchOpen(false);
    setMenuOpen(false);
    navigate(qs ? `/events?${qs}` : '/events');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-1.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'text-primary-600 underline decoration-2 underline-offset-8 dark:text-primary-400'
        : 'text-slate-600 hover:text-primary-900 dark:text-slate-300 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8"
      >
        <Link to="/" className="shrink-0">
          <StagePassLogo />
        </Link>

        <div className="hidden items-center gap-4 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/events" end className={navLinkClass}>
            Explore Events
          </NavLink>
          <Link
            to="/events?category=concert"
            className="whitespace-nowrap px-1.5 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-primary-900 dark:text-slate-300 dark:hover:text-white"
          >
            Concerts
          </Link>
          <Link
            to="/events?category=sports"
            className="whitespace-nowrap px-1.5 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-primary-900 dark:text-slate-300 dark:hover:text-white"
          >
            Sports
          </Link>
          <Link
            to="/events?category=theatre"
            className="whitespace-nowrap px-1.5 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-primary-900 dark:text-slate-300 dark:hover:text-white"
          >
            Theatre
          </Link>
          <NavLink to="/offers" className={navLinkClass}>
            Offers
          </NavLink>
          <NavLink to="/my-bookings" className={navLinkClass}>
            My Bookings
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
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

            <NavLink to="/" end onClick={() => setMenuOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/events" end onClick={() => setMenuOpen(false)} className={navLinkClass}>
              Explore Events
            </NavLink>
            <Link
              to="/events?category=concert"
              onClick={() => setMenuOpen(false)}
              className="px-1.5 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              Concerts
            </Link>
            <Link
              to="/events?category=sports"
              onClick={() => setMenuOpen(false)}
              className="px-1.5 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              Sports
            </Link>
            <Link
              to="/events?category=theatre"
              onClick={() => setMenuOpen(false)}
              className="px-1.5 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              Theatre
            </Link>
            <NavLink to="/offers" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              Offers
            </NavLink>
            <NavLink to="/my-bookings" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              My Bookings
            </NavLink>
            <NavLink to="/about" onClick={() => setMenuOpen(false)} className={navLinkClass}>
              About
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                Admin Dashboard
              </NavLink>
            )}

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

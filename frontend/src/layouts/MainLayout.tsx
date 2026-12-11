import { Outlet } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { NavBar } from '../components/NavBar';

export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-primary-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <NavBar />
      <main id="main-content" className="min-w-0 flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

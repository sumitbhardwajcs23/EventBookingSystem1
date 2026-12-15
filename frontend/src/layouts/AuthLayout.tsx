import { Outlet } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { NavBar } from '../components/NavBar';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-primary-900 dark:bg-slate-950 dark:text-slate-100">
      <NavBar />
      <main id="main-content" className="mx-auto flex w-full min-w-0 max-w-7xl flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}

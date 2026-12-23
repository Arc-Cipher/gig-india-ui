import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function AppLayout() {
  return (
    <div className="app-shell min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 pb-12">
        <Outlet />
      </main>
      <footer className="border-t border-neutral-200 bg-white py-6">
        <div className="page-container flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-neutral-900">GigIndia</span>
            <span>·</span>
            <span>Indian Freelance Services Marketplace</span>
          </div>
          <p className="text-neutral-400">&copy; {new Date().getFullYear()} GigIndia. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

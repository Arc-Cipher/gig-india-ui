import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bell, ChevronDown, LayoutDashboard, LogOut, Package, Plus, Search, User } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { Avatar } from '@/components/ui/Misc';
import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { fileApi, notificationApi } from '@/services';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: unreadCount } = useQuery({
    queryKey: ['unread-notifications-count'],
    queryFn: notificationApi.unreadCount,
    enabled: isAuthenticated,
    refetchInterval: 20_000,
  });

  const { data: avatarAssets } = useQuery({
    queryKey: ['user-avatar', user?.id],
    queryFn: () => user ? fileApi.getForUser(user.id, 'AVATAR') : Promise.resolve([]),
    enabled: isAuthenticated && !!user,
  });

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setDropdownOpen(false);
  };

  const isActive = (path: string) => location.pathname.startsWith(path);
  const showHeaderSearch = !['/', '/search', '/login', '/register'].includes(location.pathname);

  return (
    <header className="site-navbar sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-1.5 shrink-0">
          <span className="site-navbar__brand">GigIndia</span>
        </Link>

        {/* Search */}
        {showHeaderSearch && (
          <form
            className="site-navbar__search flex-1 max-w-sm hidden sm:flex"
            onSubmit={(e) => {
              e.preventDefault();
              const q = (e.currentTarget.elements.namedItem('q') as HTMLInputElement).value;
              if (q.trim()) navigate(`/search?query=${encodeURIComponent(q.trim())}`);
            }}
          >
            <div className="relative w-full">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              <input
                name="q"
                placeholder="Search services…"
                className="h-8 w-full rounded-md border border-neutral-300 bg-neutral-50 pl-8 pr-3 text-sm placeholder-neutral-400 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:bg-white transition-colors outline-none"
              />
            </div>
          </form>
        )}

        {/* Spacer */}
        <div className="flex-1 sm:flex-none" />

        {/* Nav links */}
        {isAuthenticated && user ? (
          <nav className="flex items-center gap-1">
            {user.role === 'FREELANCER' && (
              <Link
                to="/sell"
                className={cn(
                  'hidden md:flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive('/sell')
                    ? 'bg-neutral-100 text-neutral-900'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                )}
              >
                <Package size={13} />
                Seller Dashboard
              </Link>
            )}
            <Link
              to="/dashboard"
              className={cn(
                'hidden md:flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                isActive('/dashboard')
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              )}
            >
              <LayoutDashboard size={13} />
              Orders
            </Link>

            <Link
              to="/notifications"
              className="relative rounded-md p-2 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
              title="Notifications"
            >
              <Bell size={16} />
              {unreadCount && unreadCount > 0 ? (
                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-neutral-900 text-white text-[9px] font-semibold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              ) : null}
            </Link>

            {/* User dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-1.5 rounded-md p-1 hover:bg-neutral-100 transition-colors"
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                <Avatar name={user.fullName} src={avatarAssets?.[0]?.url ?? user.avatarUrl} size="xs" />
                <ChevronDown size={12} className="text-neutral-500" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 top-full mt-1 w-48 rounded-md border border-neutral-200 bg-white shadow-lg py-1 z-50">
                  <div className="px-3 py-2 border-b border-neutral-100">
                    <p className="text-xs font-semibold text-neutral-900 truncate">{user.fullName}</p>
                    <p className="text-xs text-neutral-500 truncate">{user.email}</p>
                  </div>
                  <Link
                    to={`/profile/${user.id}`}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <User size={13} />
                    Profile
                  </Link>
                  {user.role === 'FREELANCER' && (
                    <Link
                      to="/gigs/create"
                      className="flex items-center gap-2 px-3 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <Plus size={13} />
                      Create Gig
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={13} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </nav>
        ) : (
          <nav className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-md px-3 py-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 transition-colors"
            >
              Get started
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}

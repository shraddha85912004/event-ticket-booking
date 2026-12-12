import { useEffect, useState } from 'react';
import {
  CalendarDays,
  LogIn,
  LogOut,
  Menu,
  Settings2,
  Ticket,
  TicketCheck,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
    isActive
      ? 'bg-violet-100 text-violet-700'
      : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700'
  }`;

const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-semibold transition-all duration-200 ${
    isActive
      ? 'bg-violet-100 text-violet-700'
      : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700'
  }`;

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  function closeDrawer() {
    setIsDrawerOpen(false);
  }

  function handleLogout() {
    closeDrawer();
    logout();
    navigate('/login');
  }

  useEffect(() => {
    if (!isDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsDrawerOpen(false);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    function handleResize(event: MediaQueryListEvent) {
      if (event.matches) setIsDrawerOpen(false);
    }
    mediaQuery.addEventListener('change', handleResize);
    return () => mediaQuery.removeEventListener('change', handleResize);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-violet-100/80 bg-white/85 shadow-[0_4px_24px_rgba(79,46,160,0.04)] backdrop-blur-xl">
        <nav
          aria-label="Main"
          className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
        >
          <Link to="/" onClick={closeDrawer} className="group inline-flex shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 -rotate-6 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-200 transition-transform duration-300 group-hover:rotate-0">
              <Ticket size={23} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <span className="bg-gradient-to-r from-violet-800 to-indigo-600 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent">
              Eventora
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-1 lg:flex">
            {isAuthenticated ? (
              <>
                <NavLink to="/" end className={navLinkClass}>
                  <CalendarDays size={18} aria-hidden="true" />
                  Events
                </NavLink>

                <NavLink to="/bookings" className={navLinkClass}>
                  <TicketCheck size={18} aria-hidden="true" />
                  My Bookings
                </NavLink>

                {isAdmin && (
                  <NavLink to="/admin/events" className={navLinkClass}>
                    <Settings2 size={18} aria-hidden="true" />
                    Manage events
                  </NavLink>
                )}

                <div className="mx-3 h-8 w-px bg-violet-100" />

                <div className="flex items-center gap-2.5 pr-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-indigo-100 text-sm font-bold text-violet-700">
                    {user?.name?.charAt(0).toUpperCase() || <UserRound size={18} aria-hidden="true" />}
                  </div>
                  <span
                    title={user?.name}
                    className="max-w-[150px] truncate text-sm font-semibold text-slate-800"
                  >
                    {user?.name}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 active:scale-95"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass}>
                  <LogIn size={18} aria-hidden="true" />
                  Log in
                </NavLink>

                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:from-violet-700 hover:to-indigo-700"
                >
                  <UserPlus size={17} aria-hidden="true" />
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile & Tablet Hamburger */}
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={isDrawerOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsDrawerOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-100 bg-violet-50 text-violet-700 transition hover:bg-violet-100 active:scale-95 lg:hidden"
          >
            <Menu size={24} aria-hidden="true" />
          </button>
        </nav>
      </header>

      {/* Mobile Drawer & Backdrop */}
      {isDrawerOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-sm lg:hidden"
          />

          <aside
            id="mobile-navigation"
            aria-label="Navigation menu"
            className="animate-drawer-in fixed inset-y-0 right-0 z-[60] flex h-[100dvh] w-[340px] max-w-[88vw] flex-col overflow-y-auto border-l border-violet-100 bg-gradient-to-b from-white via-white to-violet-50 shadow-[-12px_0_50px_rgba(30,20,80,0.15)] motion-reduce:animate-none lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-violet-100 px-5 py-5">
              <Link to="/" onClick={closeDrawer} className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-200">
                  <Ticket size={22} aria-hidden="true" />
                </div>
                <span className="text-xl font-extrabold tracking-tight text-violet-800">
                  Eventora
                </span>
              </Link>

              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={closeDrawer}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700 transition hover:bg-violet-100"
              >
                <X size={22} aria-hidden="true" />
              </button>
            </div>

            {isAuthenticated && (
              <div className="mx-5 mt-6 flex items-center gap-3 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-lg font-bold text-white shadow-md shadow-violet-200">
                  {user?.name?.charAt(0).toUpperCase() || <UserRound size={23} aria-hidden="true" />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Welcome back</p>
                  <p className="mt-0.5 break-words text-sm font-bold text-slate-900">
                    {user?.name}
                  </p>
                  {isAdmin && (
                    <span className="mt-1 inline-block rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                      Administrator
                    </span>
                  )}
                </div>
              </div>
            )}

            <nav aria-label="Mobile navigation" className="flex flex-1 flex-col gap-2 px-5 py-6">
              <p className="mb-2 px-4 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                Navigation
              </p>

              {isAuthenticated ? (
                <>
                  <NavLink to="/" end onClick={closeDrawer} className={mobileNavLinkClass}>
                    <CalendarDays size={20} aria-hidden="true" />
                    Events
                  </NavLink>

                  <NavLink to="/bookings" onClick={closeDrawer} className={mobileNavLinkClass}>
                    <TicketCheck size={20} aria-hidden="true" />
                    My Bookings
                  </NavLink>

                  {isAdmin && (
                    <NavLink
                      to="/admin/events"
                      onClick={closeDrawer}
                      className={mobileNavLinkClass}
                    >
                      <Settings2 size={20} aria-hidden="true" />
                      Manage events
                    </NavLink>
                  )}
                </>
              ) : (
                <>
                  <NavLink to="/login" onClick={closeDrawer} className={mobileNavLinkClass}>
                    <LogIn size={20} aria-hidden="true" />
                    Log in
                  </NavLink>

                  <Link
                    to="/register"
                    onClick={closeDrawer}
                    className="flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition hover:from-violet-700 hover:to-indigo-700"
                  >
                    <UserPlus size={20} aria-hidden="true" />
                    Register
                  </Link>
                </>
              )}
            </nav>

            <div className="mt-auto border-t border-violet-100 p-5">
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-violet-200 bg-white px-4 py-3.5 text-sm font-semibold text-violet-700 transition hover:border-violet-300 hover:bg-violet-100 active:scale-[0.98]"
                >
                  <LogOut size={19} aria-hidden="true" />
                  Log out
                </button>
              )}
              <p className="mt-5 text-center text-xs text-slate-400">
                Eventora · Explore. Book. Experience.
              </p>
            </div>
          </aside>
        </>
      )}
    </>
  );
}

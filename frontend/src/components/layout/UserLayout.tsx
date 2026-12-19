import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  ChevronRight,
  Disc3,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { CUSTOMER_NAV_ITEMS } from './customerNavigation';
import { UserHeader } from './UserHeader';
import './customer.css';

interface UserLayoutProps {
  children: React.ReactNode;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
};

export const UserLayout: React.FC<UserLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMobileNavOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileNavOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileNavOpen]);

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    menuButtonRef.current?.focus();
  };

  const handleDrawerKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.key !== 'Tab') return;

    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleLogout = () => {
    setIsMobileNavOpen(false);
    logout();
    navigate('/');
  };

  const displayName = user?.name || 'Player';
  const initials = getInitials(displayName);

  return (
    <div className="customer-portal">
      <div aria-hidden="true" className="customer-backdrop" />

      <a
        href="#user-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-amber-300 focus:px-4 focus:py-2 focus:text-sm focus:font-black focus:text-[#1a102d]"
      >
        Skip to content
      </a>

      <UserHeader
        onMenuClick={() => setIsMobileNavOpen(true)}
        isMenuOpen={isMobileNavOpen}
        menuButtonRef={menuButtonRef}
      />

      {isMobileNavOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeMobileNav}
            className="absolute inset-0 h-full w-full cursor-default bg-[#04040a]/80 backdrop-blur-sm"
          />
          <div
            id="user-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Customer navigation"
            onKeyDown={handleDrawerKeyDown}
            className="customer-drawer absolute inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="customer-brand-mark" aria-hidden="true">
                  <Disc3 className="h-5 w-5 text-white" />
                </span>
                <span>
                  <span className="block text-sm font-black tracking-tight text-white">
                    Spinner Wheel
                  </span>
                  <span className="block text-[9px] font-black uppercase tracking-[0.28em] text-amber-300/80">
                    Play Portal
                  </span>
                </span>
              </div>
              <button
                type="button"
                autoFocus
                aria-label="Close navigation"
                onClick={closeMobileNav}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[#c5bfd8] transition-colors hover:bg-white/[0.09] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav
              aria-label="Mobile customer navigation"
              className="flex-1 space-y-2 overflow-y-auto px-4 py-5"
            >
              <p className="px-2 pb-2 text-[10px] font-black uppercase tracking-[0.24em] text-[#817a99]">
                Explore
              </p>
              {CUSTOMER_NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  onClick={closeMobileNav}
                  className={({ isActive }) =>
                    clsx(
                      'group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
                      isActive
                        ? 'border-violet-400/30 bg-gradient-to-r from-violet-500/25 to-fuchsia-500/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                        : 'border-transparent text-[#b6afc9] hover:border-white/[0.07] hover:bg-white/[0.04] hover:text-white',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-3">
                        <span
                          className={clsx(
                            'flex h-9 w-9 items-center justify-center rounded-xl border',
                            isActive
                              ? 'border-amber-300/25 bg-amber-300/10 text-amber-300'
                              : 'border-white/[0.07] bg-white/[0.03] text-[#a69ebc]',
                          )}
                        >
                          <item.icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="font-bold">{item.label}</span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className={clsx(
                          'h-4 w-4 transition-transform group-hover:translate-x-0.5',
                          isActive ? 'text-amber-300' : 'text-[#6f6885]',
                        )}
                      />
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-white/[0.07] p-4">
              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3">
                <span className="customer-avatar" aria-hidden="true">
                  {initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-[#928ba8]">
                    {user?.email ?? ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-200 transition-colors hover:bg-rose-500/15 hover:text-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        id="user-main-content"
        className="relative mx-auto w-full max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-9 lg:px-8"
      >
        {children}
      </main>

      <footer className="relative mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <p className="border-t border-white/[0.06] pt-5 text-center text-[11px] tracking-wide text-[#7d7694]">
          Spinner Wheel customer portal · Winning prize is 3× the winning
          colour&apos;s purchase amount.
        </p>
      </footer>
    </div>
  );
};

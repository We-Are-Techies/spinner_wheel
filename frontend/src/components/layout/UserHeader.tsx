import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  ChevronDown,
  Disc3,
  History,
  LogOut,
  Menu,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { CUSTOMER_NAV_ITEMS } from './customerNavigation';

interface UserHeaderProps {
  onMenuClick: () => void;
  isMenuOpen: boolean;
  menuButtonRef: React.RefObject<HTMLButtonElement | null>;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
};

export const UserHeader: React.FC<UserHeaderProps> = ({
  onMenuClick,
  isMenuOpen,
  menuButtonRef,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isProfileOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileOpen]);

  const handleLogout = () => {
    setIsProfileOpen(false);
    logout();
    navigate('/');
  };

  const displayName = user?.name || 'Player';
  const roleLabel = user?.role?.roleName || user?.role?.slug || 'Player';
  const initials = getInitials(displayName);

  return (
    <header className="customer-header">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to="/spin-page"
          className="group flex min-w-0 items-center gap-3 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070710]"
        >
          <span className="customer-brand-mark" aria-hidden="true">
            <Disc3 className="h-5 w-5 text-white" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-black tracking-tight text-white">
              Spinner Wheel
            </span>
            <span className="block text-[9px] font-black uppercase tracking-[0.28em] text-amber-300/80">
              Play Portal
            </span>
          </span>
        </Link>

        <nav
          aria-label="Customer navigation"
          className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1.5 md:flex"
        >
          {CUSTOMER_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400',
                  isActive
                    ? 'bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_8px_20px_-12px_rgba(168,85,247,0.9)]'
                    : 'text-[#aaa3c0] hover:bg-white/[0.05] hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className={clsx(
                      'h-4 w-4',
                      isActive ? 'text-amber-300' : 'text-current',
                    )}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)]"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="relative" ref={profileRef}>
            <button
              ref={profileButtonRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={isProfileOpen}
              aria-label={`${isProfileOpen ? 'Close' : 'Open'} profile menu for ${displayName}`}
              onClick={() => setIsProfileOpen((previous) => !previous)}
              className="flex items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.04] p-1.5 transition-colors hover:border-white/[0.16] hover:bg-white/[0.07] focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 sm:pr-3"
            >
              <span className="customer-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="hidden text-left lg:block">
                <span className="block max-w-[9rem] truncate text-xs font-bold text-white">
                  {displayName}
                </span>
                <span className="block max-w-[9rem] truncate text-[9px] font-black uppercase tracking-[0.16em] text-[#8c84a3]">
                  {roleLabel}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className={clsx(
                  'hidden h-4 w-4 text-[#9189a8] transition-transform sm:block',
                  isProfileOpen && 'rotate-180',
                )}
              />
            </button>

            {isProfileOpen && (
              <div
                role="menu"
                aria-label="Profile menu"
                className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121022] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.95)]"
              >
                <div className="relative overflow-hidden border-b border-white/[0.07] px-4 py-4">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-fuchsia-500/20 blur-2xl"
                  />
                  <div className="relative flex items-center gap-3">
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
                  <p className="relative mt-3 inline-flex items-center rounded-full border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.18em] text-violet-200">
                    {roleLabel}
                  </p>
                </div>
                <div className="p-2">
                  <Link
                    to="/purchases"
                    role="menuitem"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#cfc9df] transition-colors hover:bg-white/[0.06] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                  >
                    <History className="h-4 w-4 text-violet-300" />
                    Purchase History
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-300 transition-colors hover:bg-rose-500/10 hover:text-rose-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Open navigation"
            aria-controls="user-mobile-navigation"
            aria-expanded={isMenuOpen}
            onClick={onMenuClick}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[#c5bfd8] transition-colors hover:border-white/[0.16] hover:bg-white/[0.08] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

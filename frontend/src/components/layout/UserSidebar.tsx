import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  ChevronRight,
  Disc3,
  History,
  LogOut,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';

interface UserNavItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  path: string;
}

const NAV_ITEMS: UserNavItem[] = [
  { icon: Sparkles, label: 'Play Spinners', path: '/spin-page' },
  { icon: History, label: 'Purchase History', path: '/purchases' },
];

interface UserSidebarProps {
  onNavigate?: () => void;
  onClose?: () => void;
  showCloseButton?: boolean;
}

export const UserSidebar: React.FC<UserSidebarProps> = ({
  onNavigate,
  onClose,
  showCloseButton = false,
}) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="flex h-full flex-col border-r border-white/5 bg-gray-900">
      <div className="flex items-center justify-between gap-3 p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/20">
            <Disc3 className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="font-bold tracking-tight text-white">
              Spinner Wheel
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
              Player Panel
            </p>
          </div>
        </div>
        {showCloseButton && onClose && (
          <button
            type="button"
            autoFocus
            aria-label="Close navigation"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-white/5 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label="User navigation" className="mt-4 flex-1 space-y-2 px-4">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'group flex items-center justify-between rounded-xl px-4 py-3 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isActive
                  ? 'bg-primary text-white shadow-lg shadow-primary/20'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white',
              )
            }
          >
            <span className="flex items-center gap-3">
              <item.icon className="h-5 w-5" />
              <span className="font-medium">{item.label}</span>
            </span>
            <ChevronRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-white/5 p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-medium text-red-400 transition-all hover:bg-red-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <LogOut className="h-5 w-5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

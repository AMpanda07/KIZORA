import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home, Search, Calendar, Bookmark, User,
  Heart,
  LogOut as LogOutIcon, Settings as SettingsIcon, Dices as DicesIcon
} from 'lucide-react';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';

export const SideMenu = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const menuItems = [
    { to: '/home', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  const randomAnime = () => {
    const randomId = Math.floor(Math.random() * 100) + 1;
    window.location.href = `/anime/${randomId}`;
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[var(--z-index-modal-backdrop)]"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Side Panel */}
      <aside
        className={`
          fixed top-0 left-0 h-full z-[var(--z-index-modal)] w-64
          glass-panel rounded-r-3xl
          transform transition-transform duration-300 ease-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
        aria-hidden={!isOpen}
      >
        <nav className="p-4 space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors
                 ${isActive
                    ? 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] font-medium'
                    : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5'}`}
            >
              <item.icon className="w-5 h-5" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}

          <div className="border-t border-white/5 pt-3 mt-3">
            <button
              onClick={randomAnime}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5 transition-colors"
            >
              <DicesIcon className="w-5 h-5" aria-hidden="true" />
              Random Anime
            </button>

            <button
              onClick={() => {}}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5 transition-colors"
            >
              <Heart className="w-5 h-5" aria-hidden="true" />
              Notifications
            </button>

            <button
              onClick={toggleTheme}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5 transition-colors"
            >
              <SettingsIcon className="w-5 h-5" aria-hidden="true" />
              <span>Theme ({theme === 'dark' ? 'Dark' : 'Light'})</span>
            </button>

            {user && (
              <button
                onClick={logout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[var(--color-danger)]/90 hover:text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 transition-colors"
              >
                <LogOutIcon className="w-5 h-5" aria-hidden="true" />
                Logout
              </button>
            )}
          </div>
        </nav>
      </aside>
    </>
  );
};
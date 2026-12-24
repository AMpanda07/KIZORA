import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home, Search, Calendar, Bookmark, User,
  Bell, X, Sun, Moon,
  LogOut as LogOutIcon, Dices as DicesIcon,
} from 'lucide-react';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';
import { useToast } from '../common/Toaster';

export { SideMenu };

const SideMenu = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const toast = useToast();

  const menuItems = [
    { to: '/home', label: 'Home', icon: Home },
    { to: '/search', label: 'Search', icon: Search },
    { to: '/schedule', label: 'Schedule', icon: Calendar },
    { to: '/watchlist', label: 'Watchlist', icon: Bookmark },
  ];

  React.useEffect(() => {
    const handleScroll = () => setIsOpen(window.innerWidth > 768);
    handleScroll();
    window.addEventListener('resize', handleScroll);
    return () => window.removeEventListener('resize', handleScroll);
  }, []);

  return (
    <aside
      id="side-menu"
      className={`fixed top-0 left-0 h-full z-[var(--z-index-modal)] w-72 max-w-[82vw] glass-panel rounded-r-3xl flex flex-col transform transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      aria-hidden={!isOpen}
      aria-label="Mobile navigation drawer"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-global-border-color)]/30">
        <span className="text-lg font-extrabold tracking-tight text-shimmer">KIZORA</span>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-full text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={isActive => isActive
              ? 'flex items-center gap-3 px-3 py-3 rounded-xl transition-colors bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] font-medium'
              : 'flex items-center gap-3 px-3 py-3 rounded-xl transition-colors text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)]'}
          >
            <item.icon className="w-5 h-5" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}

        <div className="border-t border-[var(--color-global-border-color)]/30 pt-3 mt-3 space-y-1">
          <button
            type="button"
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            <DicesIcon className="w-5 h-5" aria-hidden="true" />
            Random Anime
          </button>

          <button
            type="button"
            onClick={() => {
              toast.info("You're all caught up — no new notifications.");
              onClose();
            }}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            Notifications
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
            <span>Theme ({theme === 'dark' ? 'Dark' : 'Light'})</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={() => {
                logout();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 transition-colors"
            >
              <LogOutIcon className="w-5 h-5" aria-hidden="true" />
              Logout
            </button>
          )}
        </div>
        </nav>
      </aside>
  );
};
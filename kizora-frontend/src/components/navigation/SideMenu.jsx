import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home, Search, Calendar, Bookmark, User,
  Heart, Dices, Settings, LogOut, ChevronDown,
  LogOut as LogOutIcon, Settings as SettingsIcon, Dices as DicesIcon
} from 'lucide-react';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';
import { useSettings } from '../../providers/SettingsProvider';

export const SideMenu = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { settings } = useSettings();

  const menuItems = [
    { to: '/', icon: Home, label: 'Home' },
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
          className="fixed inset-0 bg-black/50 backdrop-blur z-40"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Side Panel */}
      <aside
        className={`
          fixed top-16 left-0 h-[calc(100vh-4rem)] z-50
          bg-purple-900/95 backdrop-blur rounded-r-2xl border-r border-purple-700/50
          transform transition-transform duration-300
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
                `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors
                 ${isActive
                    ? 'bg-purple-600/30 text-purple-300 font-medium border-l-2 border-purple-400'
                    : 'text-gray-300 hover:text-white hover:bg-purple-700/20'}`
              }
            >
              <item.icon className="w-5 h-5" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}

          <div className="border-t border-purple-700/30 pt-3 mt-3">
            <button
              onClick={randomAnime}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 hover:text-white hover:bg-purple-700/30 transition-colors"
            >
              <DicesIcon className="w-5 h-5" aria-hidden="true" />
              Random Anime
            </button>

            <button
              onClick={() => {}}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 hover:text-white hover:bg-purple-700/30 transition-colors"
            >
              <Heart className="w-5 h-5" aria-hidden="true" />
              Notifications
            </button>

            <button
              onClick={toggleTheme}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-300 hover:text-white hover:bg-purple-700/30 transition-colors"
            >
              <SettingsIcon className="w-5 h-5" aria-hidden="true" />
              <span>Theme ({theme === 'dark' ? 'Dark' : 'Light'})</span>
            </button>

            {user && (
              <button
                onClick={logout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-red-300 hover:text-red-200 hover:bg-red-900/20 transition-colors"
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
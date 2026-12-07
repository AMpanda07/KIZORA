import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home, Search, Calendar, Bookmark, User,
} from 'lucide-react';

export const BottomNav = () => {
  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 h-16 z-50
                 bg-[var(--global-tertiary-bg)] border-t border-[var(--global-border-color)]
                 backdrop-blur supports-[backdrop-filter]:backdrop-blur"
      aria-label="Bottom navigation"
    >
      <div className="grid h-full grid-cols-5">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center w-full h-full
               text-xs font-medium transition-colors
               ${isActive
                 ? 'text-[var(--primary-accent)] bg-[var(--global-card)]/50'
                 : 'text-[var(--global-text-muted)] hover:text-[var(--global-text)] hover:bg-[var(--global-card)]/30'}`
            }
          >
            <item.icon className="w-5 h-5 mb-0.5" aria-hidden="true" />
            <span className="truncate max-w-[60px]">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
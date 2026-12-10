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
                 bg-[var(--color-global-tertiary-bg)] border-t border-[var(--color-global-border-color)]
                 backdrop-blur supports-[backdrop-filter]:backdrop-blur pb-safe"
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
                 ? 'text-[var(--color-primary-accent)] bg-[var(--color-global-card)]/50'
                 : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-global-card)]/30'}`
            }
            aria-current={({ isActive }) => isActive ? 'page' : undefined}
          >
            <item.icon className="w-6 h-6" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
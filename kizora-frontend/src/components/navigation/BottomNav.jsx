import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Home, Search, Calendar, Bookmark, User,
} from 'lucide-react';

export const BottomNav = () => {
  const location = useLocation();
  const navItems = [
    { to: '/home', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 px-3"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 0.75rem)' }}
      aria-label="Bottom navigation"
    >
      <div className="mx-auto w-full max-w-md">
        <div className="glass-pill rounded-full px-1.5 py-1.5 flex items-center justify-between gap-0.5">
          {navItems.map((item) => {
            const isActive =
              item.to === '/home'
                ? location.pathname === '/home' || location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex-1 min-w-0 flex flex-col items-center justify-center py-1.5 min-h-[44px] rounded-full
                             text-[10px] font-medium transition-all duration-300
                             ${isActive
                               ? 'text-[var(--color-primary-accent)]'
                               : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)]'}`}
              >
                {isActive && (
                  <span
                    className="absolute inset-0 rounded-full bg-[var(--color-primary-accent-tr)] shadow-glow"
                    aria-hidden="true"
                  />
                )}
                <item.icon
                  className={`relative w-5 h-5 transition-transform duration-300 ${isActive ? 'scale-110 -translate-y-0.5' : ''}`}
                  aria-hidden="true"
                />
                <span className="relative mt-0.5 truncate max-w-full px-1">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

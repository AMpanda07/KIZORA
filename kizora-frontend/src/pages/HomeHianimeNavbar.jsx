import React from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, Home, Calendar, Star, Flame } from 'lucide-react';
import { SideMenu } from '../components/navigation/SideMenu';

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/trending', label: 'Trending', icon: Flame },
  { to: '/recent', label: 'Recent', icon: Calendar },
  { to: '/popular', label: 'Popular', icon: Star },
];

export function KizoraNavbar({ onMenuClick }) {
  return (
    <nav className="bg-[var(--color-global-primary-bg)]/90 backdrop-blur-md border-b border-white/[.08]">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo/Links */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all
                   ${isActive
                    ? 'bg-[var(--color-primary-accent)]/10 text-[var(--color-primary-accent)]'
                    : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5'
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            ))}
          </div>

          {/* Hamburger for mobile */}
          <button
            className="md:hidden flex items-center gap-2 px-3 py-1.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
            onClick={onMenuClick}
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
            <span className="text-sm font-medium">Menu</span>
          </button>

          {/* Right side - only user profile on mobile */}
          <div className="flex items-center gap-2">
            {/* Search and profile handled in Hero section for mobile */}
          </div>
        </div>
      </div>
    </nav>
  );
}
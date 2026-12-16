import React from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, Home, Search, Calendar, User, LogOut as LogOutIcon } from 'lucide-react';
import { SideMenu } from '../navigation/SideMenu';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';

export function HomeHianimeNavbar({ onMenuClick }) {
  const { user, login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { to: '/home', label: 'Home', icon: Home },
    { to: '/search', label: 'Search', icon: Search },
    { to: '/schedule', label: 'Schedule', icon: Calendar },
    { to: '/watchlist', label: 'Watchlist', icon: User },
  ];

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

          {/* Right side - user profile and theme */}
          <div className="flex items-center gap-2">
            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2.5 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="5" />
                <path
                  d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3Z"
                  fill-rule="evenodd"
                />
                <path
                  d="M6 8a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4Zm4.146-2.854a.5.5 0 01.708 0l1.293 1.293a.5.5 0 01-.708.708L11 5.207V9.5a.5.5 0 01-1 0V5.207l-1.848 1.85a.5.5 0 11-.708-.708l2.5-2.5z"
                  fill-rule="evenodd"
                />
              </svg> : <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 2v6h6l-6 6-6-6H12zm0-2a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2V4a2 2 0 012-2h4z" />
              </svg>}
            </button>

            {/* User menu (mobile) */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1.5 pr-2.5 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] transition-colors"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  aria-label="User menu"
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt=""
                      className="w-7 h-7 rounded-full ring-1 ring-white/10"
                    />
                  ) : (
                    <div
                      className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--color-primary-accent)]/25 to-[var(--color-global-card)]/50 flex items-center justify-center ring-1 ring-white/10"
                    >
                      <svg
                        className="w-4 h-4 text-[var(--color-primary-accent)]"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zM12 7a5 5 0 100-10 5 5 0 000 10z"
                        />
                      </svg>
                    </div>
                  )}
                  <svg
                    className="w-3.5 h-3.5 transition-transform duration-200 {userMenuOpen ? 'rotate-180' : ''}"
                    aria-hidden="true"
                  />
                </button>

                {userMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-[var(--z-index-modal-backdrop)]"
                      onClick={() => setUserMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-3 w-64 glass-panel rounded-2xl shadow-xl py-2 z-[var(--z-index-modal)] animate-slide-down">
                      <div className="px-4 py-3 border-b border-[var(--color-global-border-color)]/30">
                        <p className="font-medium text-[var(--color-global-text)] truncate">{user.name || 'User'}</p>
                        <p className="text-xs text-[var(--color-global-text-dim)] truncate">{user.email}</p>
                      </div>
                      <NavLink
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
                      >
                        <svg className="w-4 h-4" aria-hidden="true" />
                        Profile
                      </NavLink>
                      <NavLink
                        to="/watchlist"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
                      >
                        <svg className="w-4 h-4" aria-hidden="true" />
                        Watchlist
                      </NavLink>
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 transition-colors"
                      >
                        <svg className="w-4 h-4" aria-hidden="true" />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSideMenuOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
                aria-label="Menu"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
                <span className="text-sm font-medium">Menu</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
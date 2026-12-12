import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Menu, Sun, Moon, Bell, ChevronDown, User, LogOut
} from 'lucide-react';
import { SideMenu } from '../navigation/SideMenu';
import { DropSearch } from '../navigation/DropSearch';
import { LiveClock } from '../common/LiveClock';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';

export const KizoraNavbar = () => {
  const [sideMenuOpen, setSideMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const { user, login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  // Condense navbar after the page starts scrolling
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/search', label: 'Search' },
    { to: '/schedule', label: 'Schedule' },
    { to: '/watchlist', label: 'Watchlist' },
  ];

  return (
    <>
      {/* Mobile menu button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-[var(--z-index-navbar)] p-2.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
        onClick={() => setSideMenuOpen(true)}
        aria-label="Open menu"
        aria-expanded={sideMenuOpen}
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Side Menu */}
      <SideMenu isOpen={sideMenuOpen} onClose={() => setSideMenuOpen(false)} />

      {/* Desktop Navbar */}
      <nav
        className={`hidden lg:flex lg:max-w-[1560px] 2xl:max-w-[1900px] mx-auto items-center justify-between px-6 fixed w-full z-[var(--z-index-navbar)] transition-all duration-300 ${
          scrolled ? 'py-2 glass-nav shadow-lg' : 'py-3 bg-transparent border-b border-transparent'
        }`}
      >
        {/* Logo */}
        <NavLink
          to="/"
          className="flex items-center gap-2 text-xl font-extrabold tracking-tight"
          aria-label="KIZORA Home"
        >
          <span className="text-shimmer">KIZORA</span>
        </NavLink>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-1 p-1 rounded-full glass-pill">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200
                 ${isActive
                    ? 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] shadow-[inset_0_1px_0_rgba(255,255,255,.08)]'
                    : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5'}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="sr-only">Current page: </span>}
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Search */}
        <div className="flex-1 max-w-[11rem] xl:max-w-[13rem] mx-3 xl:mx-4 hidden md:block">
          <DropSearch placeholder="Search anime..." autoFocus={false} />
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2">
          {/* Live clock (real-time) */}
          <LiveClock className="hidden xl:flex px-3 py-1.5 rounded-full glass-pill" showSeconds />

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] hover:bg-white/5 transition-colors"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Notifications */}
          <button
            className="p-2 rounded-full text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] hover:bg-white/5 transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 live-dot" aria-hidden="true" />
          </button>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 p-1.5 pr-2.5 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] transition-colors"
              aria-expanded={userMenuOpen}
              aria-haspopup="true"
              aria-label="User menu"
            >
              {user ? (
                <>
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="w-7 h-7 rounded-full ring-1 ring-white/10" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--color-primary-accent)]/25 to-[var(--color-global-card)]/50 flex items-center justify-center ring-1 ring-white/10">
                      <User className="w-4 h-4 text-[var(--color-primary-accent)]" />
                    </div>
                  )}
                  <span className="hidden sm:block text-sm font-medium">{user.name || 'User'}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </>
              ) : (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--color-primary-accent)]/25 to-[var(--color-global-card)]/50 flex items-center justify-center ring-1 ring-white/10">
                  <User className="w-4 h-4 text-[var(--color-primary-accent)]" />
                </div>
              )}
            </button>

            {userMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-[var(--z-index-modal-backdrop)]"
                  onClick={() => setUserMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 mt-3 w-60 glass-panel rounded-2xl shadow-xl py-2 z-[var(--z-index-modal)] animate-slide-down">
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-white/5">
                        <p className="font-medium text-[var(--color-global-text)] truncate">{user.name}</p>
                        <p className="text-xs text-[var(--color-global-text-dim)] truncate">{user.email}</p>
                      </div>
                      <NavLink
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </NavLink>
                      <NavLink
                        to="/watchlist"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/5 transition-colors"
                      >
                        <Bell className="w-4 h-4" />
                        Watchlist
                      </NavLink>
                      <button
                        onClick={logout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-danger)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </>
                  ) : (
                    <div className="p-4 text-center">
                      <p className="text-sm text-[var(--color-global-text-muted)] mb-3">Sign in to access your watchlist</p>
                      <button
                        onClick={() => login({ name: 'Anime Fan', email: 'fan@kizora.app' })}
                        className="w-full bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] text-sm font-semibold py-2 rounded-xl hover:brightness-110 hover:-translate-y-0.5 transition-all shadow-glow"
                      >
                        Sign In
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile Search Bar */}
      <div className="lg:hidden fixed top-16 left-0 right-0 px-4 pb-3 pt-1 z-[var(--z-index-navbar)] bg-gradient-to-b from-[#161820cc] to-transparent backdrop-blur-md">
        <DropSearch placeholder="Search anime..." autoFocus={false} />
      </div>
    </>
  );
};

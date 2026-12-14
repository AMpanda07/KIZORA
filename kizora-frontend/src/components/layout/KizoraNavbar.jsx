import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Menu, Sun, Moon, Bell, ChevronDown, User, LogOut, Search,
} from 'lucide-react';
import { SideMenu } from '../navigation/SideMenu';
import { DropSearch } from '../navigation/DropSearch';
import { LiveClock } from '../common/LiveClock';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';
import { useToast } from '../common/Toaster';

export const KizoraNavbar = () => {
  const [sideMenuOpen, setSideMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const { user, login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  // Condense navbar after the page starts scrolling
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { to: '/home', label: 'Home' },
    { to: '/search', label: 'Search' },
    { to: '/schedule', label: 'Schedule' },
    { to: '/watchlist', label: 'Watchlist' },
  ];

  const handleNotifications = () => {
    toast.info("You're all caught up — no new episode alerts right now.");
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <header
        className={`lg:hidden fixed top-0 inset-x-0 z-[var(--z-index-navbar)] transition-all duration-300 ${
          scrolled ? 'glass-nav shadow-md' : 'bg-[var(--color-global-primary-bg)]/70 backdrop-blur-md border-b border-[var(--color-global-border-color)]/30'
        }`}
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="flex items-center justify-between px-3 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="flex items-center justify-center w-11 h-11 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
              onClick={() => setSideMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={sideMenuOpen}
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <NavLink
              to="/home"
              className="text-lg font-extrabold tracking-tight px-1"
              aria-label="KIZORA Home"
            >
              <span className="text-shimmer">KIZORA</span>
            </NavLink>
          </div>

          <div className="flex items-center gap-1.5">
            <NavLink
              to="/search"
              className="flex items-center justify-center w-11 h-11 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
              aria-label="Search anime"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </NavLink>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center justify-center w-11 h-11 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {/* Side Menu */}
      <SideMenu isOpen={sideMenuOpen} onClose={() => setSideMenuOpen(false)} />

      {/* Desktop Navbar */}
      <header
        className={`hidden lg:block fixed top-0 inset-x-0 z-[var(--z-index-navbar)] transition-all duration-300 ${
          scrolled ? 'glass-nav shadow-lg' : 'bg-transparent border-b border-transparent'
        }`}
      >
        <nav
          aria-label="Primary navigation"
          className={`max-w-[1560px] 2xl:max-w-[1900px] mx-auto flex items-center justify-between gap-4 px-6 transition-all duration-300 ${
            scrolled ? 'py-2' : 'py-3'
          }`}
        >
          {/* Logo */}
          <NavLink
            to="/home"
            className="flex items-center gap-2 text-xl font-extrabold tracking-tight flex-shrink-0"
            aria-label="KIZORA Home"
          >
            <span className="text-shimmer">KIZORA</span>
          </NavLink>

          {/* Navigation Links */}
          <div className="flex items-center gap-1 p-1 rounded-full glass-pill flex-shrink-0">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200
                   ${isActive
                      ? 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] shadow-[inset_0_1px_0_rgba(255,255,255,.08)]'
                      : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)]'}`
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

          {/* Desktop Quick Search */}
          <DropSearch className="w-56 xl:w-72" placeholder="Quick search..." />

          {/* Right Side Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Live clock (real-time) */}
            <LiveClock className="hidden xl:flex px-3 py-1.5 rounded-full glass-pill" showSeconds />

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2.5 rounded-full text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] hover:bg-[var(--color-surface-hover)] transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={handleNotifications}
              className="p-2.5 rounded-full text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] hover:bg-[var(--color-surface-hover)] transition-colors relative"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              <span className="absolute top-2 right-2 live-dot" aria-hidden="true" />
            </button>

            {/* User Menu */}
            <div className="relative">
              <button
                type="button"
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
                        <User className="w-4 h-4 text-[var(--color-primary-accent)]" aria-hidden="true" />
                      </div>
                    )}
                    <span className="hidden sm:block text-sm font-medium">{user.name || 'User'}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </>
                ) : (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[var(--color-primary-accent)]/25 to-[var(--color-global-card)]/50 flex items-center justify-center ring-1 ring-white/10">
                    <User className="w-4 h-4 text-[var(--color-primary-accent)]" aria-hidden="true" />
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
                        <div className="px-4 py-3 border-b border-[var(--color-global-border-color)]/30">
                          <p className="font-medium text-[var(--color-global-text)] truncate">{user.name}</p>
                          <p className="text-xs text-[var(--color-global-text-dim)] truncate">{user.email}</p>
                        </div>
                        <NavLink
                          to="/profile"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
                        >
                          <User className="w-4 h-4" aria-hidden="true" />
                          Profile
                        </NavLink>
                        <NavLink
                          to="/watchlist"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
                        >
                          <Bell className="w-4 h-4" aria-hidden="true" />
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
                          <LogOut className="w-4 h-4" aria-hidden="true" />
                          Logout
                        </button>
                      </>
                    ) : (
                      <div className="p-4 text-center">
                        <p className="text-sm text-[var(--color-global-text-muted)] mb-3">Sign in to access your watchlist</p>
                        <button
                          type="button"
                          onClick={() => {
                            login({ name: 'Anime Fan', email: 'fan@kizora.app' });
                            setUserMenuOpen(false);
                          }}
                          className="w-full bg-[var(--color-primary-accent)] text-white text-sm font-semibold py-2 rounded-xl hover:brightness-110 hover:-translate-y-0.5 transition-all shadow-glow"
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
      </header>
    </>
  );
};

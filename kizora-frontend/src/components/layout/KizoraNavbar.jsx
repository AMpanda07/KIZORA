import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, Sun, Moon, Bell, ChevronDown, User, LogOut } from 'lucide-react';
import { SideMenu } from '../navigation/SideMenu';
import { DropSearch } from '../navigation/DropSearch';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';

export const KizoraNavbar = () => {
  const [sideMenuOpen, setSideMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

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
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-purple-900/80 border border-purple-700/50 hover:bg-purple-700/30 transition-colors"
        onClick={() => setSideMenuOpen(true)}
        aria-label="Open menu"
        aria-expanded={sideMenuOpen}
      >
        <Menu className="w-6 h-6 text-white" aria-hidden="true" />
      </button>

      {/* Side Menu */}
      <SideMenu isOpen={sideMenuOpen} onClose={() => setSideMenuOpen(false)} />

      {/* Desktop Navbar */}
      <nav className="hidden lg:flex lg:max-w-[1340px] 2xl:max-w-[1900px] mx-auto items-center justify-between px-6 py-3 bg-purple-900/95 backdrop-blur fixed w-full z-50">
        {/* Logo */}
        <NavLink to="/" className="flex items-center gap-2 font-bold text-xl text-white" aria-label="KIZORA Home">
          <span className="bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">KIZORA</span>
        </NavLink>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-4 py-2 rounded-lg text-sm font-medium transition-colors
                 ${isActive
                    ? 'bg-purple-600/30 text-purple-300'
                    : 'text-gray-300 hover:text-white hover:bg-purple-700/20'}`
              }
              aria-current={({ isActive }) => isActive ? 'page' : undefined}
            >
              {item.label}
            </NavLink>
          ))}
        </div>

        {/* Search */}
        <div className="flex-1 max-w-md mx-8 hidden md:block">
          <DropSearch placeholder="Search anime..." autoFocus={false} />
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-purple-700/30 transition-colors"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Notifications */}
          <button className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-purple-700/30 transition-colors relative" aria-label="Notifications">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" aria-hidden="true" />
          </button>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-purple-700/30 transition-colors"
              aria-expanded={userMenuOpen}
              aria-haspopup="true"
              aria-label="User menu"
            >
              {user ? (
                <>
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="w-8 h-8 rounded-full" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-purple-600/30 flex items-center justify-center">
                      <User className="w-4 h-4 text-purple-300" />
                    </div>
                  )}
                  <span className="hidden sm:block font-medium">{user.name || 'User'}</span>
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                </>
              ) : (
                <div className="w-8 h-8 rounded-full bg-purple-600/30 flex items-center justify-center">
                  <User className="w-4 h-4 text-purple-300" />
                </div>
              )}
            </button>

            {userMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setUserMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 mt-2 w-56 bg-purple-900/95 backdrop-blur rounded-lg border border-purple-700/50 shadow-xl py-2 z-50 animate-slide-down">
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-purple-700/50">
                        <p className="font-medium text-white truncate">{user.name}</p>
                        <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      </div>
                      <NavLink
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-gray-300 hover:text-white hover:bg-purple-700/20 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </NavLink>
                      <NavLink
                        to="/watchlist"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 text-gray-300 hover:text-white hover:bg-purple-700/20 transition-colors"
                      >
                        <Bell className="w-4 h-4" />
                        Watchlist
                      </NavLink>
                      <button
                        onClick={logout}
                        className="w-full flex items-center gap-3 px-4 py-2 text-red-300 hover:text-red-200 hover:bg-red-900/20 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </>
                  ) : (
                    <div className="p-4 text-center">
                      <p className="text-gray-300 mb-3">Sign in to access your watchlist</p>
                      <button className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium py-2 rounded-lg hover:brightness-110 transition-all">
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
      <div className="lg:hidden fixed top-16 left-0 right-0 px-4 pb-4 bg-purple-900/95 backdrop-blur border-b border-purple-700/50 z-40">
        <DropSearch placeholder="Search anime..." autoFocus={false} />
      </div>
    </>
  );
};
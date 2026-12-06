import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu, X, Home, Search as SearchIcon,
  Calendar, Bookmark, User, Download,
  Heart, Dices, Bell, ChevronDown as ChevronDownIcon
} from 'lucide-react';
import { DropSearch } from '../Navigation/DropSearch';
import { SideMenu } from '../Navigation/SideMenu';
import { useAuth } from '../../providers/AuthProvider';
import { useTheme } from '../../providers/ThemeProvider';
import { Avatar, defaultAvatar } from '../../lib/avatars';

export const KizoraNavbar = () => {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [showSideMenu, setShowSideMenu] = React.useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();
  const { toggleTheme } = useTheme();

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: SearchIcon, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  const randomAnime = () => {
    // Would fetch random anime from API in real implementation
    const randomId = Math.floor(Math.random() * 100) + 1;
    navigate(`/anime/${randomId}`);
  };

  return (
    <>
      {/* Side Menu Toggle (Mobile) */}
      <button
        onClick={() => setShowSideMenu(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-purple-900/80 border border-purple-700/50 hover:bg-purple-700/30"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      <SideMenu
        isOpen={showSideMenu}
        onClose={() => setShowSideMenu(false)}
      />

      {/* Desktop Navigation */}
      <nav className="hidden lg:flex lg:max-w-[1340px] 2xl:max-w-[1900px] mx-auto items-center justify-between px-6 py-3 bg-purple-900/95 backdrop-blur fixed w-full z-50">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <img
            src="/favicon.svg"
            alt="KIZORA"
            className="w-8 h-8"
          />
          <h1 className="text-xl font-bold text-white">KIZORA</h1>
        </Link>

        {/* Main Nav */}
        <div className="flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors
                 ${isActive
                   ? 'text-purple-400 bg-purple-800/30'
                   : 'text-gray-300 hover:text-white hover:bg-purple-800/20'}`
              }
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        {/* Right Side Icons */}
        <div className="flex items-center gap-4">
          <button
            onClick={randomAnime}
            className="p-2 rounded-lg text-gray-300 hover:text-purple-400 transition-colors"
            aria-label="Random anime"
          >
            <Dices className="w-5 h-5" />
          </button>

          <button
            className="p-2 rounded-lg text-gray-300 hover:text-purple-400 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
          </button>

          <DropSearch className="hidden md:block" />

          <button
            onClick={toggleTheme}
            className="px-4 py-2 rounded-full bg-purple-600/30 text-purple-300 hover:bg-purple-600 transition-colors"
            aria-label="Toggle theme"
          >
            Theme
          </button>

          <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium hover:brightness-110 transition-all active:scale-95">
            <Download size={16} />
            <span>Download</span>
          </button>

          {user ? (
            <Link
              to="/profile"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-purple-800/30 transition-colors"
            >
              <Avatar src={user.avatar} size={32} />
              <span className="hidden md:block text-sm font-medium">{user.email?.split('@')[0]}</span>
              <ChevronDownIcon className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              to="/profile"
              className="px-4 py-2 rounded-full bg-purple-600/30 text-purple-300 hover:bg-purple-600 transition-colors"
            >
              Login
            </Link>
          )}
        </div>
      </nav>

      {/* Mobile Navigation */}
      <div className="lg:hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-purple-700/50 bg-purple-900/95">
          <Link to="/" className="flex items-center gap-2">
            <img src="/favicon.svg" alt="KIZORA" className="w-7 h-7" />
            <span className="text-xl font-bold text-white">KIZORA</span>
          </Link>

          <div className="flex items-center gap-2">
            <DropSearch placeholder="Search..." className="hidden sm:block" />
            <button
              onClick={randomAnime}
              className="p-2 rounded-lg text-gray-300 hover:text-purple-400"
              aria-label="Random anime"
            >
              <Dices className="w-5 h-5" />
            </button>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 text-white hover:text-purple-400"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {mobileOpen && (
          <div className="fixed inset-y-16 left-0 right-0 bg-purple-900/95 backdrop-blur z-40 overflow-y-auto">
            <nav className="flex flex-col p-4 space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors
                     ${isActive
                       ? 'bg-purple-600/30 text-purple-300'
                       : 'text-gray-300 hover:text-white hover:bg-purple-700/20'}`
                  }
                >
                  <item.icon size={20} />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </div>
    </>
  );
};
import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Home, Search as SearchIcon, Calendar, Bookmark, User, Download } from 'lucide-react';

export const KizoraNavbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: SearchIcon, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="bg-kz-bg w-full fixed top-0 z-50">
      {/* Desktop Navigation */}
      <div className="hidden lg:flex lg:max-w-[1340px] 2xl:max-w-[1900px] mx-auto items-center justify-between px-6 py-3">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <img 
            src="/favicon.svg" 
            alt="KIZORA" 
            className="w-10 h-10"
          />
          <h1 className="text-2xl font-bold text-kz-text">KIZORA</h1>
        </Link>

        {/* Main Nav */}
        <div className="flex items-center gap-8">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-kz-primary bg-kz-card'
                    : 'text-kz-muted hover:text-kz-text hover:bg-kz-card/50'
                }`
              }
            >
              <item.icon size={18} />
              <span className="hidden sm:inline">{item.label}</span>
            </NavLink>
          ))}
        </div>

        {/* Right Side Icons */}
        <div className="flex items-center gap-4">
          <button 
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-kz-primary to-kz-secondary text-white font-medium hover:brightness-110 transition-all active:scale-95"
            aria-label="Download KIZORA App"
          >
            <Download size={18} />
            <span className="hidden sm:inline">Download</span>
          </button>
          <button className="px-4 py-2 rounded-full bg-kz-primary/20 text-kz-primary hover:bg-kz-primary/30 transition-colors">
            Login
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="lg:hidden">
        {/* Mobile Top Bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-kz-border bg-kz-bg/95">
          <Link to="/" className="flex items-center gap-2">
            <img src="/favicon.svg" alt="KIZORA" className="w-8 h-8" />
            <span className="text-xl font-bold text-kz-text">KIZORA</span>
          </Link>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 text-kz-text hover:text-kz-primary"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu Overlay */}
        {mobileOpen && (
          <div className="absolute inset-0 bg-kz-bg/95 backdrop-blur z-40 overflow-y-auto">
            <nav className="flex flex-col p-4 space-y-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive
                        ? 'bg-kz-primary/20 text-kz-primary'
                        : 'text-kz-muted hover:text-kz-text hover:bg-kz-card/50'
                    }`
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
    </nav>
  );
};
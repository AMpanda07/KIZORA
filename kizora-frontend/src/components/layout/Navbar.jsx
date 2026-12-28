import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useTheme, useAuth } from '../../providers';

const Navbar = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="kz-nav">
      <div className="kz-container kz-nav-inner">
        <Link to="/" className="kz-brand" aria-label="KIZORA Home" onClick={closeMenu}>
          <img
            src={theme === 'dark' ? '/logo-dark.png' : '/logo-light.png'}
            alt="KIZORA"
            className="kz-brand-logo"
          />
        </Link>

        <nav className={`kz-nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end className="kz-nav-link" onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/anime" className="kz-nav-link" onClick={closeMenu}>
            Anime
          </NavLink>
          <NavLink to="/movies" className="kz-nav-link" onClick={closeMenu}>
            Movies
          </NavLink>
          <NavLink to="/schedule" className="kz-nav-link" onClick={closeMenu}>
            Schedule
          </NavLink>
          <NavLink to="/reviews" className="kz-nav-link" onClick={closeMenu}>
            Reviews
          </NavLink>
          <NavLink to="/search" className="kz-nav-link" onClick={closeMenu}>
            Search
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/watchlist" className="kz-nav-link" onClick={closeMenu}>
              Watchlist
            </NavLink>
          )}
        </nav>

        <div className="kz-nav-actions">
          <Link to="/search" className="kz-btn" aria-label="Search anime and movies" title="Search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </Link>
          <button
            type="button"
            className="kz-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>

          {isAuthenticated ? (
            <>
              <Link to="/profile" className="kz-btn">
                {user?.displayName || user?.username || 'Profile'}
              </Link>
              <button
                type="button"
                className="kz-btn kz-btn-danger kz-hide-sm"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="kz-btn kz-btn-primary">
              Sign In
            </Link>
          )}

          <button
            type="button"
            className="kz-btn kz-mobile-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useTheme, useAuth } from '../../providers';
import '../../styles/home-redesign.css';

const Navbar = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);
  const profileInitial = (user?.displayName || user?.username || '').slice(0, 1).toUpperCase();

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

        <div className="kz-nav-actions">
          <Link
            to="/search"
            className="kz-btn"
            aria-label="Search anime and movies"
            title="Search"
            style={{ padding: '8px' }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </Link>

          <button
            type="button"
            className="kz-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            style={{ padding: '8px' }}
          >
            {theme === 'dark' ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          <Link
            to="/profile"
            className={`kz-btn ${isAuthenticated ? '' : 'kz-btn-primary'}`}
            aria-label={isAuthenticated ? 'Profile' : 'Profile'}
            title={isAuthenticated ? user?.displayName || user?.username || 'Profile' : 'Profile'}
            style={{ padding: '8px', minWidth: '37px' }}
            onClick={closeMenu}
          >
            {isAuthenticated && profileInitial ? (
              <span style={{ fontWeight: 800, fontSize: '0.85rem', lineHeight: 1 }}>{profileInitial}</span>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
          </Link>

          {isAuthenticated && (
            <button
              type="button"
              className="kz-btn kz-btn-danger kz-hide-sm"
              aria-label="Logout"
              title="Logout"
              style={{ padding: '8px' }}
              onClick={() => {
                closeMenu();
                logout();
                navigate('/');
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          )}

          <button
            type="button"
            className="kz-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            title="Menu"
            style={{ padding: '8px' }}
          >
            {menuOpen ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Expandable icon + label menu for both desktop & mobile */}
      {menuOpen && (
        <nav className="kzh-menu-drawer" aria-label="Main navigation">
          <div className="kz-container kzh-menu-grid">
            <NavLink to="/" end className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
              </svg>
              <span>Home</span>
            </NavLink>
            <NavLink to="/movies" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M7 4v16M17 4v16M2 9h5M17 9h5M2 15h5M17 15h5" />
              </svg>
              <span>Movies</span>
            </NavLink>
            <NavLink to="/anime" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="2" y="7" width="20" height="14" rx="2" />
                <path d="M16 3l-4 4-4-4" />
              </svg>
              <span>Anime</span>
            </NavLink>
            <NavLink to="/schedule" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              <span>Schedule</span>
            </NavLink>
            <NavLink to="/reviews" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <span>Reviews</span>
            </NavLink>
            <NavLink to="/search" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>Search</span>
            </NavLink>
            {isAuthenticated ? (
              <NavLink to="/watchlist" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
                <span>Watchlist</span>
              </NavLink>
            ) : (
              <>
                <NavLink to="/login" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                  <span>Login</span>
                </NavLink>
                <NavLink to="/register" className={({ isActive }) => `kzh-menu-item ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                  <span>Sign Up</span>
                </NavLink>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;

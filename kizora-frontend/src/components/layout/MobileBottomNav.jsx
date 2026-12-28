import React from 'react';
import { NavLink } from 'react-router-dom';
import '../../styles/home-redesign.css';

const MobileBottomNav = () => {
  return (
    <nav className="kzh-bottom-nav" aria-label="Mobile navigation">
      <NavLink to="/" end className={({ isActive }) => `kzh-bottom-item ${isActive ? 'active' : ''}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
        </svg>
        <span>Home</span>
      </NavLink>

      <NavLink to="/movies" className={({ isActive }) => `kzh-bottom-item ${isActive ? 'active' : ''}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polygon points="10 14 14 10 12 12" fill="currentColor" />
        </svg>
        <span>Discover</span>
      </NavLink>

      <NavLink to="/reviews" className={({ isActive }) => `kzh-bottom-item ${isActive ? 'active' : ''}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
        <span>Reviews</span>
      </NavLink>

      <NavLink to="/watchlist" className={({ isActive }) => `kzh-bottom-item ${isActive ? 'active' : ''}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        <span>Lists</span>
      </NavLink>

      <NavLink to="/profile" className={({ isActive }) => `kzh-bottom-item ${isActive ? 'active' : ''}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        <span>Profile</span>
      </NavLink>
    </nav>
  );
};

export default MobileBottomNav;

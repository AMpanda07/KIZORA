import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../providers';

const Footer = () => {
  const { theme } = useTheme();
  return (
    <footer className="kz-footer">
      <div className="kz-container kz-footer-inner">
        <div className="kz-footer-brand">
          <Link to="/" aria-label="KIZORA Home">
            <img
              src={theme === 'dark' ? '/logo-dark.png' : '/logo-light.png'}
              alt="KIZORA"
              style={{ height: '20px', width: 'auto', display: 'block' }}
            />
          </Link>
          <span>Anime &amp; Movie Discovery, Community Reviews &amp; Release Schedules</span>
        </div>
        <nav className="kz-footer-links" aria-label="Footer navigation">
          <Link to="/movies">Movies</Link>
          <Link to="/anime">Anime</Link>
          <Link to="/schedule">Schedule</Link>
          <Link to="/reviews">Reviews</Link>
          <Link to="/search">Search</Link>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;

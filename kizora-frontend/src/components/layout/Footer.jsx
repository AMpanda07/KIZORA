import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../providers';

const Footer = () => {
  const { theme } = useTheme();
  return (
    <footer className="kz-footer">
      <div
        className="kz-container"
        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <img
            src={theme === 'dark' ? '/logo-dark.png' : '/logo-light.png'}
            alt="KIZORA"
            style={{ height: '20px', width: 'auto', display: 'block' }}
          />
          <span>Anime &amp; Movie Discovery, Community Reviews &amp; Release Schedules</span>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          <Link to="/anime">Anime</Link>
          <Link to="/movies">Movies</Link>
          <Link to="/schedule">Schedule</Link>
          <Link to="/reviews">Reviews</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

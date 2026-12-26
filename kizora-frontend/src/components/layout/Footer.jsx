import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="kz-footer">
      <div
        className="kz-container"
        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px' }}
      >
        <span>KIZORA — Anime &amp; Movie Discovery, Community Reviews &amp; Release Schedules</span>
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

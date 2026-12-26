import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="kz-container kz-main" style={{ textAlign: 'center', paddingTop: '64px' }}>
      <div className="kz-panel" style={{ maxWidth: '480px', margin: '0 auto', display: 'grid', gap: '14px' }}>
        <span className="kz-badge" style={{ justifySelf: 'center' }}>404</span>
        <h1 className="kz-section-title" style={{ fontSize: '1.8rem' }}>Page Not Found</h1>
        <p style={{ margin: 0, color: 'var(--kz-text-muted)' }}>
          The page you requested does not exist on KIZORA.
        </p>
        <Link to="/" className="kz-btn kz-btn-primary" style={{ justifySelf: 'center' }}>
          Return Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;

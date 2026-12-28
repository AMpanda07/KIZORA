import React from 'react';
import { Link } from 'react-router-dom';

const HomeSectionHeader = ({ title, to, linkLabel = 'See All' }) => {
  return (
    <div className="kzh-section-head">
      <div className="kzh-section-title-wrap">
        <span className="kzh-section-indicator" aria-hidden="true" />
        <h2 className="kz-section-title">{title}</h2>
      </div>
      {to && (
        <Link to={to} className="kz-link-more" style={{ color: 'var(--kz-accent-strong)' }}>
          {linkLabel} &rsaquo;
        </Link>
      )}
    </div>
  );
};

export default HomeSectionHeader;

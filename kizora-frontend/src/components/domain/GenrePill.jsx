import React from 'react';
import { Link } from 'react-router-dom';

// Genre pills for the home page
export const GenrePill = ({ genre }) => {
  return (
    <Link
      to={`/search?genre=${encodeURIComponent(genre)}`}
      className="px-3 py-1.5 rounded-full bg-kz-card hover:bg-kz-border transition-colors text-sm font-medium text-kz-text border border-kz-border"
    >
      {genre}
    </Link>
  );
};
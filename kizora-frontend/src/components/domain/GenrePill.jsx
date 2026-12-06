import React from 'react';
import { Link } from 'react-router-dom';

/**
 * GenrePill — accessible genre filter pill with proper focus states
 */
export const GenrePill = ({ genre, active = false, onClick }) => {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.(e);
    }
  };

  const baseClasses = `
    inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full
    text-sm font-medium transition-all duration-[var(--transition-fast)]
    border focus-visible:outline-none
    focus-visible:ring-2 focus-visible:ring-[var(--primary-accent)]
    focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--global-primary-bg)]
  `;

  const activeClasses = active
    ? 'bg-[var(--primary-accent)] text-[var(--global-primary-bg)] border-transparent cursor-default'
    : 'bg-[var(--global-tertiary-bg)] hover:bg-[var(--global-div)] text-[var(--global-text)] border-[var(--global-border-color)]';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        onKeyDown={handleKeyDown}
        className={`${baseClasses} ${activeClasses}`}
        aria-pressed={active}
        aria-label={active ? `Remove ${genre} filter` : `Filter by ${genre}`}
      >
        {genre}
      </button>
    );
  }

  return (
    <Link
      to={`/search?genre=${encodeURIComponent(genre)}`}
      className={`${baseClasses} ${activeClasses}`}
      aria-label={`Browse ${genre} anime`}
    >
      {genre}
    </Link>
  );
};
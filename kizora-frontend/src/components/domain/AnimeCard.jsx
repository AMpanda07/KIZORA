import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Star } from 'lucide-react';

/**
 * AnimeCard — accessible anime card component with vertical/horizontal layouts.
 * Uses CSS variables, proper ARIA, and focus-visible states.
 */
export const AnimeCard = ({ anime, layout = 'vertical' }) => {
  const animeId = anime._id || anime.malId || anime.id || '';
  const title = anime.title || 'Untitled';
  const score = anime.score;
  const coverImage = anime.coverImage || anime.poster || anime.bannerImage;
  const genres = anime.genres || [];

  if (layout === 'horizontal') {
    return (
      <Link
        to={`/anime/${animeId}`}
        className="
          group flex bg-[var(--global-tertiary-bg)]
          rounded-lg overflow-hidden
          border border-[var(--global-border-color)]
          hover:border-[var(--primary-accent-tr)]
          transition-colors duration-[var(--transition-base)]
          focus-visible:outline-none
          focus-visible:ring-2 focus-visible:ring-[var(--primary-accent)]
          focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--global-primary-bg)]
        "
        aria-label={title}
      >
        <div className="w-24 sm:w-32 h-36 sm:h-48 flex-shrink-0 relative">
          <img
            src={coverImage || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600'}
            alt=""
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[var(--transition-slow)]"
            loading="lazy"
            aria-hidden="true"
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-[var(--transition-base)] flex items-center justify-center">
            <Play
              className="text-white"
              size={20}
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="p-3 flex flex-col flex-1 min-w-0">
          <h3 className="font-semibold text-sm sm:text-base line-clamp-2 text-[var(--global-text)] group-hover:text-[var(--primary-accent)] transition-colors duration-[var(--transition-fast)]">
            {title}
          </h3>
          <div className="flex items-center text-xs text-[var(--global-text-muted)] mt-1 gap-2">
            {score && (
              <span className="flex items-center gap-1">
                <Star size={12} className="text-[var(--success)]" aria-hidden="true" />
                {score}
              </span>
            )}
            {genres.length > 0 && (
              <span className="hidden sm:inline truncate max-w-[120px]">
                {genres.slice(0, 2).join(', ')}
              </span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/anime/${animeId}`}
      className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--global-primary-bg)] rounded-lg"
      aria-label={title}
    >
      <div className="relative rounded-lg overflow-hidden aspect-[2/3] mb-2 border border-transparent group-hover:border-[var(--primary-accent-tr)] transition-colors duration-[var(--transition-base)]">
        <img
          src={coverImage || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600'}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[var(--transition-slow)]"
          loading="lazy"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-[var(--transition-base)] flex items-center justify-center">
          <Play className="text-white" size={28} aria-hidden="true" />
        </div>
        <div className="absolute top-2 right-2 bg-black/70 px-2 py-0.5 rounded text-xs font-bold flex items-center gap-1">
          <Star size={10} className="text-[var(--success)]" aria-hidden="true" />
          {score || '-'}
        </div>
      </div>
      <h3 className="font-semibold text-sm text-[var(--global-text)] group-hover:text-[var(--primary-accent)] transition-colors duration-[var(--transition-fast)] line-clamp-1">
        {title}
      </h3>
    </Link>
  );
};
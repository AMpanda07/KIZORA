import React from 'react';
import { NavLink } from 'react-router-dom';
import { PlayCircle, Bookmark, Clock } from 'lucide-react';

export function AnimeCard({
  anime,
  variant = 'default', // 'default' | 'compact' | 'hero'
  showProgress = true,
  className = '',
}) {
  if (!anime) return null;

  const id = anime._id || anime.malId || anime.id || '';
  const title = anime.title || anime.title_english || anime.title_romaji || 'Unknown';
  const image = anime.coverImage || anime.image || '';
  const genres = anime.genres || [];
  const status = anime.status || '';
  const episodes = anime.episodes || anime.totalEpisodes || '';
  const score = anime.averageScore || anime.score || '';
  const progress = anime.progress || 0;
  const isWatchlisted = anime.isWatchlisted || false;

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'finished':
      case 'completed':
        return 'text-green-400 bg-green-900/30 border-green-700/50';
      case 'releasing':
      case 'airing':
        return 'text-[var(--color-primary-accent)] bg-purple-900/30 border-purple-700/50';
      case 'not yet released':
      case 'upcoming':
        return 'text-yellow-400 bg-yellow-900/30 border-yellow-700/50';
      default:
        return 'text-[var(--color-global-text-muted)] bg-[var(--color-global-card)]/30 border-[var(--color-global-border-color)]/50';
    }
  };

  const variants = {
    default: 'group relative flex flex-col bg-[var(--color-global-card)] rounded-xl overflow-hidden border border-[var(--color-global-border-color)] transition-all duration-300 hover:border-[var(--color-primary-accent)] hover:shadow-glow',
    compact: 'group relative flex flex-col bg-[var(--color-global-card)] rounded-lg overflow-hidden border border-[var(--color-global-border-color)] transition-all duration-300 hover:border-[var(--color-primary-accent)]',
    hero: 'group relative flex flex-col bg-[var(--color-global-card)] rounded-2xl overflow-hidden border border-[var(--color-global-border-color)] transition-all duration-300 hover:border-[var(--color-primary-accent)] hover:shadow-glow',
  };

  return (
    <NavLink
      to={`/anime/${id}`}
      className={`${variants[variant]} ${className}`}
      aria-label={`View ${title}`}
    >
      <div className="relative aspect-[2/3] overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-900/30 to-indigo-900/30 flex items-center justify-center">
            <PlayCircle className="w-12 h-12 text-purple-400/50" aria-hidden="true" />
          </div>
        )}

        {/* Status Badge */}
        {status && (
          <span className={`absolute top-2 left-2 px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(status)}`}>
            {status}
          </span>
        )}

        {/* Watchlist Button */}
        <button
          className={`absolute top-2 right-2 p-1.5 rounded-full transition-colors ${
            isWatchlisted
              ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
              : 'bg-black/50 text-gray-300 hover:text-white hover:bg-purple-600/30 border border-[var(--color-global-border-color)]'
          }`}
          aria-label={isWatchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
          onClick={(e) => e.preventDefault()}
        >
          <Bookmark className={`w-4 h-4 ${isWatchlisted ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>

        {/* Progress Bar */}
        {showProgress && progress > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[var(--color-global-border-color)]/50">
            <div
              className="h-full bg-[var(--color-primary-accent)] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Watch progress: ${progress}%`}
            />
          </div>
        )}

        {/* Play Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300 flex items-center justify-center">
          <div className="p-3 rounded-full bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] transform scale-95 group-hover:scale-100 transition-transform duration-300" aria-hidden="true">
            <PlayCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="p-3 space-y-1.5 min-h-[80px] flex flex-col">
        <h3 className="font-medium text-white line-clamp-1 group-hover:text-[var(--color-primary-accent)] transition-colors">
          {title}
        </h3>

        <div className="flex items-center gap-2 text-xs text-[var(--color-global-text-muted)]">
          {score && (
            <span className="flex items-center gap-1 text-purple-400 font-medium">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              {score}
            </span>
          )}
          {episodes && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              {episodes} eps
            </span>
          )}
        </div>

        {genres.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {genres.slice(0, 3).map((genre, i) => (
              <span
                key={i}
                className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[var(--color-global-tertiary-bg)] text-[var(--color-global-text-muted)] border border-[var(--color-global-border-color)] line-clamp-1"
              >
                {genre}
              </span>
            ))}
            {genres.length > 3 && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[var(--color-global-tertiary-bg)] text-[var(--color-global-text-dim)] border border-[var(--color-global-border-color)]">
                +{genres.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </NavLink>
  );
}

export function AnimeCardGrid({ animeList, className = '', ...props }) {
  if (!animeList?.length) {
    return (
      <div className="text-center py-12 text-[var(--color-global-text-muted)]">
        <p>No anime found</p>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 ${className}`}
      role="list"
      aria-label="Anime grid"
    >
      {animeList.map((anime, index) => (
        <AnimeCard key={anime._id || anime.malId || anime.id || index} anime={anime} {...props} />
      ))}
    </div>
  );
}
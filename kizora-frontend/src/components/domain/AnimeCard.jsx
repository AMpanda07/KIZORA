import React from 'react';
import { NavLink } from 'react-router-dom';
import { PlayCircle, Bookmark, Clock, Star } from 'lucide-react';
import { useWatchlist } from '../../providers/WatchlistProvider';

export function AnimeCard({
  anime,
  variant = 'default', // 'default' | 'compact' | 'hero'
  showProgress = true,
  className = '',
}) {
  // Hooks must run unconditionally (before any early return)
  const cardRef = React.useRef(null);
  const { isWatchlisted: inWatchlist, toggleWatchlist } = useWatchlist();

  if (!anime) return null;

  // Mouse-tracked spotlight (Aceternity style): exposes --mx/--my to CSS
  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const id = anime._id || anime.malId || anime.id || '';
  const watchlistId = anime.malId ?? anime.id ?? anime._id ?? '';
  const title = anime.title || anime.title_english || anime.title_romaji || 'Unknown';
  const image = anime.coverImage || anime.image || '';
  const genres = anime.genres || [];
  const status = anime.status || '';
  const episodes = anime.episodes || anime.totalEpisodes || '';
  // Use TMDb rating if available (vote_average is 0-10), fallback to AniList score
  const tmdbScore = anime.tmdb?.vote_average;
  const score = tmdbScore ? tmdbScore.toFixed(1) : (anime.averageScore || anime.score || '');
  const progress = anime.progress || 0;
  const watchlisted = inWatchlist(watchlistId);

  const handleToggleWatchlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWatchlist(anime);
  };

  const getStatusColor = (statusValue) => {
    switch (statusValue?.toLowerCase()) {
      case 'finished':
      case 'completed':
        return 'text-white bg-black/65 border-white/15 backdrop-blur-md';
      case 'releasing':
      case 'airing':
        return 'text-white bg-[var(--color-primary-accent)]/90 border-white/20 backdrop-blur-md';
      case 'not yet released':
      case 'upcoming':
        return 'text-white bg-zinc-800/80 border-white/15 backdrop-blur-md';
      default:
        return 'text-zinc-200 bg-black/65 border-white/15 backdrop-blur-md';
    }
  };

  const variants = {
    default: 'group lift beam-card relative flex flex-col rounded-xl overflow-hidden border border-[var(--color-global-border-color)]/40 bg-[var(--color-global-card)]/85 backdrop-blur-md hover:border-[var(--color-primary-accent-tr)] hover:shadow-glow',
    compact: 'group lift relative flex flex-col rounded-lg overflow-hidden border border-[var(--color-global-border-color)]/40 bg-[var(--color-global-card)]/85 backdrop-blur-md hover:border-[var(--color-primary-accent-tr)]',
    hero: 'group lift beam-card relative flex flex-col rounded-2xl overflow-hidden border border-[var(--color-global-border-color)]/40 bg-[var(--color-global-card)]/85 backdrop-blur-md hover:border-[var(--color-primary-accent-tr)] hover:shadow-glow',
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`spotlight-card ${variants[variant] || variants.default} ${className}`}
      role="listitem"
    >
      {/* Watchlist Button (sibling of NavLink so interactive controls are not nested) */}
      <button
        type="button"
        className={`absolute top-2 right-2 z-10 p-2 rounded-full transition-all duration-300 ${
          watchlisted
            ? 'opacity-100 bg-[var(--color-primary-accent)] text-white border border-white/20 shadow-md'
            : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 bg-black/60 text-white/90 hover:text-white hover:bg-[var(--color-primary-accent)] border border-white/15 backdrop-blur-md'
        }`}
        aria-label={watchlisted ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
        aria-pressed={watchlisted}
        onClick={handleToggleWatchlist}
      >
        <Bookmark className={`w-3.5 h-3.5 ${watchlisted ? 'fill-current' : ''}`} aria-hidden="true" />
      </button>

      <NavLink
        to={`/anime/${id}`}
        className="flex flex-col flex-1 focus-visible:outline-none"
        aria-label={`View ${title}`}
      >
        <div className="relative aspect-[2/3] overflow-hidden">
          {image ? (
            <img
              src={image}
              alt={title}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[var(--color-global-card)]/50 to-[var(--color-global-surface)]/80 flex items-center justify-center">
              <PlayCircle className="w-12 h-12 text-[var(--color-primary-accent)]/60" aria-hidden="true" />
            </div>
          )}

          {/* Bottom gradient for readability */}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />

          {/* Status Badge */}
          {status && (
            <span className={`absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded-full border ${getStatusColor(status)}`}>
              {status}
            </span>
          )}

          {/* Progress Bar */}
          {showProgress && progress > 0 && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] shadow-glow transition-all duration-500"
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
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors duration-300 flex items-center justify-center">
            <div className="p-3 rounded-full bg-[var(--color-primary-accent)] text-white shadow-glow transform scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-300 ease-out" aria-hidden="true">
              <PlayCircle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="relative z-[2] p-3 space-y-1.5 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-medium text-[var(--color-global-text)] text-sm line-clamp-2 group-hover:text-[var(--color-primary-accent)] transition-colors leading-snug">
              {title}
            </h3>

            <div className="flex items-center gap-2 text-xs text-[var(--color-global-text-muted)] mt-1">
              {score && (
                <span className="flex items-center gap-1 text-[var(--color-global-text)] font-medium">
                  <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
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
          </div>

          {genres.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {genres.slice(0, 2).map((genre, i) => (
                <span
                  key={i}
                  className="px-1.5 py-0.5 text-[10px] font-medium rounded-md bg-[var(--color-global-surface)]/70 text-[var(--color-global-text-muted)] border border-[var(--color-global-border-color)]/30"
                >
                  {genre}
                </span>
              ))}
              {genres.length > 2 && (
                <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-md bg-[var(--color-global-surface)]/70 text-[var(--color-global-text-dim)] border border-[var(--color-global-border-color)]/30">
                  +{genres.length - 2}
                </span>
              )}
            </div>
          )}
        </div>
      </NavLink>
    </div>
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
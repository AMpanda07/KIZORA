import React from 'react';
import { NavLink } from 'react-router-dom';
import { Play, Clock, Check } from 'lucide-react';

export function EpisodeList({
  episodes = [],
  currentEpisodeId,
  animeId,
  onEpisodeClick,
  className = '',
  variant = 'default', // 'default' | 'compact'
}) {
  if (!episodes.length) {
    return (
      <div className="text-center py-8 text-[var(--color-global-text-muted)]" role="status">
        <p>No episodes available</p>
      </div>
    );
  }

  const getEpisodeStatus = (ep) => {
    if (ep.id === currentEpisodeId) return 'playing';
    if (ep.watched) return 'watched';
    return 'unwatched';
  };

  const getStatusStyles = (status) => {
    switch (status) {
      case 'playing':
        return 'bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] border-transparent';
      case 'watched':
        return 'bg-green-500/20 text-green-400 border-green-700/30';
      default:
        return 'bg-[var(--color-global-tertiary-bg)] text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-global-card)] border-[var(--color-global-border-color)]';
    }
  };

  return (
    <div className={`space-y-2 ${className}`} role="list" aria-label="Episode list">
      {episodes.map((episode, index) => {
        const epNum = episode.number || episode.episode || index + 1;
        const epTitle = episode.title || `Episode ${epNum}`;
        const epId = episode.id || episode._id || episode.malId || '';
        const status = getEpisodeStatus(episode);
        const isCurrent = episode.id === currentEpisodeId;
        const isWatched = episode.watched;

        return (
          <div
            key={epId || index}
            className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-200 border ${
              variant === 'compact' ? 'px-2 py-2' : 'px-3 py-3'
            } ${getStatusStyles(status)} ${isCurrent ? 'shadow-glow' : ''}`}
            role="listitem"
            aria-current={isCurrent ? 'true' : undefined}
          >
            {/* Episode Number */}
            <div className="flex-shrink-0 w-10 text-center">
              <span className={`text-sm font-mono font-medium ${isCurrent ? 'text-[var(--color-primary-accent)]' : ''}`}>
                {epNum.toString().padStart(2, '0')}
              </span>
            </div>

            {/* Episode Info */}
            <div className="flex-1 min-w-0">
              <p className={`font-medium truncate ${isCurrent ? 'text-[var(--color-primary-accent)]' : 'text-white'}`}>
                {epTitle}
              </p>
              {episode.duration && (
                <p className="text-xs text-[var(--color-global-text-dim)] flex items-center gap-1">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {episode.duration}
                </p>
              )}
              {episode.aired && (
                <p className="text-xs text-[var(--color-global-text-dim)]">{new Date(episode.aired).toLocaleDateString()}</p>
              )}
            </div>

            {/* Status / Action */}
            <div className="flex items-center gap-2">
              {isWatched && !isCurrent && (
                <Check className="w-5 h-5 text-green-400" aria-label="Watched" />
              )}
              {isCurrent && (
                <Play className="w-5 h-5 text-[var(--color-primary-accent)] animate-pulse" aria-label="Currently playing" />
              )}
              {!isWatched && !isCurrent && onEpisodeClick && (
                <button
                  onClick={() => onEpisodeClick(episode)}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] hover:brightness-110 transition-all active:scale-95"
                >
                  Play
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function EpisodeSelector({
  episodes = [],
  currentEpisodeId,
  onSelect,
  className = '',
  maxVisible = 10,
}) {
  const [showAll, setShowAll] = React.useState(false);
  const visibleEpisodes = showAll || episodes.length <= maxVisible ? episodes : episodes.slice(0, maxVisible);

  return (
    <div className={`${className}`}>
      <div className="space-y-1 max-h-[400px] overflow-y-auto pr-1">
        {visibleEpisodes.map((episode, index) => {
          const epNum = episode.number || episode.episode || index + 1;
          const epTitle = episode.title || `Episode ${epNum}`;
          const epId = episode.id || episode._id || episode.malId || '';
          const isCurrent = episode.id === currentEpisodeId;

          return (
            <button
              key={epId || index}
              onClick={() => onSelect?.(episode)}
              className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition-all duration-200 border ${
                isCurrent
                  ? 'bg-[var(--color-primary-accent)]/20 text-[var(--color-primary-accent)] border-[var(--color-primary-accent)]'
                  : 'text-[var(--color-global-text-muted)] hover:text-white hover:bg-[var(--color-global-card)] hover:border-[var(--color-primary-accent)]/30'
              }`}
              aria-current={isCurrent ? 'true' : undefined}
              aria-label={`Episode ${epNum}: ${epTitle}`}
            >
              <span className="w-8 text-center font-mono text-sm font-medium flex-shrink-0">
                {epNum.toString().padStart(2, '0')}
              </span>
              <span className="flex-1 truncate font-medium">{epTitle}</span>
              {isCurrent && <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)]">Now</span>}
            </button>
          );
        })}
      </div>

      {episodes.length > maxVisible && !showAll && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-3 w-full text-center text-sm text-[var(--color-primary-accent)] hover:text-[var(--color-primary-accent-dk)] font-medium py-2"
        >
          Show all {episodes.length} episodes
        </button>
      )}
    </div>
  );
}
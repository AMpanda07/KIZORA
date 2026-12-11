import React from 'react';
import { Play, Clock, Check } from 'lucide-react';

export function EpisodeList({
  episodes = [],
  currentEpisodeId,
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
        return 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] border-[var(--color-primary-accent-tr)] shadow-glow';
      case 'watched':
        return 'bg-emerald-500/10 text-emerald-300/90 border-emerald-500/20';
      default:
        return 'bg-white/[.03] text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/[.07] border-white/[.06]';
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
            className={`flex items-center gap-3 rounded-xl transition-all duration-200 border backdrop-blur-sm ${
              variant === 'compact' ? 'px-2 py-2' : 'px-3 py-3'
            } ${getStatusStyles(status)}`}
            role="listitem"
            aria-current={isCurrent ? 'true' : undefined}
          >
            {/* Episode Number */}
            <div className="flex-shrink-0 w-10 text-center">
              <span className={`text-sm font-mono font-medium tabular-nums ${isCurrent ? 'text-[var(--color-primary-accent)]' : ''}`}>
                {epNum.toString().padStart(2, '0')}
              </span>
            </div>

            {/* Episode Info */}
            <div className="flex-1 min-w-0">
              <p className={`font-medium truncate ${isCurrent ? 'text-[var(--color-primary-accent)]' : 'text-[var(--color-global-text)]'}`}>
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
                <Check className="w-5 h-5 text-emerald-400" aria-label="Watched" />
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
  maxVisible = 50,
}) {
  const [visibleCount, setVisibleCount] = React.useState(maxVisible);
  const currentRef = React.useRef(null);

  // Expand to include the page containing the current episode (and reset on anime switch)
  React.useEffect(() => {
    const idx = currentEpisodeId
      ? episodes.findIndex((e) => String(e.id || e._id) === String(currentEpisodeId))
      : -1;
    setVisibleCount(idx >= 0 ? Math.max(maxVisible, (Math.floor(idx / maxVisible) + 1) * maxVisible) : maxVisible);
  }, [currentEpisodeId, episodes, maxVisible]);

  // Scroll current episode into view when it changes
  React.useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentEpisodeId, visibleCount]);

  const visibleEpisodes = episodes.slice(0, visibleCount);
  const remaining = episodes.length - visibleEpisodes.length;

  return (
    <div className={`${className}`}>
      <div className="space-y-1 max-h-[400px] overflow-y-auto pr-1 scrollbar-none">
        {visibleEpisodes.map((episode, index) => {
          const epNum = episode.number || episode.episode || index + 1;
          const epTitle = episode.title || `Episode ${epNum}`;
          const epId = episode.id || episode._id || episode.malId || '';
          const isCurrent = episode.id === currentEpisodeId;

          return (
            <button
              key={epId || index}
              ref={isCurrent ? currentRef : undefined}
              onClick={() => onSelect?.(episode)}
              className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all duration-200 border ${
                isCurrent
                  ? 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] border-[var(--color-primary-accent-tr)] shadow-glow'
                  : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/[.06] hover:border-[var(--color-primary-accent-tr)] border-transparent'
              }`}
              aria-current={isCurrent ? 'true' : undefined}
              aria-label={`Episode ${epNum}: ${epTitle}`}
            >
              <span className="w-8 text-center font-mono text-sm font-medium tabular-nums flex-shrink-0">
                {epNum.toString().padStart(2, '0')}
              </span>
              <span className="flex-1 truncate font-medium">{epTitle}</span>
              {isCurrent && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                  Now
                </span>
              )}
            </button>
          );
        })}
      </div>

      {remaining > 0 && (
        <button
          onClick={() => setVisibleCount((c) => c + maxVisible)}
          className="mt-3 w-full text-center text-sm text-[var(--color-primary-accent)] hover:brightness-110 font-medium py-2 rounded-xl hover:bg-white/5 transition-colors"
        >
          Load more episodes ({remaining} remaining)
        </button>
      )}
    </div>
  );
}

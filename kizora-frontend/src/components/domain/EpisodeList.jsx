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
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      default:
        return 'bg-[var(--color-surface-subtle)] text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] border-[var(--color-border-subtle)]';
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
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-[var(--color-primary-accent)] text-white hover:brightness-110 transition-all active:scale-95"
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
}) {
  const [activeRangeStart, setActiveRangeStart] = React.useState(0);
  const currentRef = React.useRef(null);

  // Group episodes into chunks of 50
  const CHUNK_SIZE = 50;
  const chunks = React.useMemo(() => {
    const result = [];
    for (let i = 0; i < episodes.length; i += CHUNK_SIZE) {
      result.push({
        start: i + 1,
        end: Math.min(i + CHUNK_SIZE, episodes.length),
        episodes: episodes.slice(i, i + CHUNK_SIZE),
      });
    }
    return result;
  }, [episodes]);

  // Auto-select chunk containing current episode
  React.useEffect(() => {
    if (!episodes.length) return;
    const idx = currentEpisodeId
      ? episodes.findIndex((e) => String(e.id || e._id || e.number) === String(currentEpisodeId))
      : 0;
    const targetChunkIndex = Math.floor(Math.max(0, idx) / CHUNK_SIZE);
    setActiveRangeStart(targetChunkIndex * CHUNK_SIZE);
  }, [currentEpisodeId, episodes]);

  // Scroll current episode into view
  React.useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentEpisodeId, activeRangeStart]);

  if (!episodes.length) {
    return (
      <div className="text-center py-8 text-[var(--color-global-text-muted)]" role="status">
        <p>No episodes available</p>
      </div>
    );
  }

  const currentChunk = chunks.find(c => c.start - 1 === activeRangeStart) || chunks[0] || { episodes: [] };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Range Tabs if more than 50 episodes */}
      {chunks.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
          {chunks.map((chunk) => {
            const isActive = chunk.start - 1 === activeRangeStart;
            return (
              <button
                key={chunk.start}
                onClick={() => setActiveRangeStart(chunk.start - 1)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${
                  isActive
                    ? 'bg-[var(--color-primary-accent)] text-white border-[var(--color-primary-accent)] shadow-glow font-semibold'
                    : 'glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-strong)]'
                }`}
              >
                {chunk.start}–{chunk.end}
              </button>
            );
          })}
        </div>
      )}

      {/* Episode list for active chunk */}
      <div className="space-y-1 max-h-[400px] overflow-y-auto pr-1 scrollbar-none">
        {currentChunk.episodes.map((episode, index) => {
          const epNum = episode.number || episode.episode || (activeRangeStart + index + 1);
          const epTitle = episode.title || `Episode ${epNum}`;
          const epId = episode.id || episode._id || episode.malId || '';
          const isCurrent = String(episode.id || episode._id || episode.number) === String(currentEpisodeId);

          return (
            <button
              key={epId || index}
              ref={isCurrent ? currentRef : undefined}
              onClick={() => onSelect?.(episode)}
              className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all duration-200 border ${
                isCurrent
                  ? 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] border-[var(--color-primary-accent-tr)] shadow-glow'
                  : 'text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-primary-accent-tr)] border-transparent'
              }`}
              aria-current={isCurrent ? 'true' : undefined}
              aria-label={`Episode ${epNum}: ${epTitle}`}
            >
              <span className="w-8 text-center font-mono text-sm font-medium tabular-nums flex-shrink-0">
                {epNum.toString().padStart(2, '0')}
              </span>
              <span className="flex-1 truncate font-medium">{epTitle}</span>
              {isCurrent && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--color-primary-accent)] text-white flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                  Now
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

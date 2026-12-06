import React from 'react';
import { List } from 'react-window';
import { Link } from 'react-router-dom';

/**
 * Virtualized Episode List for large episode catalogs
 * Renders only visible episodes to optimize memory and rendering
 * Includes proper focus-visible states and keyboard navigation
 */
const EpisodeItem = ({ index, style, data }) => {
  const { episodes, animeId, currentEpNum } = data;
  const ep = episodes[index];
  const epNum = ep.episodeNumber || ep.number || index + 1;
  const isActive = String(epNum) === String(currentEpNum);
  const epTitle = ep.title || `Episode ${epNum}`;

  const baseClasses = `
    flex items-center justify-between p-2.5 rounded-lg
    transition-colors duration-[var(--transition-fast)]
    border text-xs
    focus-visible:outline-none
    focus-visible:ring-2 focus-visible:ring-[var(--primary-accent)]
    focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--global-primary-bg)]
  `;
  const activeClasses = isActive
    ? 'bg-[var(--primary-accent)] text-white font-bold border-[var(--primary-accent)]'
    : 'bg-[var(--global-tertiary-bg)]/60 hover:bg-[var(--global-tertiary-bg)] text-[var(--global-text)] border-[var(--global-border-color)]/30';

  return (
    <div style={style}>
      <Link
        to={`/watch/${animeId}/${epNum}`}
        className={`${baseClasses} ${activeClasses}`}
        aria-current={isActive ? 'true' : undefined}
        aria-label={`Episode ${epNum}: ${epTitle}${isActive ? ' (currently playing)' : ''}`}
      >
        <span className="truncate pr-2">
          Ep {epNum}: {epTitle}
        </span>
        {isActive && (
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-white/20 rounded" aria-hidden="true">
            Playing
          </span>
        )}
      </Link>
    </div>
  );
};

export const VirtualEpisodeList = ({
  episodes,
  animeId,
  currentEpNum,
  height = 500,
  itemHeight = 56,
  onScrollToCurrent = true,
}) => {
  const listRef = React.useRef(null);
  const [hasScrolled, setHasScrolled] = React.useState(false);

  // Auto-scroll to current episode on mount
  React.useEffect(() => {
    if (onScrollToCurrent && !hasScrolled && listRef.current && episodes.length > 0) {
      const currentIndex = episodes.findIndex(
        (ep) => String(ep.episodeNumber || ep.number) === String(currentEpNum)
      );
      if (currentIndex !== -1) {
        listRef.current.scrollToItem(currentIndex, 'center');
        setHasScrolled(true);
      }
    }
  }, [episodes, animeId, currentEpNum, onScrollToCurrent, hasScrolled]);

  if (!episodes || episodes.length === 0) {
    return (
      <div className="text-[var(--global-text-muted)] py-8 text-center" role="status">
        No episodes available.
      </div>
    );
  }

  const itemCount = episodes.length;
  const itemData = { episodes, animeId, currentEpNum };

  return (
    <div className="h-full overflow-y-auto" role="list" aria-label="Episode list">
      <List
        ref={listRef}
        height={height}
        itemCount={itemCount}
        itemSize={itemHeight}
        itemData={itemData}
        itemKey={(index) => episodes[index].id || episodes[index]._id || `${animeId}-ep-${index + 1}`}
        overscanCount={5}
      >
        {EpisodeItem}
      </List>
    </div>
  );
};

export { EpisodeItem };
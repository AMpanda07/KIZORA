import React from 'react';
import { List } from 'react-window';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';

/**
 * Virtualized Episode List for large episode catalogs
 * Renders only visible episodes to optimize memory and rendering
 */
const EpisodeItem = ({ index, style, data }) => {
  const { episodes, animeId, currentEpNum } = data;
  const ep = episodes[index];
  const epNum = ep.episodeNumber || ep.number || index + 1;
  const epId = ep.id || ep._id || ep.episodeId || `${animeId}-ep-${epNum}`;
  const isActive = String(epNum) === String(currentEpNum);

  const baseClasses = 'flex items-center justify-between p-2.5 rounded-lg transition-colors border text-xs';
  const activeClasses = isActive
    ? 'bg-kz-primary text-white font-bold border-kz-primary'
    : 'bg-kz-card/60 hover:bg-kz-card text-kz-text border-kz-border/30';

  return (
    <div style={style}>
      <Link
        to={`/watch/${animeId}/${epNum}`}
        className={`${baseClasses} ${activeClasses}`}
      >
        <span className="truncate pr-2">
          Ep {epNum}: {ep.title || `Episode ${epNum}`}
        </span>
        {isActive && (
          <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-white/20 rounded">
            Playing
          </span>
        )}
      </Link>
    </div>
  );
};

export const VirtualEpisodeList = ({ episodes, animeId, currentEpNum, height = 500, itemHeight = 48 }) => {
  if (!episodes || episodes.length === 0) {
    return <div className="text-kz-muted py-4">No episodes available.</div>;
  }

  const itemCount = episodes.length;
  const itemData = { episodes, animeId, currentEpNum };

  return (
    <div className="h-full overflow-y-auto">
      <List
        height={height}
        itemCount={itemCount}
        itemSize={itemHeight}
        itemData={itemData}
      >
        {EpisodeItem}
      </List>
    </div>
  );
};

export { EpisodeItem };
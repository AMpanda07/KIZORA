import React from 'react';
import { FixedSizeList } from 'react-window';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';

/**
 * Virtualized Episode List for large episode catalogs
 * Renders only visible episodes to optimize memory and rendering
 */
const EpisodeItem = ({ index, style, data }) => {
  const { episodes, animeId, currentEpNum, onEpisodeSelect } = data;
  const ep = episodes[index];
  const epNum = ep.episodeNumber || ep.number || index + 1;
  const epId = ep.id || ep._id || ep.episodeId || `${animeId}-ep-${epNum}`;
  const isActive = String(epNum) === String(currentEpNum);

  return (
    <div style={style}>
      <Link
        to={`/watch/${animeId}/${epNum}`}
        className={`flex items-center justify-between p-3 rounded hover:bg-kz-card transition-colors border ${
          isActive
            ? 'bg-kz-primary/20 border-kz-primary'
            : 'border-transparent hover:border-kz-primary'
          }`}
        onClick={() => onEpisodeSelect && onEpisodeSelect(epNum)}
      >
        <div className="flex items-center space-x-4">
          <span className={`w-6 text-center font-medium ${
            isActive ? 'text-white' : 'text-kz-muted'
          }`}>
            {epNum}
          </span>
          <div className={`font-medium transition-colors ${
            isActive ? 'text-white' : 'group-hover:text-kz-primary'
          }`}>
            {ep.title || `Episode ${epNum}`}
          </div>
        </div>
        <div className="flex items-center space-x-4">
          {ep.duration && (
            <span className="text-sm text-kz-muted">{ep.duration}</span>
          )}
          <Play size={18} className="text-kz-muted group-hover:text-kz-primary transition-colors" />
        </div>
      </Link>
    </div>
  );
};

export const VirtualEpisodeList = ({ episodes, animeId, currentEpNum, height = 500, itemHeight = 60, onEpisodeSelect }) => {
  if (!episodes || episodes.length === 0) {
    return <div className="text-kz-muted py-4">No episodes available.</div>;
  }

  const itemCount = episodes.length;
  const itemData = { episodes, animeId, currentEpNum, onEpisodeSelect };

  return (
    <div className="h-full overflow-y-auto">
      <FixedSizeList
        height={height}
        itemCount={itemCount}
        itemSize={itemHeight}
        itemData={itemData}
      >
        {EpisodeItem}
      </FixedSizeList>
    </div>
  );
};

export { EpisodeItem };
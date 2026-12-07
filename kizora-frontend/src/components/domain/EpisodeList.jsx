import React from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';

export const EpisodeList = ({ episodes, animeId, totalEpisodes }) => {
  if (!episodes || episodes.length === 0) {
    return <div className="text-[var(--global-text-muted)] py-4">No episodes available.</div>;
  }

  return (
    <div className="space-y-2">
      {episodes.map((ep, idx) => {
        const epNum = ep.episodeNumber || ep.number || idx + 1;
        const key = ep._id || ep.id || ep.providerEpisodeId || `ep-${epNum}-${idx}`;
        return (
          <Link
            key={key}
            to={`/watch/${animeId}/${epNum}`}
            className="flex items-center justify-between p-3 bg-[var(--global-surface)] rounded-lg hover:bg-[var(--global-card)] transition-colors border border-transparent hover:border-[var(--primary-accent)] group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-accent)]"
            aria-label={`Go to episode ${epNum}: ${ep.title || ''}`}
          >
            <div className="flex items-center space-x-4">
              <span className="text-[var(--global-text-muted)] w-6 text-center font-medium" aria-hidden="true">
                {epNum < 10 ? `0${epNum}` : epNum}
              </span>
              <div className="font-medium group-hover:text-[var(--primary-accent)] transition-colors">
                {ep.title || `Episode ${epNum}`}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-[var(--global-text-muted)]">
                {ep.duration || '—'}
              </span>
              <Play
                size={18}
                className="text-[var(--global-text-muted)] group-hover:text-[var(--primary-accent)] transition-colors"
                aria-hidden="true"
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
};
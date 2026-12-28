import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PosterImage from './PosterImage';
import { useAuth, useWatchlist } from '../../providers';

const MediaCard = ({ item, showBookmark = false }) => {
  const { isAuthenticated } = useAuth();
  const { getItem, upsertItem, removeItem } = useWatchlist();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (!item) return null;
  const mediaType = item.mediaType === 'movie' ? 'movie' : 'anime';
  const to = `/${mediaType}/${item.id}`;
  const label = item.format || (mediaType === 'movie' ? 'Movie' : 'Anime');
  const saved = showBookmark ? Boolean(getItem(mediaType, item.id)) : false;

  const handleBookmark = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      if (saved) {
        await removeItem(mediaType, item.id);
      } else {
        await upsertItem({
          mediaId: String(item.id),
          mediaType,
          title: item.title,
          poster: item.poster || item.coverImage || '',
          year: item.year ? String(item.year) : '',
          status: 'Planning',
          totalEpisodes: item.episodes || null,
        });
      }
    } catch {
      /* ignore transient errors */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Link to={to} className="kz-card" aria-label={item.title}>
      <div className="kz-card-media">
        <PosterImage
          src={item.poster || item.coverImage}
          fallbackSrc={item.posterFallback || item.banner}
          alt={item.title}
          title={item.title}
        />
        <span className="kz-badge kz-badge-overlay">{label}</span>
        {item.externalScore ? (
          <span className="kz-score-overlay" title="External provider score">
            ★ {item.externalScore}
          </span>
        ) : null}
        {showBookmark && (
          <button
            type="button"
            className={`kzh-bookmark-btn ${saved ? 'saved' : ''}`}
            onClick={handleBookmark}
            disabled={busy}
            aria-label={saved ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
            title={saved ? 'In Watchlist' : 'Add to Watchlist'}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
          </button>
        )}
      </div>
      <div className="kz-card-body">
        <h3 className="kz-card-title">{item.title}</h3>
        <div className="kz-card-meta">
          <span>{item.year || 'TBA'}</span>
          <span>{item.episodes ? `${item.episodes} eps` : item.status || ''}</span>
        </div>
      </div>
    </Link>
  );
};

export default MediaCard;

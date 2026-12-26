import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useWatchlist } from '../providers';
import PosterImage from '../components/common/PosterImage';

const Watchlist = () => {
  const { items, loading, upsertItem, removeItem } = useWatchlist();
  const [mediaFilter, setMediaFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = items.filter((item) => {
    const matchType = mediaFilter === 'all' || item.mediaType === mediaFilter;
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchType && matchStatus;
  });

  return (
    <div className="kz-container kz-main">
      <div className="kz-section-head">
        <div>
          <h1 className="kz-section-title" style={{ fontSize: '1.85rem' }}>My Watchlist</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--kz-text-muted)', fontSize: '0.88rem' }}>
            {items.length} saved {items.length === 1 ? 'title' : 'titles'} synced to your account
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <select className="kz-select" style={{ width: 'auto' }} value={mediaFilter} onChange={(e) => setMediaFilter(e.target.value)}>
            <option value="all">All Types</option>
            <option value="anime">Anime</option>
            <option value="movie">Movies</option>
          </select>
          <select className="kz-select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="Planning">Planning</option>
            <option value="Watching">Watching</option>
            <option value="Completed">Completed</option>
            <option value="Watched">Watched</option>
            <option value="On Hold">On Hold</option>
            <option value="Dropped">Dropped</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="kz-panel">Loading your watchlist...</div>
      ) : filtered.length === 0 ? (
        <div className="kz-panel" style={{ display: 'grid', gap: '12px', justifyItems: 'start' }}>
          <p style={{ margin: 0, color: 'var(--kz-text-muted)' }}>Your watchlist is empty for this filter.</p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <Link to="/anime" className="kz-btn kz-btn-primary">
              Browse Anime
            </Link>
            <Link to="/movies" className="kz-btn">
              Browse Movies
            </Link>
          </div>
        </div>
      ) : (
        <div className="kz-grid-wide">
          {filtered.map((item) => {
            const statuses = item.mediaType === 'movie'
              ? ['Planning', 'Watched']
              : ['Planning', 'Watching', 'Completed', 'On Hold', 'Dropped'];
            return (
              <div key={`${item.mediaType}-${item.mediaId}`} className="kz-panel" style={{ display: 'flex', gap: '14px' }}>
                <Link to={`/${item.mediaType}/${item.mediaId}`} style={{ flexShrink: 0, width: '76px', height: '110px', borderRadius: '8px', overflow: 'hidden', display: 'block' }}>
                  <PosterImage src={item.poster} alt={item.title} title={item.title} />
                </Link>
                <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <Link to={`/${item.mediaType}/${item.mediaId}`} style={{ fontWeight: 700 }}>
                      {item.title}
                    </Link>
                    <span className="kz-badge">{item.mediaType}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      className="kz-select"
                      style={{ width: 'auto' }}
                      value={item.status}
                      onChange={(e) =>
                        upsertItem({
                          mediaId: item.mediaId,
                          mediaType: item.mediaType,
                          title: item.title,
                          poster: item.poster,
                          year: item.year,
                          status: e.target.value,
                        })
                      }
                    >
                      {statuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="kz-btn kz-btn-danger"
                      onClick={() => removeItem(item.mediaType, item.mediaId)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Watchlist;

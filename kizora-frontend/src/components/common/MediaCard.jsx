import React from 'react';
import { Link } from 'react-router-dom';
import PosterImage from './PosterImage';

const MediaCard = ({ item }) => {
  if (!item) return null;
  const mediaType = item.mediaType === 'movie' ? 'movie' : 'anime';
  const to = `/${mediaType}/${item.id}`;
  const label = item.format || (mediaType === 'movie' ? 'Movie' : 'Anime');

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

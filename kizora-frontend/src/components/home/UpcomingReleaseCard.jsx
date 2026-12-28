import React from 'react';
import { Link } from 'react-router-dom';
import PosterImage from '../common/PosterImage';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseReleaseInfo(releaseDate) {
  if (!releaseDate) return null;
  const parsed = new Date(releaseDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const diffMs = parsed.getTime() - Date.now();
  const daysLeft = diffMs > 0 ? Math.ceil(diffMs / (1000 * 60 * 60 * 24)) : null;
  return {
    month: MONTHS[parsed.getUTCMonth()],
    day: String(parsed.getUTCDate()).padStart(2, '0'),
    weekday: DAYS[parsed.getUTCDay()],
    daysLeft,
  };
}

const UpcomingReleaseCard = ({ item }) => {
  if (!item) return null;
  const mediaType = item.mediaType === 'movie' ? 'movie' : 'anime';
  const info = parseReleaseInfo(item.releaseDate);
  const category = item.format || (mediaType === 'movie' ? 'Movie' : 'Anime');

  return (
    <Link to={`/${mediaType}/${item.id}`} className="kzh-upcoming-card">
      <div
        style={{
          width: '54px',
          padding: '6px 4px',
          borderRadius: '10px',
          background: 'var(--kz-bg-elevated)',
          border: '1px solid var(--kz-border)',
          textAlign: 'center',
          flexShrink: 0,
        }}
      >
        {info ? (
          <>
            <span style={{ display: 'block', fontSize: '0.65rem', fontWeight: 700, color: 'var(--kz-accent-strong)' }}>
              {info.month}
            </span>
            <strong style={{ display: 'block', fontSize: '1.1rem', lineHeight: 1.1 }}>{info.day}</strong>
            <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--kz-text-muted)' }}>
              {info.weekday}
            </span>
          </>
        ) : (
          <>
            <span style={{ display: 'block', fontSize: '0.65rem', fontWeight: 700, color: 'var(--kz-accent-strong)' }}>
              SOON
            </span>
            <strong style={{ display: 'block', fontSize: '0.88rem', lineHeight: 1.3 }}>
              {item.year || 'TBA'}
            </strong>
          </>
        )}
      </div>

      <div className="kzh-upcoming-poster">
        <PosterImage
          src={item.poster || item.coverImage}
          fallbackSrc={item.posterFallback || item.banner}
          alt={item.title}
          title={item.title}
        />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <strong
          style={{
            display: 'block',
            fontSize: '0.9rem',
            marginBottom: '4px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {item.title}
        </strong>
        <span className="kz-badge" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
          {category}
        </span>
      </div>

      {info && info.daysLeft !== null && (
        <span
          className="kz-badge"
          style={{
            background: 'var(--kz-accent-soft)',
            borderColor: 'var(--kz-border-strong)',
            color: 'var(--kz-accent-strong)',
            flexShrink: 0,
          }}
        >
          {info.daysLeft}d left
        </span>
      )}
    </Link>
  );
};

export default UpcomingReleaseCard;

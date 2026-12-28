import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../utils/api';

const fallbackTrending = [
  { id: 1, title: 'Avengers: Doomsday', type: 'movie', year: '2026', platform: 'Netflix' },
  { id: 2, title: 'Dune: Part Three', type: 'movie', year: '2026', platform: 'JioHotstar' },
  { id: 3, title: 'King', type: 'movie', year: '2026', platform: 'Prime' },
  { id: 4, title: 'The Further Mis-Adventures Of Cliff Booth', type: 'movie', year: '2026', platform: 'Netflix' },
  { id: 5, title: '3 Body Problem Season 2', type: 'show', year: '2026', platform: 'Netflix' },
];

const TrendingCarousel = () => {
  const [trendingItems, setTrendingItems] = useState(fallbackTrending);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/provider/trending', { signal: controller.signal })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setTrendingItems(
            data.slice(0, 8).map((item) => ({
              id: item._id || item.malId || item.id,
              title: item.title || 'Untitled',
              type: item.format || 'TV',
              year: item.releaseYear || '',
              platform: item.status || 'Trending',
              poster: item.coverImage || '',
            }))
          );
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <div style={{ marginBottom: '24px' }}>
      <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
        Talk Of The Town
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' }}>
        {trendingItems.map((item) => (
          <Link
            key={item.id}
            to={`/anime-details/${item.id}`}
            style={{
              textDecoration: 'none',
              background: 'linear-gradient(135deg, #1e1e2e 0%, #0a0a0f 100%)',
              borderRadius: '12px',
              overflow: 'hidden',
              transition: 'transform 0.2s',
              width: '100%',
              display: 'block',
            }}
          >
            <img
              src={item.poster || `/placeholder-${item.id}.jpg`}
              alt={item.title}
              style={{ width: '100%', height: '250px', objectFit: 'cover' }}
            />
            <div style={{ padding: '12px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: '500', margin: '0 0 4px 0', color: '#e4e4e7' }}>
                {item.title}
              </h4>
              <p style={{ fontSize: '12px', margin: '0 0 8px 0', color: '#7b7b8a' }}>
                {item.year} • {item.type}
              </p>
              <span style={{
                display: 'inline-block',
                padding: '4px 8px',
                background: 'rgba(225, 29, 72, 0.14)',
                border: '1px solid rgba(244, 63, 94, 0.28)',
                borderRadius: '10px',
                fontSize: '11px',
                color: '#fb7185',
              }}>
                {item.platform}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default TrendingCarousel;
import React from 'react';
import { Link } from 'react-router-dom';

const TrendingCarousel = () => {
  const trendingItems = [
    { id: 1, title: 'Avengers: Doomsday', type: 'movie', year: '2026', platform: 'Netflix' },
    { id: 2, title: 'Dune: Part Three', type: 'movie', year: '2026', platform: 'JioHotstar' },
    { id: 3, title: 'King', type: 'movie', year: '2026', platform: 'Prime' },
    { id: 4, title: 'The Further Mis-Adventures Of Cliff Booth', type: 'movie', year: '2026', platform: 'Netflix' },
    { id: 5, title: '3 Body Problem Season 2', type: 'show', year: '2026', platform: 'Netflix' },
  ];

  return (
    <div style={{ marginBottom: '24px' }}>
      <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
        Talk Of The Town
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' }}>
        {trendingItems.map((item) => (
          <div
            key={item.id}
            style={{
              background: 'linear-gradient(135deg, #1e1e2e 0%, #0a0a0f 100%)',
              borderRadius: '12px',
              overflow: 'hidden',
              transition: 'transform 0.2s',
              width: '100%',
            }}
          >
            <img
              src={`/placeholder-${item.id}.jpg`}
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
                background: 'rgba(181, 168, 255, 0.1)',
                borderRadius: '10px',
                fontSize: '11px',
                color: '#b5a8ff',
              }}>
                {item.platform}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrendingCarousel;
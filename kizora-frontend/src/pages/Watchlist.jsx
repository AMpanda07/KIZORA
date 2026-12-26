import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../providers';

const Watchlist = () => {
  const { textColor, background } = useSettings();
  const navigate = useNavigate();

  const watchlist = [
    { id: 1, title: 'Avengers: Doomsday', type: 'movie', platforms: ['Netflix'], progress: 8, total: 12 },
    { id: 2, title: 'Dune: Part Three', type: 'movie', platforms: ['JioHotstar'], progress: 5, total: 8 },
    { id: 3, title: 'King', type: 'movie', platforms: ['Prime'], progress: 10, total: 10 },
    { id: 4, title: '3 Body Problem Season 2', type: 'show', platforms: ['Netflix'], progress: 4, total: 8 },
    { id: 5, title: 'Nikitha', type: 'movie', platforms: ['JioHotstar'], progress: 2, total: 6 },
  ];

  return (
    <div style={{ minHeight: '100vh', background: background, color: textColor }}>
      <nav style={{ padding: '20px', background: 'rgba(10, 10, 15, 0.8)', backdropFilter: 'blur(10px)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '18px' }}>Watchlist</h2>
          <p style={{ color: '#7b7b8a', margin: '0 0 24px 0' }}>Continue watching where you left off</p>
        </div>
      </nav>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '20px' }}>
          {watchlist.map((item) => (
            <div
              key={item.id}
              style={{
                background: 'linear-gradient(135deg, #1e1e2e 0%, #0a0a0f 100%)',
                borderRadius: '8px',
                padding: '20px',
                border: '1px solid #2a2a3e',
                transition: 'transform 0.2s',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ height: '250px', background: 'rgba(0,0,0,0.3)', borderRadius: '4px', overflow: 'hidden' }}>
                <img
                  src={`/placeholder-${item.id}.jpg`}
                  alt={item.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ marginTop: '12px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: '500', margin: '0 0 4px 0', color: '#e4e4e7' }}>
                  {item.title}
                </h4>
                <p style={{ fontSize: '12px', margin: '0 0 8px 0', color: '#7b7b8a' }}>
                  {item.platforms.join(', ')}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#7b7b8a' }}>{item.progress}/{item.total} eps</span>
                  <button
                    onClick={() => navigate(`/watch/${item.id}?episode=${item.progress}`)}
                    style={{
                      padding: '4px 8px',
                      background: '#b5a8ff',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '11px',
                      color: '#0a0a0f',
                      cursor: 'pointer',
                    }}
                  >
                    Resume
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Watchlist;
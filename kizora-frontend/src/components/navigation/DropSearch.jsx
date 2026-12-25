import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const platforms = [
  'Netflix',
  'JioHotstar',
  'Prime Video',
  'Crunchyroll',
  'Apple TV',
  'Sony LIV',
];

const genres = [
  'Action',
  'Drama',
  'Comedy',
  'Sci-Fi',
  'Horror',
  'Romance',
  'Animation',
];

const DropSearch = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [selectedGenre, setSelectedGenre] = useState('all');

  const handlePlatformChange = (e) => {
    setSelectedPlatform(e.target.value);
    setSearchTerm('');
  };

  const handleGenreChange = (e) => {
    setSelectedGenre(e.target.value);
    setSearchTerm('');
  };

  const filteredResults = [
    { id: 1, title: 'Avengers: Doomsday', year: '2026', platforms: ['Netflix'] },
    { id: 2, title: 'Dune: Part Three', year: '2026', platforms: ['JioHotstar'] },
    { id: 3, title: 'King', year: '2026', platforms: ['Prime'] },
    { id: 4, title: 'The Further Mis-Adventures', year: '2026', platforms: ['Netflix'] },
    { id: 5, title: '3 Body Problem 2', year: '2026', platforms: ['Netflix'] },
  ];

  return (
    <div style={{ marginBottom: '24px' }}>
      <div style={{ 
        background: 'rgba(42, 42, 62, 0.5)', 
        borderRadius: '12px', 
        padding: '16px', 
        backdropFilter: 'blur(10px)' 
      }}>
        <h3 style={{ margin: '0 0 12px 0', color: '#e4e4e7', fontSize: '14px' }}>Search Movies & Shows</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#7b7b8a' }}>Platform</label>
            <select
              value={selectedPlatform === 'all' ? '' : selectedPlatform}
              onChange={handlePlatformChange}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #2a2a3e',
                background: '#0a0a0f',
                color: '#e4e4e7',
                borderRadius: '6px',
                fontSize: '13px',
                appearance: 'none',
                backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' fill=\'currentColor\' viewBox=\'0 0 16 16%3E%3Cpath d=\'M2 5a1 1 0 0 1 1 1h6a1 1 0 0 1 0 2h-6a1 1 0 0 1-1-1zm0-3a1 1 0 0 1 1 1v6a1 1 0 0 1 0 2h-6a1 1 0 0 1-1-1zm0-3a1 1 0 0 1 1 1v6a1 1 0 0 1 0 2h-6a1 1 0 0 1-1-1%3E%3C/svg%3E")',
                backgroundRepeat: 'no-repeat',
                backgroundRight: '10px',
                cursor: 'pointer',
              }}
            >
              <option value="all">All Platforms</option>
              {platforms.map((plat) => (
                <option key={plat} value={plat.toLowerCase().replace(' ', '-')}>
                  {plat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', color: '#7b7b8a' }}>Genre</label>
            <select
              value={selectedGenre === 'all' ? '' : selectedGenre}
              onChange={handleGenreChange}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #2a2a3e',
                background: '#0a0a0f',
                color: '#e4e4e7',
                borderRadius: '6px',
                fontSize: '13px',
                appearance: 'none',
                backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' fill=\'currentColor\' viewBox=\'0 0 16 16%3E%3Cpath d=\'M2 5a1 1 0 0 1 1 1h6a1 1 0 0 1 0 2h-6a1 1 0 0 1-1-1zm0-3a1 1 0 0 1 1 1v6a1 1 0 0 1 0 2h-6a1 1 0 0 1-1-1zm0-3a1 1 0 0 1 1 1v6a1 1 0 0 1 0 2h-6a1 1 0 0 1-1-1%3E%3C/svg%3E")',
                backgroundRepeat: 'no-repeat',
                backgroundRight: '10px',
                cursor: 'pointer',
              }}
            >
              <option value="all">All Genres</option>
              {genres.map((genre) => (
                <option key={genre} value={genre.toLowerCase()}>
                  {genre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ marginTop: '12px' }}>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search title..."
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #2a2a3e',
              background: '#0a0a0f',
              color: '#e4e4e7',
              borderRadius: '6px',
              fontSize: '13px',
              marginTop: '8px',
            }}
          />
        </div>
      </div>

      <div style={{ marginTop: '16px' }}>
        <h4 style={{ margin: '0 0 8px 0', color: '#e4e4e7', fontSize: '13px' }}>Results ({filteredResults.length})</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
          {filteredResults.map((item) => (
            <div
              key={item.id}
              style={{
                background: 'linear-gradient(135deg, #1e1e2e 0%, #0a0a0f 100%)',
                borderRadius: '8px',
                overflow: 'hidden',
                transition: 'transform 0.2s',
              }}
            >
              <img
                src={`/placeholder-${item.id}.jpg`}
                alt={item.title}
                style={{ width: '100%', height: '180px', objectFit: 'cover' }}
              />
              <div style={{ padding: '8px' }}>
                <h5 style={{ fontSize: '12px', fontWeight: '500', margin: '0 0 4px 0', color: '#e4e4e7' }}>
                  {item.title}
                </h5>
                <p style={{ fontSize: '11px', margin: '0', color: '#7b7b8a' }}>
                  {item.year}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DropSearch;
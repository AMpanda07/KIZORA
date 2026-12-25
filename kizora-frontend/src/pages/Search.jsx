import React, { useState } from 'react';
import { useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { useTheme, useSettings } from '../providers';

const Search = () => {
  const { searchParams, location } = useSearchParams();
  const navigate = useNavigate();
  const { textColor, background } = useSettings();
  
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedPlatform, setSelectedPlatform] = useState(searchParams.get('platform') || '');
  const [selectedGenre, setSelectedGenre] = useState(searchParams.get('genre') || '');

  const platforms = [
    { value: '', label: 'All Platforms' },
    { value: 'netflix', label: 'Netflix' },
    { value: 'jiohotstar', label: 'JioHotstar' },
    { value: 'prime', label: 'Prime Video' },
    { value: 'crunchyroll', label: 'Crunchyroll' },
    { value: 'apple', label: 'Apple TV' },
  ];

  const genres = [
    { value: '', label: 'All Genres' },
    { value: 'action', label: 'Action' },
    { value: 'drama', label: 'Drama' },
    { value: 'comedy', label: 'Comedy' },
    { value: 'sci-fi', label: 'Sci-Fi' },
    { value: 'horror', label: 'Horror' },
  ];

  const handlePlatformChange = (e) => {
    setSelectedPlatform(e.target.value);
    const newUrl = updateSearchParams({ platform: e.target.value });
    navigate(newUrl, { replace: true });
  };

  const handleGenreChange = (e) => {
    setSelectedGenre(e.target.value);
    const newUrl = updateSearchParams({ genre: e.target.value });
    navigate(newUrl, { replace: true });
  };

  const updateSearchParams = (params) => {
    const current = new URLSearchParams(location.search);
    Object.entries(params).forEach(([key, value]) => {
      if (value) current.set(key, value);
      else current.delete(key);
    });
    current.set('q', query);
    return current.toString();
  };

  const filteredResults = [
    { id: 1, title: 'Avengers: Doomsday', year: '2026', platforms: ['Netflix'], genre: 'Action' },
    { id: 2, title: 'Dune: Part Three', year: '2026', platforms: ['JioHotstar'], genre: 'Sci-Fi' },
    { id: 3, title: 'King', year: '2026', platforms: ['Prime'], genre: 'Drama' },
    { id: 4, title: 'The Further Mis-Adventures', year: '2026', platforms: ['Netflix'], genre: 'Adventure' },
    { id: 5, title: '3 Body Problem 2', year: '2026', platforms: ['Netflix'], genre: 'Sci-Fi' },
    { id: 6, title: 'Nikitha', year: '2026', platforms: ['JioHotstar'], genre: 'Drama' },
  ];

  const results = filteredResults.filter((item) => {
    const matchesQuery = query === '' || item.title.toLowerCase().includes(query.toLowerCase());
    const matchesPlatform = !selectedPlatform || item.platforms.includes(selectedPlatform);
    const matchesGenre = !selectedGenre || item.genre === selectedGenre;
    return matchesQuery && matchesPlatform && matchesGenre;
  });

  return (
    <div style={{ minHeight: '100vh', background: background, color: textColor }}>
      <nav style={{ padding: '20px', background: 'rgba(10, 10, 15, 0.8)', backdropFilter: 'blur(10px)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '18px' }}>
            Search Results{' &hellip;'}
          </h2>
          
          <form style={{ background: 'rgba(42, 42, 62, 0.5)', padding: '16px', borderRadius: '8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search movies, shows, anime..."
                style={{
                  padding: '8px',
                  border: '1px solid #2a2a3e',
                  background: '#0a0a0f',
                  color: '#e4e4e7',
                  borderRadius: '6px',
                  fontSize: '14px',
                }}
              />
              <div>
                <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: '#7b7b8a' }}>Platform</label>
                <select
                  value={selectedPlatform}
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
                  }}
                >
                  <option value="">All Platforms</option>
                  {platforms.map((plat) => (
                    <option key={plat.value} value={plat.value}>
                      {plat.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px', color: '#7b7b8a' }}>Genre</label>
                <select
                  value={selectedGenre}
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
                  }}
                >
                  <option value="">All Genres</option>
                  {genres.map((genre) => (
                    <option key={genre.value} value={genre.value}>
                      {genre.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '10px',
                background: '#b5a8ff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#0a0a0f',
                cursor: 'pointer',
              }}
            >
              Search
            </button>
          </form>
        </div>
      </nav>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <div style={{ marginBottom: '32px' }}>
          <h3 style={{ margin: '0 0 8px 0', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
            Found {results.length} results for"{ " " }
            <span style={{ color: '#b5a8ff', fontWeight: '500' }}>{query || ' '}</span>
          </h3>
          {results.length === 0 && (
            <p style={{ color: '#7b7b8a' }}>
              No results found. Try different keywords or filters.
            </p>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' }}>
          {results.map((item) => (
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
                style={{ width: '100%', height: '220px', objectFit: 'cover' }}
              />
              <div style={{ padding: '12px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '500', margin: '0 0 4px 0', color: '#e4e4e7' }}>
                  {item.title}
                </h4>
                <p style={{ fontSize: '11px', margin: '0 0 8px 0', color: '#7b7b8a' }}>
                  {item.year}
                </p>
                <span style={{
                  display: 'inline-block',
                  padding: '3px 6px',
                  background: 'rgba(181, 168, 255, 0.1)',
                  borderRadius: '10px',
                  fontSize: '10px',
                  color: '#b5a8ff',
                }}>
                  {item.platforms.join(', ')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Search;
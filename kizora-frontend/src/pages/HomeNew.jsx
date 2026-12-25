import React from 'react';
import { Link } from 'react-router-dom';
import PlatformFilter from '../components/layout/PlatformFilter';
import TrendingCarousel from '../components/layout/TrendingCarousel';
import Advertisement from '../components/common/Advertisement';
import DropSearch from '../components/navigation/DropSearch';
import { useSearchParams, useLocation } from 'react-router-dom';

const HomeNew = () => {
  const searchParams = useSearchParams();
  const location = useLocation();
  const platform = searchParams.get('platform') || 'all';

  // Simulated data inspired by moctale.in content
  const newReleases = [
    { id: 1, title: 'Avengers: Doomsday', type: 'movie', year: '2026', platforms: ['Netflix'], genre: 'Action' },
    { id: 2, title: 'Dune: Part Three', type: 'movie', year: '2026', platforms: ['JioHotstar'], genre: 'Sci-Fi' },
    { id: 3, title: 'King', type: 'movie', year: '2026', platforms: ['Prime'], genre: 'Drama' },
    { id: 4, title: 'The Further Mis-Adventures', type: 'movie', year: '2026', platforms: ['Netflix'], genre: 'Adventure' },
    { id: 5, title: '3 Body Problem Season 2', type: 'show', year: '2026', platforms: ['Netflix'], genre: 'Sci-Fi' },
    { id: 6, title: 'Nikitha', type: 'movie', year: '2026', platforms: ['JioHotstar'], genre: 'Drama' },
    { id: 7, title: 'Eetha', type: 'movie', year: '2026', platforms: ['Prime'], genre: 'Drama' },
    { id: 8, title: 'Athimanoharam', type: 'movie', year: '2026', platforms: ['Netflix'], genre: 'Thriller' },
  ];

  const editorPicks = [
    { id: 1, title: 'Bicycle Thieves', type: 'movie', year: '1948', platforms: ['Classic'] },
    { id: 2, title: 'Once Upon a Time... in Hollywood', type: 'movie', year: '2019', platforms: ['Prime'] },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0a0f 0%, #11111a 100%)' }}>
      <nav style={{ padding: '20px', background: 'rgba(10, 10, 15, 0.8)', backdropFilter: 'blur(10px)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" style={{ textDecoration: 'none', color: '#b5a8ff', fontSize: '24px', fontWeight: '700', letterSpacing: '1x' }}>
            KIZORA
          </Link>
          <PlatformFilter />
        </div>
      </nav>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <DropSearch />
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '20px' }}>
          {/* New Releases Section */}
          <div style={{ marginBottom: '32px' }}>
            <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
              New Releases
            </h3>
            {newReleases.map((item) => (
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
                  style={{ width: '100%', height: '280px', objectFit: 'cover' }}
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
                    {item.platforms.join(', ')}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Editor's Pick Section */}
          <div>
            <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
              Editor's Pick Of The Week
            </h3>
            {editorPicks.map((item) => (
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
                  style={{ width: '100%', height: '200px', objectFit: 'cover' }}
                />
                <div style={{ padding: '12px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '500', margin: '0 0 4px 0', color: '#e4e4e7' }}>
                    {item.title}
                  </h4>
                  <p style={{ fontSize: '12px', margin: '0 0 8px 0', color: '#7b7b8a' }}>
                    {item.year} • {item.type}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Advertisement Section */}
        <Advertisement />

        {/* Trending Section (from moctale.in "Talk Of The Town") */}
        <TrendingCarousel />
              </div>

      <footer style={{ padding: '20px', textAlign: 'center', color: '#7b7b8a', fontSize: '12px' }}>
        <p>
          Made with  in India{' '}
          <a href="#" style={{ color: '#b5a8ff', textDecoration: 'none' }}>Men of Culture Media Pvt. Ltd.</a>{' '}
          © 2026{' '}
          <a href="#" style={{ color: '#7b7b8a', textDecoration: 'none' }}>About Us</a>{' '}
          <a href="#" style={{ color: '#7b7b8a', textDecoration: 'none' }}>Privacy Policy</a>{' '}
          <a href="#" style={{ color: '#7b7b8a', textDecoration: 'none' }}>Terms of Service</a>
        </p>
      </footer>
    </div>
  );
};

export default HomeNew;
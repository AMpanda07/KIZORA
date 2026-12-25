import React from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';

const PlatformFilter = () => {
  const searchParams = useSearchParams();
  const location = useLocation();
  const currentPlatform = searchParams.get('platform') || 'all';

  const platforms = [
    { value: 'all', label: 'All' },
    { value: 'netflix', label: 'Netflix' },
    { value: 'jiohotstar', label: 'JioHotstar' },
    { value: 'prime', label: 'Prime' },
    { value: 'crunchyroll', label: 'Crunchyroll' },
    { value: 'apple', label: 'Apple TV' },
  ];

  const handleChange = (e) => {
    const platform = e.target.value;
    const newSearchParams = new URLSearchParams(searchParams.toString());
    if (platform === 'all') {
      newSearchParams.delete('platform');
    } else {
      newSearchParams.set('platform', platform);
    }
    const newUrl = `${location.pathname}?${newSearchParams.toString()}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
    // In a real app, would use router.push or similar
    window.dispatchEvent(new PopStateEvent('pop', { state: { path: newUrl } }));
  };

  return (
    <div style={{ marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid #3e3e52' }}>
      <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
        Filter by Platform
      </h3>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {platforms.map((plat) => (
          <button
            key={plat.value}
            style={{
              padding: '8px 16px',
              border: `1px solid ${currentPlatform === plat.value ? '#b5a8ff' : '#2a2a3e'}`,
              background: currentPlatform === plat.value ? '#b5a8ff' : 'transparent',
              color: currentPlatform === plat.value ? '#0a0a0f' : '#e4e4e7',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s',
              whiteSpace: 'nowrap',
            }}
            onClick={handleChange}
            aria-pressed={currentPlatform === plat.value}
            title={plat.label}
          >
            {plat.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default PlatformFilter;
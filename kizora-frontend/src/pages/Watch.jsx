import React, { useEffect, useState, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useTheme, useSettings } from '../providers';
import { apiFetch } from '../utils/api';

const Watch = () => {
  const { animeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { toggleTheme } = useTheme();
  const { textColor, background } = useSettings();
  const videoRef = useRef(null);

  const [currentEpisode, setCurrentEpisode] = useState(1);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isLightsOut, setIsLightsOut] = useState(false);
  const [streamData, setStreamData] = useState(null);
  const [animeInfo, setAnimeInfo] = useState(null);

  const animeData = {
    id: parseInt(animeId, 10) || 1,
    title: animeInfo?.title || 'Sample Anime',
    episodes: parseInt(animeInfo?.totalEpisodes || animeInfo?.episodes, 10) || 12,
    status: animeInfo?.status || 'Currently Airing',
    rating: animeInfo?.score || '8.4',
    popularity: '#1 Trending',
    genres: animeInfo?.genres || ['Action', 'Adventure', 'Fantasy'],
    description:
      animeInfo?.synopsis ||
      'A young protagonist discovers a mysterious power that could change the fate of the world. As dark forces gather, they must embark on a perilous journey to master their new abilities and uncover the truth about their origin.',
    poster: animeInfo?.coverImage || '/placeholder-1.jpg',
    background: animeInfo?.bannerImage || '/placeholder-bg.jpg',
  };

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`/api/provider/info/${encodeURIComponent(animeId)}`, { signal: controller.signal })
      .then((data) => {
        if (data && !data.error) setAnimeInfo(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [animeId]);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`/api/provider/stream/${encodeURIComponent(animeId)}/${currentEpisode}`, { signal: controller.signal })
      .then((data) => {
        if (data?.success && data.url) setStreamData(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [animeId, currentEpisode]);

  const episodes = Array.from({ length: animeData.episodes }, (_, i) => ({
    id: i + 1,
    title: `Episode ${i + 1}: The Journey`,
    thumbnail: `/placeholder-${i + 1}.jpg`,
    duration: '24 min',
  }));

  useEffect(() => {
    // Set current episode from URL or default to 1
    const urlParams = new URLSearchParams(location.search);
    const savedEpisode = urlParams.get('episode') || '1';
    setCurrentEpisode(parseInt(savedEpisode) || 1);
  }, [location.search]);

  const handleEpisodeChange = (episodeId, direction) => {
    let newEpisode = direction === 0 ? episodeId : currentEpisode + direction;
    if (newEpisode < 1) newEpisode = animeData.episodes;
    if (newEpisode > animeData.episodes) newEpisode = 1;
    setCurrentEpisode(newEpisode);

    const newUrl = `${location.pathname}?episode=${newEpisode}`;
    navigate(newUrl, { replace: true });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 't') {
        setIsTheaterMode((prev) => !prev);
      } else if (e.key.toLowerCase() === 'l') {
        setIsLightsOut((prev) => !prev);
      } else if (e.key === 'ArrowLeft') {
        handleEpisodeChange(currentEpisode, -1);
      } else if (e.key === 'ArrowRight') {
        handleEpisodeChange(currentEpisode, 1);
      } else if (e.code === 'Space' && videoRef.current) {
        e.preventDefault();
        if (videoRef.current.paused) videoRef.current.play();
        else videoRef.current.pause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div style={{
      minHeight: '100vh',
      background: isLightsOut ? '#000000' : background,
      color: textColor,
      transition: 'background 0.3s, color 0.3s'
    }}>
      <header style={{
        padding: '16px 24px',
        background: 'rgba(10, 10, 15, 0.9)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid #2a2a3e',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <h1 style={{ fontSize: '20px', fontWeight: '600', letterSpacing: '1px' }}>
          {animeData.title} • Episode {currentEpisode}/{animeData.episodes}
        </h1>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => handleEpisodeChange(currentEpisode, -1)}
            style={{
              padding: '8px 16px',
              border: '1px solid #2a2a3e',
              background: 'transparent',
              color: '#e4e4e7',
              borderRadius: '6px',
              fontSize: '13px',
              cursor: 'pointer',
            }}
            aria-label="Previous Episode"
          >
            ← Prev
          </button>
          <button
            onClick={() => handleEpisodeChange(currentEpisode, 1)}
            style={{
              padding: '8px 16px',
              border: '1px solid #2a2a3e',
              background: 'transparent',
              color: '#e4e4e7',
              borderRadius: '6px',
              fontSize: '13px',
              cursor: 'pointer',
            }}
            aria-label="Next Episode"
          >
            Next →
          </button>
        </div>
      </header>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        {/* Anime Info & Player Area */}
        <div style={{ display: 'grid', gridTemplateColumns: isTheaterMode ? '1fr' : '1fr 1fr', gap: '32px', marginBottom: '32px' }}>
          
          {/* Info Sidebar */}
          <div>
            <img
              src={animeData.poster}
              alt={animeData.title}
              style={{ width: '100%', height: '400px', objectFit: 'cover', borderRadius: '8px' }}
            />
            <div style={{ marginTop: '16px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '600', margin: '0 0 8px 0' }}>
                {animeData.title}
              </h2>
              <p style={{ fontSize: '14px', margin: '8px 0', color: '#7b7b8a' }}>
                {animeData.status} • {animeData.rating}+
              </p>
              <p style={{ fontSize: '13px', lineHeight: '1.6', color: '#e4e4e7' }}>
                {animeData.description}
              </p>
              <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(181, 168, 255, 0.1)', borderRadius: '6px' }}>
                <p style={{ fontSize: '12px', margin: '0 0 4px 0', color: '#b5a8ff' }}>
                  <strong>Genres:</strong> {animeData.genres.join(', ')}
                </p>
                <p style={{ fontSize: '12px', margin: '0', color: '#7b7b8a' }}>
                  <strong>Status:</strong> {animeData.status}
                </p>
              </div>
            </div>
          </div>

          {/* Player Area */}
          <div>
            {/* Theater/Lights Out Buttons */}
            <div style={{ marginBottom: '24px' }}>
              <button
                onClick={() => setIsTheaterMode(prev => !prev)}
                style={{
                  padding: '8px 16px',
                  border: '1px solid ' + (isTheaterMode ? '#b5a8ff' : '#2a2a3e'),
                  background: isTheaterMode ? 'rgba(181, 168, 255, 0.1)' : 'transparent',
                  color: isTheaterMode ? '#b5a8ff' : '#e4e4e7',
                  borderRadius: '4px',
                  fontSize: '12px',
                  cursor: 'pointer',
                  marginRight: '8px',
                }}
                aria-label="Theater Mode"
              >
                🎬 Theater
              </button>
              <button
                onClick={() => setIsLightsOut(prev => !prev)}
                style={{
                  padding: '8px 16px',
                  border: '1px solid ' + (isLightsOut ? '#b5a8ff' : '#2a2a3e'),
                  background: isLightsOut ? 'rgba(181, 168, 255, 0.1)' : 'transparent',
                  color: isLightsOut ? '#b5a8ff' : '#e4e4e7',
                  borderRadius: '4px',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
                aria-label="Lights Out"
              >
                🌙 Lights
              </button>
            </div>

            {/* Video Player */}
            <div style={{
              background: 'linear-gradient(135deg, #1e1e2e 0%, #0a0a0f 100%)',
              borderRadius: '12px',
              overflow: 'hidden',
              aspectRatio: '16/9',
              marginBottom: '24px',
            }}>
              {streamData?.url && streamData.isIframe !== false ? (
                <iframe
                  key={streamData.url}
                  src={streamData.url}
                  title={`${animeData.title} Episode ${currentEpisode}`}
                  allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                  allowFullScreen
                  style={{ width: '100%', height: '100%', border: 'none' }}
                />
              ) : (
                <video
                  key={streamData?.url || '/sample-video.mp4'}
                  ref={videoRef}
                  src={streamData?.url || '/sample-video.mp4'}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    background: '#000',
                  }}
                  controls
                >
                  Your browser does not support the video tag.
                </video>
              )}
            </div>

            {/* Progress Bar */}
            <div style={{ background: 'rgba(42, 42, 62, 0.5)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${(currentEpisode / animeData.episodes) * 100}%`,
                  height: '100%',
                  background: '#b5a8ff',
                  transition: 'width 0.3s',
                }}
              />
            </div>

            {/* Episode Selector */}
            <select
              value={currentEpisode}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #2a2a3e',
                background: '#0a0a0f',
                color: '#e4e4e7',
                borderRadius: '6px',
                fontSize: '13px',
                marginTop: '16px',
              }}
              onChange={(e) => {
                const episode = parseInt(e.target.value);
                setCurrentEpisode(episode);
                const newUrl = `${location.pathname}?episode=${episode}`;
                navigate(newUrl, { replace: true });
              }}
            >
              <option value={1}>Episode 1</option>
              {Array.from({ length: animeData.episodes - 1 }, (_, i) => ({
                value: i + 2,
                children: `Episode ${i + 2}`,
              })).map((item) => (
                <option key={item.value} value={item.value}>
                  {item.children}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Episode List */}
        <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid #2a2a3e' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: '500', color: '#e4e4e7' }}>
            Episode List
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px' }}>
            {episodes.map((episode) => (
              <button
                key={episode.id}
                style={{
                  padding: '6px 12px',
                  border: `1px solid ${currentEpisode === episode.id ? '#b5a8ff' : 'transparent'}`,
                  background: currentEpisode === episode.id ? 'rgba(181, 168, 255, 0.1)' : 'transparent',
                  color: currentEpisode === episode.id ? '#b5a8ff' : '#7b7b8a',
                  borderRadius: '4px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onClick={() => handleEpisodeChange(episode.id, 0)}
              >
                {episode.title}
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Keyboard Shortcuts Banner */}
      <footer style={{
        padding: '16px 24px',
        background: 'rgba(10, 10, 15, 0.8)',
        backdropFilter: 'blur(10px)',
        marginTop: 'auto',
        fontSize: '12px',
        color: '#7b7b8a',
      }}>
        <p>
          <kbd style={{ background: '#2a2a3e', color: '#e4e4e7', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
            T
          </kbd> Theater Mode | <kbd style={{ background: '#2a2a3e', color: '#e4e4e7', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
            L
          </kbd> Lights Out | <kbd style={{ background: '#2a2a3e', color: '#e4e4e7', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
            ←/→ Arrows
          </kbd> Episodes | <kbd style={{ background: '#2a2a3e', color: '#e4e4e7', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
            Space
          </kbd> Play/Pause
        </p>
      </footer>
    </div>
  );
};

export default Watch;
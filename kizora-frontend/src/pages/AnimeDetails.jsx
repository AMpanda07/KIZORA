import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSettings } from '../providers';
import { apiFetch } from '../utils/api';

const AnimeDetails = () => {
  const { animeId } = useParams();
  const navigate = useNavigate();
  const { textColor, background } = useSettings();

  const fallbackAnime = {
    id: parseInt(animeId, 10) || 1,
    title: 'Sample Anime',
    title_english: 'Sample Anime',
    title_japanese: 'サンプルアニメ',
    type: 'TV',
    episodes: 12,
    status: 'Currently Airing',
    rating: '8.4',
    popularity: '#1 Trending',
    score: '8.4',
    score_count: 15234,
    synopsis:
      'A young protagonist discovers a mysterious power that could change the fate of the world. As dark forces gather, they must embark on a perilous journey to master their new abilities and uncover the truth about their origin.',
    genres: ['Action', 'Adventure', 'Fantasy'],
    studios: ['Studio Sample'],
    source: 'Original',
    status_badge: 'Currently Airing',
    poster: '/placeholder-1.jpg',
    background: '/placeholder-bg.jpg',
  };

  const [animeData, setAnimeData] = useState(fallbackAnime);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`/api/provider/info/${encodeURIComponent(animeId)}`, { signal: controller.signal })
      .then((data) => {
        if (data && !data.error) {
          setAnimeData({
            ...fallbackAnime,
            ...data,
            episodes: parseInt(data.totalEpisodes || data.episodes, 10) || 12,
            rating: data.score || data.averageScore || fallbackAnime.rating,
            synopsis: data.synopsis || data.description || fallbackAnime.synopsis,
            poster: data.coverImage || data.poster || fallbackAnime.poster,
            status_badge: data.status || fallbackAnime.status_badge,
            studios: Array.isArray(data.studios) ? data.studios : fallbackAnime.studios,
          });
        }
      })
      .catch(() => {
        /* fallback to static data when backend is unavailable */
      });
    return () => controller.abort();
  }, [animeId]);

  const episodes = Array.from({ length: animeData.episodes }, (_, i) => ({
    id: i + 1,
    title: `Episode ${i + 1}: The Journey`,
  }));

  const handleWatchNow = () => {
    navigate(`/watch/${animeId}`);
  };

  return (
    <div style={{ minHeight: '100vh', background: background, color: textColor }}>
      <nav style={{ padding: '20px', background: 'rgba(10, 10, 15, 0.8)', backdropFilter: 'blur(10px)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '18px' }}>
            {animeData.title}{' '}
            {animeData.status_badge && (
              <span
                style={{
                  padding: '4px 8px',
                  background: 'rgba(181, 168, 255, 0.1)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  color: '#b5a8ff',
                  marginLeft: '8px',
                  verticalAlign: 'middle',
                }}
              >
                {animeData.status_badge}
              </span>
            )}
          </h2>
        </div>
      </nav>

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
          {/* Poster & Info */}

          {/* Poster */}

          <div>
            <img
              src={animeData.poster}
              alt={animeData.title}
              style={{ width: '100%', height: '450px', objectFit: 'cover', borderRadius: '8px' }}
            />
          </div>

          {/* Info Sidebar */}
          <div>
            <h3 style={{ margin: '0 0 12px 0', color: '#e4e4e7', fontSize: '16px', fontWeight: '600' }}>
              Info
            </h3>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>
              <strong>Type:</strong> {animeData.type}
            </p>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>
              <strong>Episodes:</strong> {animeData.episodes}
            </p>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>
              <strong>Status:</strong> {animeData.status}
            </p>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>
              <strong>Rating:</strong> {animeData.rating}
            </p>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>
              <strong>Genres:</strong> {animeData.genres.join(', ')}
            </p>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>
              <strong>Studio:</strong> {animeData.studios.join(', ')}
            </p>
            <p style={{ margin: '8px 0', color: '#7b7b8a' }}>
              <strong>Source:</strong> {animeData.source}
            </p>
            <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(181, 168, 255, 0.1)', borderRadius: '6px' }}>
              <p style={{ fontSize: '12px', margin: '0 0 4px 0', color: '#b5a8ff' }}><strong>Synopsis:</strong></p>
              <p style={{ fontSize: '13px', lineHeight: '1.5', color: '#e4e4e7', margin: '0' }}>
                {animeData.synopsis}
              </p>
            </div>
            <button
              onClick={handleWatchNow}
              style={{
                width: '100%',
                marginTop: '16px',
                padding: '12px',
                background: '#b5a8ff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: '500',
                color: '#0a0a0f',
                cursor: 'pointer',
              }}
            >
              Watch Now
            </button>
          </div>
        </div>

        {/* Episode List */}
        <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid #2a2a3e' }}>
          <h3 style={{ margin: '0 0 16px 0', color: '#e4e4e7', fontSize: '14px', fontWeight: '500' }}>
            Episode Guide
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px' }}>
            {episodes.map((episode) => (
              <button
                key={episode.id}
                onClick={() => navigate(`/watch/${animeId}?episode=${episode.id}`)}
                style={{
                  padding: '6px 12px',
                  border: '1px solid #2a2a3e',
                  background: 'transparent',
                  color: '#e4e4e7',
                  borderRadius: '4px',
                  fontSize: '11px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {episode.title}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AnimeDetails;
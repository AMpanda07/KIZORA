import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { useAuth, useWatchlist } from '../providers';
import MediaCard from '../components/common/MediaCard';
import PosterImage from '../components/common/PosterImage';
import ReviewSection from '../components/reviews/ReviewSection';

const ANIME_STATUSES = ['Planning', 'Watching', 'Completed', 'On Hold', 'Dropped'];

const AnimeDetails = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { getItem, upsertItem, removeItem } = useWatchlist();
  const [anime, setAnime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [listMessage, setListMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    apiFetch(`/api/discovery/anime/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((d) => setAnime(d.anime || null))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Failed to load anime details.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  const listEntry = anime ? getItem('anime', anime.id) : null;

  const handleStatusChange = async (status) => {
    if (!anime) return;
    setListMessage('');
    try {
      await upsertItem({
        mediaId: anime.id,
        mediaType: 'anime',
        title: anime.title,
        poster: anime.poster,
        year: String(anime.year || ''),
        status,
        totalEpisodes: anime.episodes || null,
      });
      setListMessage(`Saved to watchlist (${status}).`);
    } catch (err) {
      setListMessage(err.message || 'Failed to update watchlist.');
    }
  };

  if (loading) {
    return (
      <div className="kz-container kz-main">
        <div className="kz-skeleton" style={{ height: '380px' }} />
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div className="kz-container kz-main">
        <div className="kz-alert kz-alert-error">{error || 'Anime not found.'}</div>
        <Link to="/anime" className="kz-btn">
          ← Back to Anime
        </Link>
      </div>
    );
  }

  return (
    <div className="kz-container kz-main">
      <div className="kz-detail-grid kz-section">
        <div className="kz-detail-poster" style={{ aspectRatio: '2 / 3' }}>
          <PosterImage
            src={anime.poster}
            fallbackSrc={anime.posterFallback || anime.banner}
            alt={anime.title}
            title={anime.title}
            loading="eager"
          />
        </div>

        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
            <span className="kz-badge">{anime.format}</span>
            <span className="kz-badge">{anime.status}</span>
            {anime.year && <span className="kz-badge">{anime.year}</span>}
            {anime.episodes && <span className="kz-badge">{anime.episodes} Episodes</span>}
          </div>

          <h1 style={{ margin: '0 0 6px', fontFamily: 'Outfit, sans-serif', fontSize: 'clamp(1.7rem, 3vw, 2.5rem)' }}>
            {anime.title}
          </h1>
          {anime.originalTitle && anime.originalTitle !== anime.title && (
            <p style={{ margin: '0 0 14px', color: 'var(--kz-text-muted)' }}>{anime.originalTitle}</p>
          )}

          {/* Separate External vs KIZORA Community Ratings */}
          <div className="kz-rating-box">
            <div className="kz-rating-pill">
              <strong>
                {anime.communityRating?.averageRating ? `★ ${anime.communityRating.averageRating}/10` : 'No ratings'}
              </strong>
              <span>KIZORA Community ({anime.communityRating?.totalRatings || 0} reviews)</span>
            </div>
            <div className="kz-rating-pill">
              <strong>{anime.externalScore ? `★ ${anime.externalScore}/10` : 'N/A'}</strong>
              <span>MAL / Jikan Score ({anime.externalScoreCount?.toLocaleString() || 0})</span>
            </div>
          </div>

          <p style={{ color: 'var(--kz-text-muted)', lineHeight: 1.7 }}>{anime.synopsis || 'No synopsis available.'}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '16px 0' }}>
            {(anime.genres || []).map((g) => (
              <Link key={g.id || g.name} to={`/anime?genre=${g.id}`} className="kz-badge">
                {g.name}
              </Link>
            ))}
          </div>

          {anime.studios?.length > 0 && (
            <p style={{ fontSize: '0.88rem', color: 'var(--kz-text-muted)' }}>
              <strong>Studios:</strong> {anime.studios.map((s) => s.name).join(', ')}
              {anime.broadcast ? ` • Airs: ${anime.broadcast}` : ''}
            </p>
          )}

          {/* Watchlist Actions */}
          <div className="kz-panel" style={{ marginTop: '18px' }}>
            {!isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--kz-text-muted)' }}>
                  Sign in to add this anime to your personal watchlist.
                </span>
                <Link to="/login" className="kz-btn kz-btn-primary">
                  Sign In
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>Watchlist:</span>
                <select
                  className="kz-select"
                  style={{ width: 'auto', minWidth: '160px' }}
                  value={listEntry?.status || ''}
                  onChange={(e) => e.target.value && handleStatusChange(e.target.value)}
                >
                  <option value="">+ Add to Watchlist</option>
                  {ANIME_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {listEntry && (
                  <button
                    type="button"
                    className="kz-btn kz-btn-danger"
                    onClick={async () => {
                      await removeItem('anime', anime.id);
                      setListMessage('Removed from watchlist.');
                    }}
                  >
                    Remove
                  </button>
                )}
                {listMessage && <span style={{ fontSize: '0.84rem', color: 'var(--kz-accent)' }}>{listMessage}</span>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Community Reviews */}
      <ReviewSection
        mediaType="anime"
        mediaId={anime.id}
        mediaTitle={anime.title}
        mediaPoster={anime.poster}
      />

      {/* Recommendations */}
      {anime.recommendations?.length > 0 && (
        <section className="kz-section">
          <div className="kz-section-head">
            <h2 className="kz-section-title">Related &amp; Recommended Anime</h2>
          </div>
          <div className="kz-grid">
            {anime.recommendations.map((rec) => (
              <MediaCard key={rec.id} item={rec} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default AnimeDetails;
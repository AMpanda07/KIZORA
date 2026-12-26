import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { useAuth, useWatchlist } from '../providers';
import MediaCard from '../components/common/MediaCard';
import PosterImage from '../components/common/PosterImage';
import ReviewSection from '../components/reviews/ReviewSection';

const MOVIE_STATUSES = ['Planning', 'Watched'];

const MovieDetails = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { getItem, upsertItem, removeItem } = useWatchlist();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [listMessage, setListMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    apiFetch(`/api/discovery/movies/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((d) => setMovie(d.movie || null))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Failed to load movie details.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  const listEntry = movie ? getItem('movie', movie.id) : null;

  const handleStatusChange = async (status) => {
    if (!movie) return;
    setListMessage('');
    try {
      await upsertItem({
        mediaId: movie.id,
        mediaType: 'movie',
        title: movie.title,
        poster: movie.poster,
        year: String(movie.year || ''),
        status,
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

  if (error || !movie) {
    return (
      <div className="kz-container kz-main">
        <div className="kz-alert kz-alert-error">{error || 'Movie not found.'}</div>
        <Link to="/movies" className="kz-btn">
          ← Back to Movies
        </Link>
      </div>
    );
  }

  return (
    <div className="kz-container kz-main">
      <div className="kz-detail-grid kz-section">
        <div className="kz-detail-poster" style={{ aspectRatio: '2 / 3' }}>
          <PosterImage
            src={movie.poster}
            fallbackSrc={movie.banner}
            alt={movie.title}
            title={movie.title}
            loading="eager"
          />
        </div>

        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
            <span className="kz-badge">Movie</span>
            {movie.year && <span className="kz-badge">{movie.year}</span>}
            {movie.runtime && <span className="kz-badge">{movie.runtime} min</span>}
            {movie.language && <span className="kz-badge">{movie.language.toUpperCase()}</span>}
          </div>

          <h1 style={{ margin: '0 0 6px', fontFamily: 'Outfit, sans-serif', fontSize: 'clamp(1.7rem, 3vw, 2.5rem)' }}>
            {movie.title}
          </h1>
          {movie.tagline && <p style={{ margin: '0 0 14px', color: 'var(--kz-text-muted)', fontStyle: 'italic' }}>{movie.tagline}</p>}

          {/* Separate External vs KIZORA Community Ratings */}
          <div className="kz-rating-box">
            <div className="kz-rating-pill">
              <strong>
                {movie.communityRating?.averageRating ? `★ ${movie.communityRating.averageRating}/10` : 'No ratings'}
              </strong>
              <span>KIZORA Community ({movie.communityRating?.totalRatings || 0} reviews)</span>
            </div>
            <div className="kz-rating-pill">
              <strong>{movie.externalScore ? `★ ${movie.externalScore}/10` : 'N/A'}</strong>
              <span>TMDB Score ({movie.externalScoreCount?.toLocaleString() || 0})</span>
            </div>
          </div>

          <p style={{ color: 'var(--kz-text-muted)', lineHeight: 1.7 }}>{movie.synopsis || 'No synopsis available.'}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '16px 0' }}>
            {(movie.genres || []).map((g) => (
              <Link key={g.id || g.name} to={`/movies?genre=${g.id}`} className="kz-badge">
                {g.name}
              </Link>
            ))}
          </div>

          {movie.crew?.length > 0 && (
            <p style={{ fontSize: '0.88rem', color: 'var(--kz-text-muted)' }}>
              <strong>Crew:</strong> {movie.crew.map((c) => `${c.name} (${c.job})`).join(', ')}
            </p>
          )}

          {/* Watchlist Actions */}
          <div className="kz-panel" style={{ marginTop: '18px' }}>
            {!isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--kz-text-muted)' }}>
                  Sign in to add this movie to your personal watchlist.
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
                  {MOVIE_STATUSES.map((s) => (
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
                      await removeItem('movie', movie.id);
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

      {/* Cast */}
      {movie.cast?.length > 0 && (
        <section className="kz-section">
          <div className="kz-section-head">
            <h2 className="kz-section-title">Top Cast</h2>
          </div>
          <div className="kz-grid">
            {movie.cast.slice(0, 6).map((c) => (
              <div key={c.id} className="kz-card">
                <div className="kz-card-media">
                  <PosterImage src={c.avatar} alt={c.name} title={c.name} />
                </div>
                <div className="kz-card-body">
                  <strong className="kz-card-title">{c.name}</strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--kz-text-muted)' }}>{c.character}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Community Reviews */}
      <ReviewSection
        mediaType="movie"
        mediaId={movie.id}
        mediaTitle={movie.title}
        mediaPoster={movie.poster}
      />

      {/* Similar Movies */}
      {movie.similar?.length > 0 && (
        <section className="kz-section">
          <div className="kz-section-head">
            <h2 className="kz-section-title">Similar Movies</h2>
          </div>
          <div className="kz-grid">
            {movie.similar.map((sim) => (
              <MediaCard key={sim.id} item={sim} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default MovieDetails;

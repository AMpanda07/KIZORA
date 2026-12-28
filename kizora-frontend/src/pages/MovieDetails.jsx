import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { useAuth, useWatchlist } from '../providers';
import PosterImage from '../components/common/PosterImage';
import ReviewSection from '../components/reviews/ReviewSection';
import '../styles/movie-details.css';

const MOVIE_STATUSES = ['Planning', 'Watched'];

function formatRuntime(minutes) {
  const mins = Number(minutes);
  if (!Number.isFinite(mins) || mins <= 0) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatReleaseDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function computeStarDistribution(reviews) {
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return { total: 0, counts };
  }
  for (const r of reviews) {
    const num = Number(r.rating);
    if (!Number.isFinite(num) || num <= 0) continue;
    const star = Math.min(5, Math.max(1, Math.round(num / 2)));
    counts[star] += 1;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { total, counts };
}

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { getItem, upsertItem, removeItem } = useWatchlist();
  const [movie, setMovie] = useState(null);
  const [reviewsList, setReviewsList] = useState([]);
  const [liveCommunityRating, setLiveCommunityRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [listMessage, setListMessage] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [expandedSynopsis, setExpandedSynopsis] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setExpandedSynopsis(false);
    setListMessage('');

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
  const communityRating = liveCommunityRating || movie?.communityRating || { averageRating: null, totalRatings: 0 };
  const distribution = useMemo(() => computeStarDistribution(reviewsList), [reviewsList]);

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
      setListMessage(`Saved (${status})`);
    } catch (err) {
      setListMessage(err.message || 'Failed to update watchlist.');
    }
  };

  const handleQuickWatchlist = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (listEntry) {
      await removeItem('movie', movie.id);
      setListMessage('Removed from watchlist.');
    } else {
      await handleStatusChange('Planning');
    }
  };

  const handleRateMovie = () => {
    const el = document.getElementById('movie-reviews-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShare = async () => {
    const url = window.location.href;
    setShareMessage('');
    try {
      if (navigator.share) {
        await navigator.share({ title: movie?.title || 'KIZORA Movie', url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareMessage('Link copied!');
        setTimeout(() => setShareMessage(''), 2500);
      }
    } catch {
      /* user cancelled share */
    }
  };

  if (loading) {
    return (
      <div className="kzmd-page">
        <div className="kz-container" style={{ paddingTop: '28px', paddingBottom: '48px' }}>
          <div className="kz-skeleton" style={{ height: '380px', marginBottom: '20px' }} />
          <div className="kz-skeleton" style={{ height: '240px' }} />
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="kzmd-page">
        <div className="kz-container kz-main">
          <div className="kz-alert kz-alert-error">{error || 'Movie not found.'}</div>
          <Link to="/movies" className="kzmd-btn">
            ← Back to Movies
          </Link>
        </div>
      </div>
    );
  }

  const runtimeLabel = formatRuntime(movie.runtime);
  const releaseLabel = formatReleaseDate(movie.releaseDate);
  const director = (movie.crew || []).find((c) => c.job === 'Director')?.name || '';
  const topCastNames = (movie.cast || []).slice(0, 3).map((c) => c.name).filter(Boolean).join(', ');
  const genresList = (movie.genres || []).map((g) => g.name).filter(Boolean);
  const synopsisText = movie.synopsis || 'No synopsis available.';
  const isLongSynopsis = synopsisText.length > 260;

  return (
    <div className="kzmd-page">
      {/* SECTION B — Cinematic Movie Hero */}
      <section className="kzmd-hero" aria-label="Movie overview">
        {(movie.banner || movie.poster) && (
          <img
            className="kzmd-hero-backdrop"
            src={movie.banner || movie.poster}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
        <div className="kzmd-hero-scrim" />

        <div className="kz-container kzmd-hero-inner">
          <div className="kzmd-poster-frame">
            <PosterImage
              src={movie.poster}
              fallbackSrc={movie.banner}
              alt={movie.title}
              title={movie.title}
              loading="eager"
            />
          </div>

          <div>
            <div className="kzmd-tags">
              <span className="kzmd-tag kzmd-tag-crimson">Movie</span>
              {genresList.slice(0, 3).map((name) => (
                <span key={name} className="kzmd-tag">
                  {name}
                </span>
              ))}
            </div>

            <h1 className="kzmd-title">{movie.title}</h1>

            <div className="kzmd-hero-stats">
              {communityRating.averageRating ? (
                <span className="kzmd-hero-score">
                  <span style={{ color: 'var(--md-crimson)' }}>★</span> {communityRating.averageRating}/10
                </span>
              ) : movie.externalScore ? (
                <span className="kzmd-hero-score">
                  <span style={{ color: 'var(--md-crimson)' }}>★</span> {movie.externalScore}/10
                </span>
              ) : null}
              <span>
                ({communityRating.totalRatings || reviewsList.length} reviews)
              </span>
              {movie.year && <span>| {movie.year}</span>}
              {runtimeLabel && <span>| {runtimeLabel}</span>}
            </div>

            <p className="kzmd-hero-synopsis">{synopsisText}</p>

            <div className="kzmd-actions">
              <button type="button" className="kzmd-btn kzmd-btn-primary" onClick={handleQuickWatchlist}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill={listEntry ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
                {listEntry ? `In Watchlist (${listEntry.status})` : 'Add to Watchlist'}
              </button>

              {isAuthenticated && listEntry && (
                <select
                  className="kz-select"
                  style={{ width: 'auto', minWidth: '130px' }}
                  value={listEntry.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  aria-label="Watchlist status"
                >
                  {MOVIE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}

              <button type="button" className="kzmd-btn" onClick={handleRateMovie}>
                ☆ Rate Movie
              </button>

              <button type="button" className="kzmd-btn kzmd-btn-icon" onClick={handleShare} aria-label="Share movie" title="Share">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
              </button>

              {(listMessage || shareMessage) && (
                <span style={{ fontSize: '0.82rem', color: 'var(--md-crimson-hi)', fontWeight: 700 }}>
                  {listMessage || shareMessage}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION C — Movie Metadata Bar */}
      {(releaseLabel || runtimeLabel || director || topCastNames || genresList.length > 0) && (
        <section className="kzmd-meta-bar" aria-label="Movie metadata">
          <div className="kz-container kzmd-meta-grid">
            {releaseLabel && (
              <div className="kzmd-meta-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--md-muted)" strokeWidth="2" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
                <div>
                  <span className="kzmd-meta-label">Release Date</span>
                  <span className="kzmd-meta-value">{releaseLabel}</span>
                </div>
              </div>
            )}
            {runtimeLabel && (
              <div className="kzmd-meta-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--md-muted)" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <div>
                  <span className="kzmd-meta-label">Runtime</span>
                  <span className="kzmd-meta-value">{runtimeLabel}</span>
                </div>
              </div>
            )}
            {director && (
              <div className="kzmd-meta-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--md-muted)" strokeWidth="2" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <div>
                  <span className="kzmd-meta-label">Director</span>
                  <span className="kzmd-meta-value">{director}</span>
                </div>
              </div>
            )}
            {topCastNames && (
              <div className="kzmd-meta-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--md-muted)" strokeWidth="2" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <div>
                  <span className="kzmd-meta-label">Cast</span>
                  <span className="kzmd-meta-value">{topCastNames}</span>
                </div>
              </div>
            )}
            {genresList.length > 0 && (
              <div className="kzmd-meta-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--md-muted)" strokeWidth="2" aria-hidden="true">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <line x1="7" y1="7" x2="7.01" y2="7" />
                </svg>
                <div>
                  <span className="kzmd-meta-label">Genres</span>
                  <span className="kzmd-meta-value">{genresList.slice(0, 3).join(', ')}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Main Content + Right Sidebar */}
      <div className="kz-container kzmd-body">
        <div>
          {/* SECTION D — About the Movie & KIZORA Rating */}
          <section className="kzmd-section">
            <div className="kzmd-heading-row">
              <div className="kzmd-heading-wrap">
                <span className="kzmd-bar" aria-hidden="true" />
                <h2 className="kzmd-heading">About the Movie</h2>
              </div>
            </div>

            <div className="kzmd-about-grid">
              <div>
                <p className="kzmd-synopsis-full">
                  {isLongSynopsis && !expandedSynopsis ? `${synopsisText.slice(0, 260)}...` : synopsisText}
                </p>
                {isLongSynopsis && (
                  <button
                    type="button"
                    className="kzmd-btn"
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => setExpandedSynopsis((prev) => !prev)}
                  >
                    {expandedSynopsis ? 'Show Less' : 'Read More'}
                  </button>
                )}
                {movie.externalScore ? (
                  <p style={{ margin: '12px 0 0', fontSize: '0.82rem', color: 'var(--md-muted)' }}>
                    External Reference Score: <strong>★ {movie.externalScore}/10</strong> (
                    {movie.externalScoreCount?.toLocaleString() || 0} votes)
                  </p>
                ) : null}
              </div>

              <div className="kzmd-rating-card">
                <div>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--md-muted)', marginBottom: '4px' }}>
                    KIZORA RATING
                  </span>
                  <div className="kzmd-rating-big">
                    {communityRating.averageRating ?? '—'}
                    <span style={{ fontSize: '1rem', color: 'var(--md-muted)' }}>/10</span>
                  </div>
                  <div style={{ color: 'var(--md-crimson)', fontSize: '0.95rem', margin: '4px 0' }}>
                    {'★'.repeat(communityRating.averageRating ? Math.round(communityRating.averageRating / 2) : 0)}
                    {'☆'.repeat(5 - (communityRating.averageRating ? Math.round(communityRating.averageRating / 2) : 0))}
                  </div>
                  <span style={{ fontSize: '0.74rem', color: 'var(--md-muted)' }}>
                    Based on {communityRating.totalRatings || 0} KIZORA ratings
                  </span>
                </div>

                <div>
                  {[5, 4, 3, 2, 1].map((star) => {
                    const pct = distribution.total > 0 ? Math.round((distribution.counts[star] / distribution.total) * 100) : 0;
                    return (
                      <div key={star} className="kzmd-dist-row">
                        <span>{star}★</span>
                        <div className="kzmd-dist-track">
                          <div className="kzmd-dist-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span style={{ textAlign: 'right' }}>{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION E — Cast & Crew */}
          {movie.cast?.length > 0 && (
            <section className="kzmd-section">
              <div className="kzmd-heading-row">
                <div className="kzmd-heading-wrap">
                  <span className="kzmd-bar" aria-hidden="true" />
                  <h2 className="kzmd-heading">Cast &amp; Crew</h2>
                </div>
              </div>

              <div className="kzmd-cast-box">
                <div className="kzmd-cast-strip">
                  {movie.cast.slice(0, 10).map((c) => (
                    <div key={c.id || c.name} className="kzmd-cast-item">
                      <div className="kzmd-cast-avatar">
                        <PosterImage src={c.avatar} alt={c.name} title={c.name} />
                      </div>
                      <strong style={{ display: 'block', fontSize: '0.84rem', lineHeight: 1.25 }}>{c.name}</strong>
                      <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--md-muted)', marginTop: '2px' }}>
                        {c.character || 'Cast'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* SECTION F — Community Reviews */}
          <section id="movie-reviews-section" className="kzmd-section">
            <div className="kzmd-heading-row">
              <div className="kzmd-heading-wrap">
                <span className="kzmd-bar" aria-hidden="true" />
                <h2 className="kzmd-heading">Community Reviews</h2>
              </div>
              <Link to="/reviews" style={{ color: 'var(--md-crimson-hi)', fontSize: '0.85rem', fontWeight: 700 }}>
                See All →
              </Link>
            </div>

            <ReviewSection
              mediaType="movie"
              mediaId={movie.id}
              mediaTitle={movie.title}
              mediaPoster={movie.poster}
              onReviewsLoaded={(list, ratingSummary) => {
                setReviewsList(list);
                if (ratingSummary) setLiveCommunityRating(ratingSummary);
              }}
            />
          </section>
        </div>

        {/* SECTION G & H — Right Sidebar */}
        <aside className="kzmd-sidebar" aria-label="Similar movies and community">
          <div className="kzmd-side-card">
            <div className="kzmd-heading-row" style={{ marginBottom: '12px' }}>
              <div className="kzmd-heading-wrap">
                <span className="kzmd-bar" aria-hidden="true" />
                <h3 className="kzmd-heading" style={{ fontSize: '1.05rem' }}>
                  Similar Movies
                </h3>
              </div>
              <Link to="/movies" style={{ color: 'var(--md-crimson-hi)', fontSize: '0.8rem', fontWeight: 700 }}>
                See All →
              </Link>
            </div>

            {movie.similar?.length > 0 ? (
              <div className="kzmd-sim-list">
                {movie.similar.slice(0, 5).map((sim) => (
                  <Link key={sim.id} to={`/movie/${sim.id}`} className="kzmd-sim-item">
                    <div className="kzmd-sim-poster">
                      <PosterImage src={sim.poster} fallbackSrc={sim.banner} alt={sim.title} title={sim.title} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: '0.88rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {sim.title}
                      </strong>
                      <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--md-muted)' }}>
                        {sim.year ? `(${sim.year})` : 'Movie'}
                      </span>
                      {sim.externalScore ? (
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--md-crimson-hi)' }}>
                          ★ {sim.externalScore}
                        </span>
                      ) : null}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--md-muted)' }}>
                No similar movies available right now.
              </p>
            )}
          </div>

          <div className="kzmd-promo-card">
            <h3 className="kzmd-promo-title">
              Love
              <br />
              Movies?
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: '#A5A5B2' }}>
              Join KIZORA and be part of our growing community!
            </p>
            {isAuthenticated ? (
              <button type="button" className="kzmd-btn kzmd-btn-primary" style={{ width: '100%' }} onClick={handleRateMovie}>
                Write a Review →
              </button>
            ) : (
              <Link to="/register" className="kzmd-btn kzmd-btn-primary" style={{ width: '100%' }}>
                Sign Up Now →
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default MovieDetails;

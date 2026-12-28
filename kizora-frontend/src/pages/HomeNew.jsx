import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import MediaCard from '../components/common/MediaCard';
import PosterImage from '../components/common/PosterImage';

const HomeNew = () => {
  const [data, setData] = useState(null);
  const [schedulePreview, setSchedulePreview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activeController = null;
    let lastFetchedAt = 0;

    const loadHomeFeed = (isBackground = false) => {
      if (activeController) activeController.abort();
      const controller = new AbortController();
      activeController = controller;
      if (!isBackground) {
        setLoading(true);
        setError('');
      }

      Promise.allSettled([
        apiFetch('/api/discovery/home', { signal: controller.signal }),
        apiFetch('/api/schedule?weekOffset=0&timezone=Asia/Kolkata', { signal: controller.signal }),
      ])
        .then(([homeRes, schedRes]) => {
          lastFetchedAt = Date.now();
          if (homeRes.status === 'fulfilled') {
            setData(homeRes.value);
            setError('');
          } else if (!isBackground && homeRes.reason?.name !== 'AbortError') {
            setError(homeRes.reason?.message || 'Unable to load discovery feed.');
          }

          if (schedRes.status === 'fulfilled' && Array.isArray(schedRes.value?.days)) {
            const today = schedRes.value.days.find((d) => d.isToday) || schedRes.value.days[0];
            setSchedulePreview((today?.events || []).slice(0, 6));
          }
        })
        .finally(() => {
          if (!controller.signal.aborted && !isBackground) setLoading(false);
        });
    };

    loadHomeFeed(false);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadHomeFeed(true);
      }
    }, 3 * 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchedAt > 90 * 1000) {
        loadHomeFeed(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      if (activeController) activeController.abort();
    };
  }, []);

  const spotlight = data?.spotlight;
  const trendingAnime = data?.trendingAnime || [];
  const trendingMovies = data?.trendingMovies || [];
  const seasonalAnime = data?.seasonalAnime || [];
  const upcomingReleases = [...(data?.upcomingAnime || []).slice(0, 6), ...(data?.upcomingMovies || []).slice(0, 6)];
  const latestReviews = data?.latestReviews || [];
  const recommended = seasonalAnime.slice(6, 12).length ? seasonalAnime.slice(6, 12) : trendingAnime.slice(6, 12);

  return (
    <div className="kz-container kz-main">
      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {/* 1. Hero Spotlight */}
      {loading ? (
        <div className="kz-skeleton" style={{ height: '360px', marginBottom: '44px' }} />
      ) : spotlight ? (
        <section className="kz-hero" aria-label="Featured spotlight">
          {(spotlight.banner || spotlight.poster) && (
            <img
              className="kz-hero-bg"
              src={spotlight.banner || spotlight.poster}
              alt=""
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          )}
          <div className="kz-hero-scrim" />
          <div className="kz-hero-content">
            <span className="kz-badge">Spotlight • {spotlight.mediaType === 'movie' ? 'Movie' : 'Anime'}</span>
            <h1 className="kz-hero-title">{spotlight.title}</h1>
            <p className="kz-hero-desc">{spotlight.synopsis || 'Explore ratings, community reviews, and details.'}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <Link to={`/${spotlight.mediaType}/${spotlight.id}`} className="kz-btn kz-btn-primary">
                View Details &amp; Reviews
              </Link>
              <Link to="/anime" className="kz-btn">
                Discover Anime
              </Link>
              <Link to="/movies" className="kz-btn">
                Discover Movies
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* 2. Trending Anime */}
      <section className="kz-section">
        <div className="kz-section-head">
          <h2 className="kz-section-title">Trending Anime</h2>
          <Link to="/anime" className="kz-link-more">
            Browse All Anime →
          </Link>
        </div>
        {loading ? (
          <div className="kz-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3' }} />
            ))}
          </div>
        ) : (
          <div className="kz-grid">
            {trendingAnime.slice(0, 6).map((item) => (
              <MediaCard key={`anime-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Trending Movies */}
      <section className="kz-section">
        <div className="kz-section-head">
          <h2 className="kz-section-title">Trending Movies</h2>
          <Link to="/movies" className="kz-link-more">
            Browse All Movies →
          </Link>
        </div>
        {!loading && data && !data.tmdbConfigured ? (
          <div className="kz-alert">
            Movie discovery requires <code>TMDB_API_KEY</code> to be configured on the backend server.
          </div>
        ) : loading ? (
          <div className="kz-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3' }} />
            ))}
          </div>
        ) : (
          <div className="kz-grid">
            {trendingMovies.slice(0, 6).map((item) => (
              <MediaCard key={`movie-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Latest Community Reviews */}
      <section className="kz-section">
        <div className="kz-section-head">
          <h2 className="kz-section-title">Latest Community Reviews</h2>
          <Link to="/reviews" className="kz-link-more">
            All Reviews →
          </Link>
        </div>
        {latestReviews.length === 0 ? (
          <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
            No community reviews published yet. Pick any anime or movie to write the first review!
          </div>
        ) : (
          <div className="kz-grid-wide">
            {latestReviews.map((rev) => (
              <Link key={rev._id} to={`/reviews/${rev._id}`} className="kz-panel" style={{ display: 'grid', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="kz-badge">{rev.mediaType}</span>
                  <span className="kz-badge">★ {rev.rating}/10</span>
                </div>
                <strong>{rev.mediaTitle}</strong>
                {rev.headline && <p style={{ margin: 0, fontSize: '0.9rem' }}>{rev.headline}</p>}
                <span style={{ fontSize: '0.8rem', color: 'var(--kz-text-muted)' }}>
                  by {rev.authorName} • {new Date(rev.createdAt).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 5. Upcoming Releases */}
      {upcomingReleases.length > 0 && (
        <section className="kz-section">
          <div className="kz-section-head">
            <h2 className="kz-section-title">Upcoming Releases</h2>
            <Link to="/anime?status=upcoming" className="kz-link-more">
              Explore Upcoming →
            </Link>
          </div>
          <div className="kz-grid">
            {upcomingReleases.slice(0, 6).map((item) => (
              <MediaCard key={`up-${item.mediaType}-${item.id}`} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Weekly Anime Schedule Preview */}
      <section className="kz-section">
        <div className="kz-section-head">
          <h2 className="kz-section-title">Today&apos;s Anime Schedule (Asia/Kolkata)</h2>
          <Link to="/schedule" className="kz-link-more">
            Full Weekly Schedule →
          </Link>
        </div>
        {schedulePreview.length === 0 ? (
          <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
            Schedule preview unavailable right now. Open the full schedule page to view the week.
          </div>
        ) : (
          <div className="kz-grid-wide">
            {schedulePreview.map((ev) => (
              <Link
                key={ev.id}
                to={`/anime/${ev.malId || ev.animeId}`}
                className="kz-panel"
                style={{ display: 'flex', gap: '14px', alignItems: 'center' }}
              >
                <div style={{ width: '56px', height: '80px', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
                  <PosterImage src={ev.coverImage} alt={ev.title} title={ev.title} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', marginBottom: '4px' }}>{ev.title}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--kz-text-muted)' }}>
                    Ep {ev.episode ?? '?'} • {ev.airingTime} IST ({ev.timeUntilAiring})
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 7. Popular This Season */}
      {seasonalAnime.length > 0 && (
        <section className="kz-section">
          <div className="kz-section-head">
            <h2 className="kz-section-title">Popular This Season</h2>
            <Link to="/anime" className="kz-link-more">
              Filter by Season →
            </Link>
          </div>
          <div className="kz-grid">
            {seasonalAnime.slice(0, 6).map((item) => (
              <MediaCard key={`season-${item.id}`} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* 8. Recommended Content */}
      {recommended.length > 0 && (
        <section className="kz-section">
          <div className="kz-section-head">
            <h2 className="kz-section-title">Recommended For You</h2>
            <Link to="/search" className="kz-link-more">
              Search Catalog →
            </Link>
          </div>
          <div className="kz-grid">
            {recommended.map((item) => (
              <MediaCard key={`rec-${item.id}`} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default HomeNew;
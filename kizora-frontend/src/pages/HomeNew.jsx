import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import MediaCard from '../components/common/MediaCard';
import PosterImage from '../components/common/PosterImage';
import HomeHero from '../components/home/HomeHero';
import HomeSectionHeader from '../components/home/HomeSectionHeader';
import ReviewCard from '../components/home/ReviewCard';
import UpcomingReleaseCard from '../components/home/UpcomingReleaseCard';
import '../styles/home-redesign.css';

const CATEGORIES = [
  { id: 'Trending', label: 'Trending', icon: '🔥' },
  { id: 'Action', label: 'Action', icon: '⚔️' },
  { id: 'Romance', label: 'Romance', icon: '❤️' },
  { id: 'Animation', label: 'Animation', icon: '✨' },
  { id: 'Horror', label: 'Horror', icon: '👻' },
  { id: 'Sci-Fi', label: 'Sci-Fi', icon: '🚀' },
  { id: 'Fantasy', label: 'Fantasy', icon: '🌙' },
];

const HomeNew = () => {
  const [data, setData] = useState(null);
  const [schedulePreview, setSchedulePreview] = useState([]);
  const [activeCategory, setActiveCategory] = useState('Trending');
  const [sortMode, setSortMode] = useState('popularity');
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
    }, 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchedAt > 45 * 1000) {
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

  const trendingAnime = data?.trendingAnime || [];
  const trendingMovies = data?.trendingMovies || [];
  const seasonalAnime = data?.seasonalAnime || [];
  const upcomingReleases = [...(data?.upcomingMovies || []).slice(0, 4), ...(data?.upcomingAnime || []).slice(0, 4)];
  const latestReviews = data?.latestReviews || [];

  const scheduleFeatured = schedulePreview.slice(0, 2).map((ev) => ({
    id: ev.malId || ev.animeId,
    mediaType: 'anime',
    title: ev.title,
    poster: ev.coverImage,
    banner: ev.coverImage,
    year: new Date().getFullYear(),
    synopsis: `Episode ${ev.episode ?? '?'} airing ${ev.airingTime} IST (${ev.timeUntilAiring})`,
  }));

  const featuredItems = [
    ...trendingMovies.slice(0, 2),
    ...scheduleFeatured,
    ...(data?.spotlight ? [data.spotlight] : []),
    ...trendingAnime.slice(0, 2),
  ]
    .filter((item) => item && item.id)
    .filter((item, idx, arr) => arr.findIndex((x) => `${x.mediaType}-${x.id}` === `${item.mediaType}-${item.id}`) === idx)
    .slice(0, 6);

  const combinedPool = [...trendingMovies, ...trendingAnime, ...seasonalAnime].filter(
    (item, idx, arr) => item && arr.findIndex((x) => `${x.mediaType}-${x.id}` === `${item.mediaType}-${item.id}`) === idx
  );

  const filteredByCategory =
    activeCategory === 'Trending'
      ? trendingMovies.length >= 6
        ? trendingMovies
        : combinedPool
      : activeCategory === 'Animation'
        ? trendingAnime
        : combinedPool.filter((item) =>
            Array.isArray(item.genres)
              ? item.genres.some((g) => {
                  const name = typeof g === 'string' ? g : g?.name || '';
                  return name.toLowerCase().includes(activeCategory.toLowerCase());
                })
              : false
          );

  const displayPool = [...(filteredByCategory.length ? filteredByCategory : combinedPool)].sort((a, b) => {
    if (sortMode === 'rating') return (b.externalScore || 0) - (a.externalScore || 0);
    if (sortMode === 'newest') return (b.year || 0) - (a.year || 0);
    return 0;
  });

  return (
    <div className="kz-container kz-main">
      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {/* 1. Single Full-Cover Neobrutalist Hero */}
      {loading ? (
        <div className="kz-skeleton kzh-hero-card" style={{ marginBottom: '26px' }} />
      ) : (
        <HomeHero items={featuredItems} />
      )}

      {/* 2. Category Filter Strip */}
      <div className="kzh-cat-strip" role="tablist" aria-label="Filter by category">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat.id}
            className={`kzh-cat-pill ${activeCategory === cat.id ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat.id)}
          >
            <span aria-hidden="true">{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* 3. Main Discovery Showcase Grid */}
      <section className="kz-section">
        <div className="kzh-section-head">
          <div className="kzh-section-title-wrap">
            <span className="kzh-section-indicator" aria-hidden="true" />
            <h2 className="kz-section-title">Trending in {activeCategory}</h2>
          </div>
          <div className="kzh-sort-pill">
            <select
              className="kz-select"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value)}
              aria-label="Sort items"
              style={{ border: 'none', background: 'transparent', padding: '2px 6px', fontSize: '0.82rem', width: 'auto' }}
            >
              <option value="popularity">Popular</option>
              <option value="rating">Top Rated</option>
              <option value="newest">Newest</option>
            </select>
            <Link to={activeCategory === 'Animation' ? '/anime' : '/movies'} className="kz-link-more" style={{ fontSize: '0.8rem', paddingRight: '4px' }}>
              See All &rsaquo;
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="kzh-carousel">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3', borderRadius: '16px' }} />
            ))}
          </div>
        ) : (
          <div className="kzh-carousel">
            {displayPool.slice(0, 6).map((item) => (
              <MediaCard key={`main-${item.mediaType}-${item.id}`} item={item} showBookmark />
            ))}
          </div>
        )}
      </section>

      {/* 4. Trending Movies */}
      <section className="kz-section">
        <HomeSectionHeader title="Trending Movies" to="/movies" linkLabel="See All" />
        <div className="kzh-carousel">
          {trendingMovies.slice(0, 6).map((item) => (
            <MediaCard key={`movie-${item.id}`} item={item} showBookmark />
          ))}
        </div>
      </section>

      {/* 5. Trending Anime */}
      <section className="kz-section">
        <HomeSectionHeader title="Trending Anime" to="/anime" linkLabel="See All" />
        <div className="kzh-carousel">
          {trendingAnime.slice(0, 6).map((item) => (
            <MediaCard key={`anime-${item.id}`} item={item} showBookmark />
          ))}
        </div>
      </section>

      {/* 5. Latest Community Reviews */}
      <section className="kz-section">
        <HomeSectionHeader title="Latest Reviews" to="/reviews" linkLabel="See All" />
        {latestReviews.length === 0 ? (
          <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
            No community reviews published yet. Pick any anime or movie to write the first review!
          </div>
        ) : (
          <div className="kzh-reviews-grid">
            {latestReviews.slice(0, 4).map((rev) => (
              <ReviewCard key={rev._id} review={rev} />
            ))}
          </div>
        )}
      </section>

      {/* 6. Upcoming Releases */}
      <section className="kz-section">
        <HomeSectionHeader title="Upcoming Releases" to="/anime?status=upcoming" linkLabel="See All" />
        {upcomingReleases.length === 0 && !loading ? (
          <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
            No upcoming release dates are currently available.
          </div>
        ) : (
          <div className="kzh-upcoming-grid">
            {upcomingReleases.slice(0, 6).map((item) => (
              <UpcomingReleaseCard key={`up-${item.mediaType}-${item.id}`} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* 7. Weekly Anime Schedule Preview */}
      <section className="kz-section">
        <HomeSectionHeader title="Today's Anime Schedule (IST)" to="/schedule" linkLabel="Full Schedule" />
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
    </div>
  );
};

export default HomeNew;

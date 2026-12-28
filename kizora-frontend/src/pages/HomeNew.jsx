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

  const trendingAnime = data?.trendingAnime || [];
  const trendingMovies = data?.trendingMovies || [];
  const seasonalAnime = data?.seasonalAnime || [];
  const upcomingReleases = [...(data?.upcomingMovies || []).slice(0, 4), ...(data?.upcomingAnime || []).slice(0, 4)];
  const latestReviews = data?.latestReviews || [];
  const recommended = seasonalAnime.slice(6, 12).length ? seasonalAnime.slice(6, 12) : trendingAnime.slice(6, 12);

  const featuredItems = [
    ...trendingMovies.slice(0, 2),
    ...(data?.spotlight ? [data.spotlight] : []),
    ...trendingAnime.slice(0, 2),
  ]
    .filter(Boolean)
    .filter((item, idx, arr) => arr.findIndex((x) => `${x.mediaType}-${x.id}` === `${item.mediaType}-${item.id}`) === idx)
    .slice(0, 4);

  return (
    <div className="kz-container kz-main">
      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {/* 1. Featured Hero */}
      {loading ? (
        <div className="kz-skeleton" style={{ height: '380px', marginBottom: '36px', borderRadius: '22px' }} />
      ) : (
        <HomeHero items={featuredItems} />
      )}

      {/* 2. Trending Movies */}
      <section className="kz-section">
        <HomeSectionHeader title="Trending Movies" to="/movies" linkLabel="See All" />
        {!loading && data && !data.tmdbConfigured && trendingMovies.length === 0 ? (
          <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
            Trending movies are currently unavailable. Check back shortly.
          </div>
        ) : loading ? (
          <div className="kzh-carousel">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3' }} />
            ))}
          </div>
        ) : (
          <div className="kzh-carousel">
            {trendingMovies.slice(0, 6).map((item) => (
              <MediaCard key={`movie-${item.id}`} item={item} showBookmark />
            ))}
          </div>
        )}
      </section>

      {/* 3. Trending Anime */}
      <section className="kz-section">
        <HomeSectionHeader title="Trending Anime" to="/anime" linkLabel="See All" />
        {loading ? (
          <div className="kzh-carousel">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3' }} />
            ))}
          </div>
        ) : (
          <div className="kzh-carousel">
            {trendingAnime.slice(0, 6).map((item) => (
              <MediaCard key={`anime-${item.id}`} item={item} showBookmark />
            ))}
          </div>
        )}
      </section>

      {/* 4. Latest Community Reviews */}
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

      {/* 5. Upcoming Releases */}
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

      {/* 6. Weekly Anime Schedule Preview */}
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

      {/* 7. Popular This Season */}
      {seasonalAnime.length > 0 && (
        <section className="kz-section">
          <HomeSectionHeader title="Popular This Season" to="/anime" linkLabel="See All" />
          <div className="kzh-carousel">
            {seasonalAnime.slice(0, 6).map((item) => (
              <MediaCard key={`season-${item.id}`} item={item} showBookmark />
            ))}
          </div>
        </section>
      )}

      {/* 8. Recommended */}
      {recommended.length > 0 && (
        <section className="kz-section">
          <HomeSectionHeader title="Recommended For You" to="/search" linkLabel="Explore" />
          <div className="kzh-carousel">
            {recommended.map((item) => (
              <MediaCard key={`rec-${item.id}`} item={item} showBookmark />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default HomeNew;

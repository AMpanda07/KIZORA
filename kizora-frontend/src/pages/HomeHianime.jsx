import React from 'react';
import { Link } from 'react-router-dom';
import {
  Film,
  Star,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Play,
  Sparkles,
} from 'lucide-react';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Reveal } from '../components/common/Reveal';
import { useAnime } from '../hooks/useAnime';

export function HomeHianime() {

  // API endpoints
  const { anime: trendingData, loading: trendingLoading } = useAnime('/trending');
  const { anime: recentData, loading: recentLoading } = useAnime('/recent');
  const { anime: spotlightData } = useAnime('/spotlight');
  const { anime: popularData } = useAnime('/popular');

  // Memoized data slices
  const trending = React.useMemo(
    () => (Array.isArray(trendingData) ? trendingData.slice(0, 10) : []),
    [trendingData]
  );

  const recent = React.useMemo(
    () => (Array.isArray(recentData) ? recentData.slice(0, 12) : []),
    [recentData]
  );

  const spotlight = React.useMemo(
    () => (Array.isArray(spotlightData) ? spotlightData : []),
    [spotlightData]
  );

  const popular = React.useMemo(
    () => (Array.isArray(popularData) ? popularData.slice(0, 12) : []),
    [popularData]
  );

  // Featured: first 3 from spotlight or popular
  const featured = React.useMemo(() => {
    const pool = spotlight.length ? spotlight : popular;
    return pool.length ? pool.slice(0, 3) : [];
  }, [spotlight, popular]);

  // Popular (excluding featured)
  const allPopular = React.useMemo(() => popular, [popular]);
  const popularExcluded = React.useMemo(
    () => (Array.isArray(allPopular) ? allPopular.slice(3) : []),
    [allPopular]
  );

  const catalogCount = React.useMemo(
    () => (trending.length + recent.length + spotlight.length + popular.length),
    [trending, recent, spotlight, popular]
  );

  // Real-time Top Searches derived from live trending, spotlight, popular, and recent feeds
  const topSearches = React.useMemo(() => {
    const seen = new Set();
    const titles = [];
    const pool = [...trending, ...spotlight, ...popular, ...recent];
    for (const item of pool) {
      const title = (item?.title || item?.title_english || item?.title_romaji || '').trim();
      if (!title) continue;
      const key = title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      titles.push(title);
      if (titles.length >= 10) break;
    }
    return titles;
  }, [trending, spotlight, popular, recent]);

  // Build deduplicated carousel slides from recent (newly added eps), trending, and spotlight
  const carouselSlides = React.useMemo(() => {
    const seen = new Set();
    const slides = [];
    const pushItem = (item, badge) => {
      if (!item) return;
      const itemId = String(item._id || item.malId || item.id || '');
      if (!itemId || seen.has(itemId)) return;
      if (!item.bannerImage && !item.coverImage && !item.image) return;
      seen.add(itemId);
      slides.push({ ...item, _slideId: itemId, _badge: badge });
    };

    recent.slice(0, 4).forEach((item) => pushItem(item, 'New Episode'));
    trending.slice(0, 4).forEach((item) => pushItem(item, 'Trending'));
    spotlight.slice(0, 4).forEach((item) => pushItem(item, 'Spotlight'));

    return slides.slice(0, 8);
  }, [recent, trending, spotlight]);

  const [activeSlide, setActiveSlide] = React.useState(0);
  const [carouselPaused, setCarouselPaused] = React.useState(false);

  React.useEffect(() => {
    if (activeSlide >= carouselSlides.length && carouselSlides.length > 0) {
      setActiveSlide(0);
    }
  }, [carouselSlides.length, activeSlide]);

  React.useEffect(() => {
    if (carouselSlides.length <= 1 || carouselPaused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % carouselSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [carouselSlides.length, carouselPaused]);

  const currentSlide = carouselSlides[activeSlide] || null;

  return (
    <div className="space-y-8 sm:space-y-10 md:space-y-14">
      {/* ── Hero / Auto-Advancing Showcase Carousel ── */}
      <section
        aria-label="Featured and latest anime carousel"
        aria-roledescription="carousel"
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        onFocus={() => setCarouselPaused(true)}
        onBlur={() => setCarouselPaused(false)}
        className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[var(--color-border-subtle)] bg-[var(--color-global-surface)] text-[var(--color-global-text)] min-h-[420px] sm:min-h-[54vh] md:min-h-[62vh] flex items-end"
      >
        {currentSlide ? (
          <>
            {/* Cross-fading backdrop images */}
            {carouselSlides.map((slide, idx) => {
              const bgSrc = slide.bannerImage || slide.coverImage || slide.image;
              const isActive = idx === activeSlide;
              return (
                <img
                  key={slide._slideId}
                  src={bgSrc}
                  alt=""
                  aria-hidden="true"
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out pointer-events-none ${
                    isActive ? 'opacity-55 dark:opacity-50 scale-100' : 'opacity-0 scale-105'
                  }`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                />
              );
            })}

            {/* Readability gradient scrim */}
            <div
              className="absolute inset-0 bg-gradient-to-t from-[var(--color-global-primary-bg)] via-[var(--color-global-primary-bg)]/65 to-transparent pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[var(--color-global-primary-bg)]/90 via-[var(--color-global-primary-bg)]/45 to-transparent pointer-events-none"
              aria-hidden="true"
            />

            {/* Slide Content */}
            <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-10 md:px-14 pt-8 pb-14 sm:py-12 md:py-14 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 md:gap-8">
              <div className="flex-1 min-w-0 space-y-3 sm:space-y-4 max-w-2xl w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-primary-accent)] text-white text-[11px] sm:text-xs font-bold uppercase tracking-wider shadow-glow">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    {currentSlide._badge}
                  </span>
                  {(currentSlide.averageScore || currentSlide.score) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-pill text-xs font-semibold text-[var(--color-global-text)]">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-current" aria-hidden="true" />
                      {currentSlide.averageScore || currentSlide.score}
                    </span>
                  )}
                  {(currentSlide.episodes || currentSlide.totalEpisodes) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-pill text-xs font-medium text-[var(--color-global-text-muted)]">
                      <Film className="w-3.5 h-3.5 text-[var(--color-primary-accent)]" aria-hidden="true" />
                      {currentSlide.episodes || currentSlide.totalEpisodes} eps
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-[var(--color-global-text)] line-clamp-2 leading-tight">
                  {currentSlide.title || currentSlide.title_english || currentSlide.title_romaji}
                </h1>

                {currentSlide.description && (
                  <p className="text-xs sm:text-base text-[var(--color-global-text-muted)] line-clamp-2 leading-relaxed">
                    {String(currentSlide.description).replace(/<[^>]*>/g, '')}
                  </p>
                )}

                {Array.isArray(currentSlide.genres) && currentSlide.genres.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {currentSlide.genres.slice(0, 3).map((genre) => (
                      <span
                        key={genre}
                        className="px-2.5 py-0.5 rounded-full glass-pill text-[11px] sm:text-xs font-medium text-[var(--color-global-text-muted)]"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                  <Link
                    to={`/watch/${currentSlide._slideId}/1`}
                    className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[var(--color-primary-accent)] hover:brightness-110 text-white hover:text-white font-bold text-sm sm:text-base shadow-glow transition-all hover:-translate-y-0.5 active:scale-95"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    Watch Now
                  </Link>
                  <Link
                    to={`/anime/${currentSlide._slideId}`}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] font-semibold text-sm sm:text-base transition-all hover:-translate-y-0.5 active:scale-95"
                  >
                    Details
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Poster preview on desktop */}
              {(currentSlide.coverImage || currentSlide.image) && (
                <Link
                  to={`/anime/${currentSlide._slideId}`}
                  className="hidden md:block flex-shrink-0 w-40 lg:w-48 aspect-[2/3] rounded-2xl overflow-hidden border border-[var(--color-border-strong)] shadow-2xl hover:scale-[1.03] transition-transform duration-300"
                  aria-label={`View ${currentSlide.title || 'anime'}`}
                >
                  <img
                    src={currentSlide.coverImage || currentSlide.image}
                    alt={currentSlide.title || ''}
                    className="w-full h-full object-cover"
                  />
                </Link>
              )}
            </div>

            {/* Carousel Controls & Dots */}
            {carouselSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + carouselSlides.length) % carouselSlides.length)
                  }
                  className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % carouselSlides.length)}
                  className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>

                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                  {carouselSlides.map((slide, idx) => (
                    <button
                      key={slide._slideId}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Go to slide ${idx + 1}: ${slide.title || ''}`}
                      aria-current={idx === activeSlide ? 'true' : undefined}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === activeSlide
                          ? 'w-7 bg-[var(--color-primary-accent)]'
                          : 'w-2 bg-[var(--color-global-text-muted)]/40 hover:bg-[var(--color-global-text-muted)]/75'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          /* Fallback while loading or if catalog is empty */
          <div className="relative z-10 w-full max-w-4xl mx-auto px-5 sm:px-8 py-12 md:py-16 text-center space-y-6 self-center">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
              <span className="text-shimmer">KiZORA</span>
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-[var(--color-global-text-muted)] max-w-2xl mx-auto leading-relaxed">
              Welcome to <strong className="text-[var(--color-global-text)]">KiZORA</strong> — stream high-quality anime from classic series to the latest trending releases, with live schedules and personal watchlists.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
              <Link
                to="/search"
                className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[var(--color-primary-accent)] hover:brightness-110 text-white hover:text-white font-bold text-base shadow-glow transition-all hover:-translate-y-0.5 active:scale-95"
              >
                Explore Library
                <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link
                to="/schedule"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] font-semibold text-base transition-all hover:-translate-y-0.5 active:scale-95"
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Release Schedule
              </Link>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-6 text-sm text-[var(--color-global-text-muted)]">
              <span className="flex items-center gap-2">
                <Film className="w-4 h-4 text-[var(--color-primary-accent)]" aria-hidden="true" />
                {catalogCount > 0 ? `${catalogCount}+` : 'Live'} Titles Featured
              </span>
              <span className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[var(--color-primary-accent)] fill-current" aria-hidden="true" />
                HD · Sub &amp; Dub
              </span>
            </div>
          </div>
        )}
      </section>

      {/* ── Top Searches (Real-Time) ── */}
      {(trendingLoading || topSearches.length > 0) && (
        <section aria-labelledby="top-searches-heading">
          <h2 id="top-searches-heading" className="text-display-sm text-[var(--color-global-text)] mb-4">
            Top Searches
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {topSearches.length > 0 ? (
              topSearches.map((title) => (
                <Link
                  key={title}
                  to={`/search?q=${encodeURIComponent(title)}`}
                  className="inline-flex items-center px-4 py-2 rounded-full glass-pill text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
                >
                  {title}
                </Link>
              ))
            ) : (
              [...Array(8)].map((_, idx) => (
                <span
                  key={idx}
                  className="h-9 w-28 rounded-full bg-[var(--color-global-card)]/60 animate-pulse"
                  aria-hidden="true"
                />
              ))
            )}
          </div>
        </section>
      )}

      {/* ── Latest Updates ── */}
      <section aria-labelledby="latest-updates-heading">
        <div className="flex items-center justify-between mb-6 gap-4">
          <h2 id="latest-updates-heading" className="text-display-md flex items-center gap-3">
            <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent)] rounded-full shadow-glow" aria-hidden="true" />
            Latest Updates
          </h2>
          <Link to="/search" className="text-sm font-medium text-[var(--color-primary-accent)] hover:underline underline-offset-4">
            Browse All
          </Link>
        </div>
        {recentLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[...Array(12)].map((_, idx) => (
              <div key={idx} className="aspect-[2/3] bg-[var(--color-global-card)]/60 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : recent.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4" role="list">
            {recent.map((anime, index) => (
              <Reveal key={anime._id || anime.malId || anime.id || index} delay={index * 40}>
                <AnimeCard anime={anime} variant="default" />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-10 text-center text-[var(--color-global-text-muted)]">
            <p className="text-base">No recent updates available right now.</p>
          </div>
        )}
      </section>

      {/* ── Trending Section ── */}
      <section aria-labelledby="trending-heading">
        <div className="flex items-center justify-between mb-6 gap-4">
          <h2 id="trending-heading" className="text-display-md flex items-center gap-3">
            <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent)] rounded-full shadow-glow" aria-hidden="true" />
            Trending Now
          </h2>
          <Link to="/search" className="text-sm font-medium text-[var(--color-primary-accent)] hover:underline underline-offset-4">
            Explore More
          </Link>
        </div>
        {trendingLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {[...Array(10)].map((_, idx) => (
              <div key={idx} className="aspect-[2/3] bg-[var(--color-global-card)]/60 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : trending.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4" role="list">
            {trending.map((anime, index) => (
              <Reveal key={anime._id || anime.malId || anime.id || index} delay={index * 40}>
                <AnimeCard anime={anime} variant={index === 0 ? 'hero' : 'default'} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-10 text-center text-[var(--color-global-text-muted)]">
            <p className="text-base">No trending anime available right now.</p>
          </div>
        )}
      </section>

      {/* ── Featured Section ── */}
      {featured.length > 0 && (
        <section id="featured-section">
          <div className="flex items-center justify-between mb-4 gap-4">
            <h2 className="text-display-md flex items-center gap-3">
              <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent)] rounded-full shadow-glow" aria-hidden="true" />
              Featured
            </h2>
            <Link to="/search" className="text-sm font-medium text-[var(--color-primary-accent)] hover:underline underline-offset-4">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {featured.map((anime, index) => (
              <Reveal key={anime.id || index} delay={index * 70}>
                <AnimeCard anime={anime} className="group" variant="hero" />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ── Popular Section ── */}
      {popularExcluded.length > 0 && (
        <section id="popular-section">
          <div className="flex items-center justify-between mb-4 gap-4">
            <h2 className="text-display-md flex items-center gap-3">
              <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent)] rounded-full shadow-glow" aria-hidden="true" />
              Popular
            </h2>
            <Link to="/search" className="text-sm font-medium text-[var(--color-primary-accent)] hover:underline underline-offset-4">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {popularExcluded.map((anime, index) => (
              <Reveal key={anime.id || index} delay={(index % 6) * 60}>
                <AnimeCard anime={anime} className="group" />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

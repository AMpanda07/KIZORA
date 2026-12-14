import React from 'react';
import { Link } from 'react-router-dom';
import { Film, Star, ArrowRight, Calendar } from 'lucide-react';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Reveal } from '../components/common/Reveal';
import { useAnime } from '../hooks/useAnime';

const TOP_SEARCHES = [
  { id: 'solo-leveling-2', title: 'Solo Leveling Season 2' },
  { id: 'one-piece', title: 'One Piece' },
  { id: 'sakamoto-days', title: 'Sakamoto Days' },
  { id: 'naruto-shippuden', title: 'Naruto: Shippuden' },
  { id: 'solo-leveling-1', title: 'Solo Leveling' },
  { id: 'blue-lock-2', title: 'Blue Lock Season 2' },
  { id: 'bleach', title: 'Bleach' },
  { id: 'shangri-la', title: 'Shangri-La Frontier' },
  { id: 'dandadan', title: 'Dandadan' },
];

export function HomeHianime() {
  const { anime: trendingData, loading: trendingLoading } = useAnime('/trending');
  const { anime: recentData, loading: recentLoading } = useAnime('/recent');
  const [heroImgFailed, setHeroImgFailed] = React.useState(false);

  const trending = React.useMemo(() => {
    return Array.isArray(trendingData) ? trendingData.slice(0, 10) : [];
  }, [trendingData]);

  const recent = React.useMemo(() => {
    return Array.isArray(recentData) ? recentData.slice(0, 12) : [];
  }, [recentData]);

  const catalogCount = trending.length + recent.length;
  const loading = trendingLoading || recentLoading;

  return (
    <div className="space-y-10 md:space-y-14">
      {/* Hero Section */}
      <section className="relative rounded-3xl overflow-hidden border border-[var(--color-border-subtle)] bg-[var(--color-global-surface)] text-[var(--color-global-text)] min-h-[54vh] md:min-h-[62vh] flex items-center justify-center">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 75% 60% at 50% 25%, color-mix(in srgb, var(--color-primary-accent) 22%, transparent), transparent 65%), linear-gradient(135deg, var(--color-global-card) 0%, var(--color-global-primary-bg) 100%)',
          }}
          aria-hidden="true"
        />
        {!heroImgFailed && (
          <img
            src="https://images.wallpaperscrape.com/anime/4k-anime-background-4.jpg"
            alt=""
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover blur-sm opacity-25 dark:opacity-40 scale-105"
            loading="eager"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-global-primary-bg)] via-[var(--color-global-primary-bg)]/55 to-transparent" aria-hidden="true" />

        <div className="relative z-10 w-full max-w-3xl mx-auto px-5 sm:px-8 py-12 md:py-16 text-center space-y-6">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            <span className="text-shimmer">KiZORA</span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-[var(--color-global-text-muted)] max-w-2xl mx-auto leading-relaxed">
            Welcome to <strong className="text-[var(--color-global-text)]">KiZORA</strong> — stream high-quality anime from classic series to the latest
            trending releases, with live schedules and personal watchlists.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
            <Link
              to="/search"
              className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[var(--color-primary-accent)] hover:brightness-110 text-white font-bold text-base shadow-glow transition-all hover:-translate-y-0.5 active:scale-95"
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
      </section>

      {/* Top Searches */}
      <section aria-labelledby="top-searches-heading">
        <h2 id="top-searches-heading" className="text-display-sm text-[var(--color-global-text)] mb-4">
          Top Searches
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {TOP_SEARCHES.map((item) => (
            <Link
              key={item.id}
              to={`/search?q=${encodeURIComponent(item.title)}`}
              className="inline-flex items-center px-4 py-2 rounded-full glass-pill text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
            >
              {item.title}
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Updates Section */}
      <section aria-labelledby="latest-updates-heading">
        <div className="flex items-center justify-between mb-6 gap-4">
          <h2 id="latest-updates-heading" className="text-display-md flex items-center gap-3">
            <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] rounded-full shadow-glow" aria-hidden="true" />
            Latest Updates
          </h2>
          <Link to="/search" className="text-sm font-medium text-[var(--color-primary-accent)] hover:underline underline-offset-4">
            Browse All
          </Link>
        </div>

        {loading ? (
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

      {/* Trending Section */}
      <section aria-labelledby="trending-heading">
        <div className="flex items-center justify-between mb-6 gap-4">
          <h2 id="trending-heading" className="text-display-md flex items-center gap-3">
            <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] rounded-full shadow-glow" aria-hidden="true" />
            Trending Now
          </h2>
          <Link to="/search" className="text-sm font-medium text-[var(--color-primary-accent)] hover:underline underline-offset-4">
            Explore More
          </Link>
        </div>

        {loading ? (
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
    </div>
  );
}

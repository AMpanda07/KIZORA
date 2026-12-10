import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Sparkles, Flame, ArrowRight, Star, MonitorPlay } from 'lucide-react';
import { GridSkeleton } from '../components/common/Skeleton';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Reveal } from '../components/common/Reveal';
import { LiveClock } from '../components/common/LiveClock';
import { useAnime } from '../hooks/useAnime';

const TICKER_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mahou Shoujo',
  'Mecha', 'Music', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi',
  'Slice of Life', 'Sports', 'Supernatural', 'Thriller',
];

function SectionHeader({ title, icon: Icon, action }) {
  return (
    <div className="flex items-center justify-between gap-4 mb-4">
      <h2 className="text-display-md flex items-center gap-3">
        <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-fuchsia-400 rounded-full shadow-glow" />
        {Icon && <Icon className="w-5 h-5 text-[var(--color-primary-accent)]" aria-hidden="true" />}
        {title}
      </h2>
      {action}
    </div>
  );
}

export function HomeNew() {
  const { anime: popularData, loading, error } = useAnime('/popular');
  const { anime: spotlightData } = useAnime('/spotlight');

  const featured = React.useMemo(() => {
    return Array.isArray(spotlightData) ? spotlightData.slice(0, 5) : [];
  }, [spotlightData]);

  const popular = React.useMemo(() => {
    return Array.isArray(popularData) ? popularData.slice(5, 17) : [];
  }, [popularData]);

  const allPopular = React.useMemo(() => {
    return Array.isArray(popularData) ? popularData : [];
  }, [popularData]);

  const continueWatching = React.useMemo(() => {
    return Array.isArray(popularData) ? popularData.slice(0, 10) : [];
  }, [popularData]);

  // Hero collage: pick three posters that always have art
  const heroArt = React.useMemo(() => {
    const pool = (Array.isArray(spotlightData) && spotlightData.length ? spotlightData : allPopular) || [];
    return pool.filter((a) => a?.coverImage || a?.image).slice(0, 3);
  }, [spotlightData, allPopular]);

  const catalogCount = allPopular.length || featured.length;

  return (
    <div className="space-y-10 md:space-y-14">
      {/* ── Cinematic Hero ── */}
      <section className="relative">
        <Reveal>
          <div className="relative glass-panel rounded-3xl overflow-hidden">
            {/* Inner glow orbs */}
            <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-violet-600/20 blur-[100px] pointer-events-none" aria-hidden="true" />
            <div className="absolute -bottom-32 -right-16 w-[28rem] h-[28rem] rounded-full bg-fuchsia-600/15 blur-[110px] pointer-events-none" aria-hidden="true" />

            <div className="relative flex flex-col lg:flex-row items-start lg:items-center gap-8 lg:gap-12 p-6 sm:p-10 lg:p-14">
              {/* Copy */}
              <div className="flex-1 min-w-0 space-y-6">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-pill text-xs font-medium text-[var(--color-primary-accent)]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Streaming now
                  <span className="live-dot ml-1" aria-hidden="true" />
                </span>

                <h1 className="text-display-xl text-[var(--color-global-text)]">
                  Stream anime,
                  <br />
                  <span className="text-shimmer">the KIZORA way.</span>
                </h1>

                <p className="text-lead max-w-xl">
                  High-quality streaming with episode tracking, personalized recommendations and an
                  immersive viewing experience tuned for every screen.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link
                    to="/search"
                    className="group inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-semibold shadow-glow hover:brightness-110 hover:-translate-y-0.5 transition-all active:scale-95"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    Start Watching
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/schedule"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl glass-pill text-[var(--color-global-text)] font-medium hover:border-[var(--color-primary-accent-tr)] hover:text-[var(--color-primary-accent)] transition-colors"
                  >
                    <MonitorPlay className="w-4 h-4" aria-hidden="true" />
                    Airing Schedule
                  </Link>
                </div>

                {/* Live stats strip */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[var(--color-global-text-dim)]">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                    <strong className="text-[var(--color-global-text)] tabular-nums">{catalogCount > 0 ? `${catalogCount}+` : '—'}</strong>
                    titles live
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-300 fill-current" aria-hidden="true" />
                    HD · Sub & Dub
                  </span>
                  <LiveClock className="hidden sm:flex" />
                </div>
              </div>

              {/* Floating poster collage */}
              <div className="relative hidden sm:block w-64 md:w-80 flex-shrink-0 self-center" aria-hidden="true">
                <div className="absolute inset-8 rounded-full bg-violet-500/25 blur-[70px]" />
                <div className="relative h-80 md:h-96">
                  {heroArt.map((anime, i) => (
                    <div
                      key={anime.id || i}
                      className={`absolute w-32 md:w-40 aspect-[2/3] rounded-2xl overflow-hidden border border-white/10 shadow-2xl`}
                      style={{
                        left: `${i * 30}%`,
                        top: `${i * 14}%`,
                        zIndex: 3 - i,
                        animation: `float-y ${6.5 + i * 1.7}s ease-in-out ${i * 0.8}s infinite`,
                      }}
                    >
                      <img
                        src={anime.coverImage || anime.image}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="eager"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    </div>
                  ))}
                  {heroArt.length === 0 && (
                    <div className="absolute right-6 top-6 w-40 aspect-[2/3] rounded-2xl bg-gradient-to-br from-violet-600/40 to-indigo-600/30 border border-white/10" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── Genre Marquee Ticker (real-time feel, pauses on hover) ── */}
      <Reveal delay={100}>
        <div className="marquee-mask overflow-hidden rounded-full glass-pill py-2.5" aria-hidden="true">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-center gap-8 pr-8">
                {TICKER_GENRES.map((genre) => (
                  <span key={`${copy}-${genre}`} className="flex items-center gap-8 whitespace-nowrap text-sm text-[var(--color-global-text-muted)]">
                    {genre}
                    <span className="w-1 h-1 rounded-full bg-[var(--color-primary-accent)]/60" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* ── Continue Watching (horizontal rail) ── */}
      <section id="continue-section">
        <SectionHeader title="Continue Watching" />
        {loading ? (
          <GridSkeleton count={6} />
        ) : continueWatching.length > 0 ? (
          <div className="rail -mx-4 px-4 md:mx-0 md:px-0">
            {continueWatching.map((anime, index) => (
              <Reveal key={anime.id || index} delay={index * 60} className="w-[150px] sm:w-[170px] md:w-[190px]">
                <AnimeCard anime={anime} className="group" />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-12 text-center text-[var(--color-global-text-muted)]">
            <p className="text-lg">No continue watching yet. Start watching an anime to see it here.</p>
          </div>
        )}
      </section>

      {/* ── Featured ── */}
      <section id="featured-section">
        <SectionHeader
          title="Featured"
          icon={Flame}
          action={<Link to="/search" className="text-sm text-[var(--color-primary-accent)] hover:underline underline-offset-4">View all</Link>}
        />
        {loading ? (
          <GridSkeleton count={8} />
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {featured.map((anime, index) => (
              <Reveal key={anime.id || index} delay={index * 70}>
                <AnimeCard anime={anime} className="group" variant="hero" />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-12 text-center text-[var(--color-global-text-muted)]">
            <p className="text-lg">No featured anime available.</p>
          </div>
        )}
      </section>

      {/* ── Popular ── */}
      <section id="popular-section">
        <SectionHeader
          title="Popular"
          icon={Star}
          action={<Link to="/search" className="text-sm text-[var(--color-primary-accent)] hover:underline underline-offset-4">View all</Link>}
        />
        {loading ? (
          <GridSkeleton count={12} />
        ) : popular.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {popular.map((anime, index) => (
              <Reveal key={anime.id || index} delay={(index % 6) * 60}>
                <AnimeCard anime={anime} className="group" />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-12 text-center text-[var(--color-global-text-muted)]">
            <p className="text-lg">No popular anime available.</p>
          </div>
        )}
      </section>

      {error && (
        <div className="glass-panel rounded-3xl p-6 text-center text-red-300 border border-red-500/20">
          <p>Error loading content: {error.message}</p>
        </div>
      )}
    </div>
  );
}

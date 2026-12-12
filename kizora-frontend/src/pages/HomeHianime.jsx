import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Search, Play, Film, Star, ArrowRight, User } from 'lucide-react';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Reveal } from '../components/common/Reveal';
import { GridSkeleton } from '../components/common/Skeleton';
import { useAnime } from '../hooks/useAnime';
import { KizoraNavbar } from './HomeHianimeNavbar';

// Top searches - typical trending anime
const TOP_SEARCHES = [
  { id: 'solo-leveling-2', title: 'Solo Leveling Season 2: Arise from the Shadow', slug: 'solo-leveling-season-2-arise-from-the-shadow' },
  { id: 'one-piece', title: 'One Piece', slug: 'one-piece' },
  { id: 'sakamoto-days', title: 'Sakamoto Days', slug: 'sakamoto-days' },
  { id: 'naruto-shippuden', title: 'Naruto: Shippuden', slug: 'naruto-shippuden' },
  { id: 'solo-leveling-1', title: 'Solo Leveling', slug: 'solo-leveling' },
  { id: 'blue-lock-2', title: 'Blue Lock Season 2', slug: 'blue-lock-season-2' },
  { id: 'bleach', title: 'Bleach', slug: 'bleach' },
  { id: 'shangri-la', title: 'Shangri-La Frontier Season 2', slug: 'shangri-la-frontier-season-2' },
  { id: 'dandadan', title: 'Dandadan', slug: 'dandadan' },
  { id: 'greatest-alchemist', title: 'Possibly the Greatest Alchemist of All Time', slug: 'possibly-the-greatest-alchemist-of-all-time' },
];

export function HomeHianime() {
  const { anime: trendingData, loading } = useAnime('/trending');
  const { anime: recentData } = useAnime('/recent');

  // Use real data or fallback
  const trending = React.useMemo(() => {
    return Array.isArray(trendingData) ? trendingData.slice(0, 10) : [];
  }, [trendingData]);

  const recent = React.useMemo(() => {
    return Array.isArray(recentData) ? recentData.slice(0, 12) : [];
  }, [recentData]);

  const catalogCount = trending.length + recent.length;

  return (
    <div className="min-h-screen bg-[var(--color-global-primary-bg)] text-[var(--color-global-text)]">
      {/* Header with hamburger menu and search - hidden on mobile */}
      <header className="hidden lg:block">
        <KizoraNavbar />
      </header>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-[var(--z-index-navbar)]">
        <div className="flex items-center justify-between px-4 py-3 glass-panel shadow-sm">
          <button
            className="flex items-center gap-2 rounded-full px-3 py-1.5 glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5" />
            <span className="text-sm font-medium">Menu</span>
          </button>
          <Link to="/search" className="rounded-full px-4 py-1.5 glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors">
            <Search className="w-5 h-5" aria-hidden="true" />
          </Link>
          <Link to="/profile" className="rounded-full p-1.5 glass-pill text-[var(--color-global-text)] hover:text-[var(--color-primary-accent)] transition-colors">
            <User className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <main className="pt-16 lg:pt-0">
        {/* Hero Section - matches hianimez.org layout */}
        <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
          {/* Background image with gradient overlay */}
          <div className="absolute inset-0 z-0">
            <img
              src="https://hianimez.org/images/home_image.webp"
              alt="Anime streaming background"
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-global-primary-bg)]/90 via-[var(--color-global-primary-bg)]/70 to-transparent" />
          </div>

          {/* Content overlay */}
          <div className="relative z-10 w-full max-w-4xl mx-auto px-4 text-center">
            {/* Logo */}
            <div className="mb-12">
              <img
                src="https://hianimez.org/images/logo.png"
                alt="HiAnime"
                className="h-20 md:h-24 w-auto mx-auto drop-shadow-lg"
              />
            </div>

            {/* Search Form */}
            <form action="/filter" className="mb-10">
              <div className="relative max-w-2xl mx-auto">
                <input
                  type="text"
                  name="keyword"
                  placeholder="Search anime episodes..."
                  className="w-full px-6 py-4 rounded-full border-2 border-[var(--color-global-border-color)] bg-[var(--color-global-primary-bg)]/90 text-[var(--color-global-text)] text-lg placeholder:text-[var(--color-global-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-accent)] focus:border-transparent shadow-lg"
                  aria-label="Search anime"
                />
                <button
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 px-5 py-2 rounded-full bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-semibold hover:brightness-110 transition-all shadow-glow"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>

            {/* Explore Library Button */}
            <Link
              to="/search"
              className="group inline-flex items-center gap-3 px-8 py-4 rounded-full bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-bold text-lg shadow-glow hover:brightness-110 hover:-translate-y-0.5 transition-all active:scale-95"
            >
              Explore Library
              <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>

            {/* Stats */}
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6 text-sm text-[var(--color-global-text-dim)]">
              <span className="flex items-center gap-2">
                <Film className="w-4 h-4 text-[var(--color-primary-accent)]" />
                {catalogCount > 0 ? `${catalogCount}+` : '—'} Titles Live
              </span>
              <span className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[var(--color-primary-accent)] fill-current" />
                HD · Sub & Dub
              </span>
            </div>

            {/* Description */}
            <p className="mt-8 max-w-2xl mx-auto text-md text-[var(--color-global-text-muted)] leading-relaxed">
              Welcome to <strong>HiAnime</strong>, the premier site for free online anime streaming. 
              Whether you are a casual viewer or a die-hard anime fan, <strong>HiAnime</strong> provides 
              an unmatched library of high-quality anime titles. From classic series to the latest trending 
              releases, our platform makes sure you never miss out on the anime content you love.
            </p>
          </div>
        </section>

        {/* Top Searches Marquee */}
        <section className="py-8 lg:py-12">
          <h3 className="text-display-sm text-[var(--color-global-text)] mb-6">Top Searches:</h3>
          <div className="overflow-x-auto">
            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              {TOP_SEARCHES.map((item, i) => (
                <Link
                  key={item.id}
                  to={`/watch/${item.slug}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-pill text-sm text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] hover:bg-white/10 transition-colors"
                >
                  {item.title}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Updates Section */}
        <section className="py-8 lg:py-12">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-display-md flex items-center gap-3">
                <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] rounded-full shadow-glow" />
                Latest Updates
              </h2>
              <Link to="/recent" className="text-sm text-[var(--color-primary-accent)] hover:underline underline-offset-4">
                View All
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {[...Array(12)].map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-[var(--color-global-card)]/50 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : recent.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {recent.map((anime, index) => (
                  <Reveal key={anime.id} delay={index * 50}>
                    <Link to={`/watch/${anime.slug || anime.id}`}>
                      <div className="group relative aspect-[2/3] rounded-xl overflow-hidden border border-white/[.06] bg-[var(--color-global-card)]/85 backdrop-blur-md hover:border-[var(--color-primary-accent-tr)] hover:shadow-glow transition-all">
                        <img
                          src={anime.coverImage || anime.image}
                          alt={anime.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
                        <div className="absolute bottom-2 left-2 px-2 py-0.5 text-xs font-bold uppercase tracking-wide rounded-full bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)]">
                          Episode {anime.episode || 'NEW'}
                        </div>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-12 text-center text-[var(--color-global-text-muted)]">
                <p className="text-lg">No recent updates available.</p>
              </div>
            )}
          </div>
        </section>

        {/* Trending Section */}
        <section className="py-8 lg:py-12">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-display-md flex items-center gap-3">
                <span className="w-1 h-7 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] rounded-full shadow-glow" />
                Trending Now
              </h2>
              <Link to="/trending" className="text-sm text-[var(--color-primary-accent)] hover:underline underline-offset-4">
                View All
              </Link>
            </div>

            {loading ? (
              <GridSkeleton count={10} />
            ) : trending.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {trending.map((anime, index) => (
                  <Reveal key={anime.id || index} delay={index * 50}>
                    <AnimeCard anime={anime} variant={index === 0 ? "hero" : "normal"} />
                  </Reveal>
                ))}
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-12 text-center text-[var(--color-global-text-muted)]">
                <p className="text-lg">No trending anime available.</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
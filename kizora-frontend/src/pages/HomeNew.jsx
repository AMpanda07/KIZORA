import React, { useState, useEffect, useCallback } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Home, Search, Calendar, Bookmark, User,
  ChevronLeft, ChevronRight, Film, RefreshCw, Users
} from 'lucide-react';
import {
  fetchPopular, fetchTrendingAnime, fetchRecent, fetchGenres,
  fetchRecommendations
} from '../services/api';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Skeleton } from '../components/common/Skeleton';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { BottomNav } from '../components/Navigation/BottomNav';
import { GenrePill } from '../components/domain/GenrePill';
import { useSettings } from '../hooks/useStorage';

// Hero section with carousel for featured anime
const HeroSection = ({ anime, loading, currentSlide, onSlideChange, onPrev, onNext }) => {
  if (loading) {
    return (
      <div className="relative h-80 sm:h-96 mb-6 rounded-2xl overflow-hidden shadow-2xl bg-[var(--global-card)]/30 border border-[var(--global-border-color)]">
        <div className="flex items-center justify-center h-full">
          <Skeleton className="w-64 h-64 rounded-full" />
        </div>
      </div>
    );
  }

  if (!anime || anime.length === 0) {
    return (
      <div className="relative h-80 sm:h-96 mb-6 rounded-2xl overflow-hidden shadow-2xl bg-[var(--global-card)]/30 border border-[var(--global-border-color)] flex items-center justify-center">
        <p className="text-[var(--global-text-muted)]">No featured content available</p>
      </div>
    );
  }

  const current = anime[currentSlide];

  return (
    <div className="relative h-80 sm:h-96 mb-6 rounded-2xl overflow-hidden shadow-2xl">
      <img
        src={current.bannerImage || current.coverImage}
        alt={current.title}
        className="w-full h-full object-cover transition-all duration-500"
        style={{ filter: 'brightness(0.6)' }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--global-primary-bg)] via-[var(--global-primary-bg)]/70 to-transparent" />

      {/* Navigation buttons */}
      {anime.length > 1 && (
        <>
          <button
            onClick={() => onPrev()}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>

          <button
            onClick={() => onNext()}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </button>

          {/* Slide indicators */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-2">
            {anime.map((_, i) => (
              <button
                key={i}
                onClick={() => onSlideChange(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === currentSlide ? 'bg-white w-4' : 'bg-white/40 hover:bg-white/60'
                }`}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}

      {/* Hero content */}
      <div className="absolute bottom-6 left-6 z-20 max-w-xs">
        <h2 className="text-2xl font-bold text-white mb-2 line-clamp-2">
          {current.title}
        </h2>
        <p className="text-[var(--global-text-muted)] text-sm mb-3 line-clamp-2">
          {current.synopsis || current.description || 'No description available'}
        </p>
        <Link
          to={`/anime/${current._id || current.malId || current.id}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[var(--primary-accent)] to-[var(--primary-accent-dk)] text-white font-medium hover:brightness-110 transition-all"
        >
          Watch Now
        </Link>
      </div>
    </div>
  );
};

// Section header with "View All" link
const SectionHeader = ({ title, viewAllTo, viewAllLabel }) => (
  <div className="flex justify-between items-center mb-4">
    <h2 className="text-xl font-bold text-[var(--global-text)]">
      {title}
    </h2>
    {viewAllTo && viewAllLabel && (
      <Link to={viewAllTo} className="text-[var(--primary-accent)] hover:underline text-sm font-medium">
        {viewAllLabel}
      </Link>
    )}
  </div>
);

// Anime row with horizontal scroll
const AnimeRow = ({ items, loading, animeId }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-6 gap-3">
    {loading ? (
      Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="aspect-[2/3] bg-[var(--global-card)]/30 rounded-xl overflow-hidden" />
      ))
    ) : (
      items.map(item => (
        <Link key={item._id || item.malId || item.id} to={`/anime/${item._id || item.malId || item.id}`}>
          <AnimeCard anime={item} />
        </Link>
      ))
    )}
  </div>
);

// Main Home component
export const HomeNew = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [heroAnime, setHeroAnime] = useState([]);
  const [trendingData, setTrendingData] = useState([]);
  const [popularData, setPopularData] = useState([]);
  const [recentData, setRecentData] = useState([]);
  const [recommendsData, setRecommendsData] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState({
    hero: true,
    trending: true,
    popular: true,
    recent: true,
    recommends: true,
    genres: true,
  });

  const { settings } = useSettings();

  const slidePrev = () => setCurrentSlide(prev => (prev - 1 + heroAnime.length) % heroAnime.length);
  const slideNext = () => setCurrentSlide(prev => (prev + 1) % heroAnime.length);
  const handleSlideChange = (index) => setCurrentSlide(index);

  // Batch fetch all required data in parallel for performance
  useEffect(() => {
    const fetchData = async () => {
      setLoading({ hero: true, trending: true, popular: true, recent: true, recommends: true, genres: true });

      // Parallel requests using Promise.allSettled
      const [
        heroRes,
        trendingRes,
        popularRes,
        recentRes,
        recommendsRes,
        genreRes
      ] = await Promise.allSettled([
        fetchPopular(),
        fetchTrendingAnime(),
        fetchRecent(),
        fetchRecent(),
        fetchRecommendations('1'), // Demo recommendation
        fetchGenres(),
      ]);

      if (heroRes.status === 'fulfilled') setHeroAnime(heroRes.value.slice(0, 8));
      if (trendingRes.status === 'fulfilled') setTrendingData(trendingRes.value.slice(0, 12));
      if (popularRes.status === 'fulfilled') setPopularData(popularRes.value.slice(0, 12));
      if (recentRes.status === 'fulfilled') setRecentData(recentRes.value.slice(0, 12));
      if (recommendsRes.status === 'fulfilled') setRecommendsData(recommendsRes.value.slice(0, 12));
      if (genreRes.status === 'fulfilled') setGenres(Array.isArray(genreRes.value) ? genreRes.value : []);

      setLoading({ hero: false, trending: false, popular: false, recent: false, recommends: false, genres: false });
    };

    fetchData();
  }, [settings.theme]);

  // Auto-slide carousel every 5 seconds (respects reduceAnimations)
  useEffect(() => {
    if (!loading.hero && heroAnime.length > 1 && !settings.reduceAnimations) {
      const interval = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % heroAnime.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [loading.hero, heroAnime, settings.reduceAnimations]);

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="min-h-screen bg-[var(--global-primary-bg)] text-[var(--global-text)]">
      <KizoraNavbar />

      <div className="pb-20 lg:pb-0 pt-16">
        {/* Hero Carousel */}
        <HeroSection
          anime={heroAnime}
          loading={loading.hero}
          currentSlide={currentSlide}
          onSlideChange={handleSlideChange}
          onPrev={slidePrev}
          onNext={slideNext}
        />

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden absolute top-4 right-4 z-40 p-3 rounded-full bg-[var(--global-tertiary-bg)]/70 hover:bg-[var(--primary-accent-dk)]/30 border border-[var(--global-border-color)]"
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-[var(--global-primary-bg)]/95 z-50 lg:hidden p-4 overflow-y-auto">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-[var(--global-text)] hover:text-[var(--primary-accent)]"
              aria-label="Close menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <nav className="mt-16 space-y-2">
              {navItems.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors
                     ${isActive
                       ? 'bg-[var(--primary-accent-dk)]/30 text-[var(--global-text)]'
                       : 'text-[var(--global-text-muted)] hover:text-[var(--global-text)] hover:bg-[var(--global-card)]/30'}`
                  }
                >
                  <item.icon size={20} />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}

        {/* Content Sections */}
        <div className="space-y-8 px-4 lg:px-0">
          {/* Genres Section */}
          <section>
            <h2 className="text-2xl font-bold mb-4 text-[var(--global-text)]">Browse by Genre</h2>
            <div className="flex flex-wrap gap-2">
              {genres.length > 0 ? (
                genres.slice(0, 10).map(genre => (
                  <GenrePill key={genre} genre={genre} />
                ))
              ) : (
                ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Romance', 'Sci-Fi', 'Slice of Life'].map(g => (
                  <GenrePill key={g} genre={g} />
                ))
              )}
            </div>
          </section>

          {/* Trending Section */}
          <section>
            <SectionHeader
              title="Trending Now"
              viewAllTo="/search"
              viewAllLabel="View All"
            />
            <AnimeRow items={trendingData} loading={loading.trending} />
          </section>

          {/* Popular Section */}
          <section>
            <SectionHeader
              title="Most Popular"
              viewAllTo="/search"
              viewAllLabel="View All"
            />
            <AnimeRow items={popularData} loading={loading.popular} />
          </section>

          {/* Recently Added Section */}
          <section>
            <SectionHeader
              title="Recently Added"
              viewAllTo="/search"
              viewAllLabel="View All"
            />
            <AnimeRow items={recentData} loading={loading.recent} />
          </section>

          {/* Recommended Section */}
          <section>
            <SectionHeader
              title="You Might Like"
              viewAllTo="/search"
              viewAllLabel="View All"
            />
            <AnimeRow items={recommendsData} loading={loading.recommends} />
          </section>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};
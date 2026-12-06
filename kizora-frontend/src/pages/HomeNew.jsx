import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Home, Search, Calendar, Bookmark } from 'lucide-react';
import { fetchPopular, fetchTrendingAnime, fetchRecent, fetchGenres } from '../services/api';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Skeleton } from '../components/common/Skeleton';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { GenrePill } from '../components/domain/GenrePill';

// Hero section with carousel for featured anime
const HeroSection = ({ anime, loading, currentSlide, onSlideChange }) => {
  if (loading) {
    return (
      <div className="relative h-80 sm:h-96 mb-6 rounded-xl overflow-hidden shadow-2xl bg-kz-card">
        <div className="flex items-center justify-center h-full">
          <Skeleton className="w-64 h-64 rounded-full" />
        </div>
      </div>
    );
  }

  if (!anime || anime.length === 0) {
    return (
      <div className="relative h-80 sm:h-96 mb-6 rounded-xl overflow-hidden shadow-2xl bg-kz-card flex items-center justify-center">
        <p className="text-kz-muted">No content available</p>
      </div>
    );
  }

  const current = anime[currentSlide];
  return (
    <div className="relative h-80 sm:h-96 mb-6 rounded-xl overflow-hidden shadow-2xl">
      <img
        src={current.bannerImage || current.coverImage}
        alt={current.title}
        className="w-full h-full object-cover transition-all duration-500"
        style={{ filter: 'brightness(0.6)' }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-kz-bg via-kz-bg/70 to-transparent" />
      
      {anime.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          {anime.map((_, i) => (
            <button
              key={i}
              onClick={() => onSlideChange(i)}
              className={`w-2 h-2 rounded-full transition-all ${
                i === currentSlide ? 'bg-kz-primary w-4' : 'bg-white/40 hover:bg-white/60'
              }`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Section header with "View All" link
const SectionHeader = ({ title, viewAllTo, viewAllLabel }) => (
  <div className="flex justify-between items-center mb-4">
    <h2 className="text-xl font-bold text-kz-text">{title}</h2>
    {viewAllTo && viewAllLabel && (
      <Link to={viewAllTo} className="text-kz-primary hover:underline text-sm font-medium">
        {viewAllLabel}
      </Link>
    )}
  </div>
);

// Main Home component
export const HomeNew = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [heroAnime, setHeroAnime] = useState([]);
  const [trendingData, setTrendingData] = useState([]);
  const [recentData, setRecentData] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState({ hero: true, trending: true, recent: true, genres: true });

  // Batch fetch all required data in parallel for performance
  useEffect(() => {
    const fetchData = async () => {
      setLoading({ hero: true, trending: true, recent: true, genres: true });

      // Parallel requests using Promise.allSettled
      const [heroRes, trendingRes, recentRes, genreRes] = await Promise.allSettled([
        fetchPopular(),
        fetchTrendingAnime(),
        fetchRecent(),
        fetchGenres()
      ]);

      if (heroRes.status === 'fulfilled') setHeroAnime(heroRes.value.slice(0, 8));
      if (trendingRes.status === 'fulfilled') setTrendingData(trendingRes.value.slice(0, 12));
      if (recentRes.status === 'fulfilled') setRecentData(recentRes.value.slice(0, 12));
      if (genreRes.status === 'fulfilled') setGenres(Array.isArray(genreRes.value) ? genreRes.value : []);

      setLoading({ hero: false, trending: false, recent: false, genres: false });
    };

    fetchData();
  }, []);

  // Auto-slide carousel every 5 seconds
  useEffect(() => {
    if (!loading.hero && heroAnime.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % heroAnime.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [loading.hero, heroAnime]);

  const handleSlideChange = (index) => setCurrentSlide(index);

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
  ];

  return (
    <div className="min-h-screen bg-kz-bg text-kz-text">
      <KizoraNavbar />

      <div className="pb-20 lg:pb-0 pt-16">
        {/* Hero Carousel */}
        <HeroSection
          anime={heroAnime}
          loading={loading.hero}
          currentSlide={currentSlide}
          onSlideChange={handleSlideChange}
        />

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden absolute top-4 right-4 z-40 p-3 rounded-full bg-kz-surface/80 backdrop-blur border border-kz-border hover:text-kz-primary transition-colors"
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-kz-bg/95 backdrop-blur z-50 lg:hidden p-4 overflow-y-auto">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-kz-text hover:text-kz-primary"
              aria-label="Close menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <nav className="mt-16 space-y-2">
              {navItems.map(item => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors text-kz-muted hover:text-kz-text hover:bg-kz-card/50"
                >
                  <item.icon size={20} />
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        )}

        {/* Content Sections */}
        <div className="space-y-8 px-4 lg:px-0">
          {/* Genres Section */}
          <section>
            <h2 className="text-2xl font-bold mb-4 text-kz-text">Genres</h2>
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-6 gap-3">
              {loading.trending ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-kz-card rounded-xl overflow-hidden">
                    <Skeleton className="w-full h-full" />
                  </div>
                ))
              ) : (
                trendingData.map(item => (
                  <Link key={item._id || item.malId || item.id} to={`/anime/${item._id || item.malId || item.id}`}>
                    <AnimeCard anime={item} />
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* Recently Added Section */}
          <section>
            <SectionHeader
              title="Recently Added"
              viewAllTo="/search"
              viewAllLabel="View All"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-6 gap-3">
              {loading.recent ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-kz-card rounded-xl overflow-hidden">
                    <Skeleton className="w-full h-full" />
                  </div>
                ))
              ) : (
                recentData.map(item => (
                  <Link key={item._id || item.malId || item.id} to={`/anime/${item._id || item.malId || item.id}`}>
                    <AnimeCard anime={item} />
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-kz-surface/95 backdrop-blur border-t border-kz-border pb-safe z-20">
        <div className="flex justify-around items-center h-16">
          {navItems.map(item => (
            <Link
              key={item.to}
              to={item.to}
              className="flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors text-kz-muted hover:text-kz-text"
            >
              <item.icon size={20} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
};
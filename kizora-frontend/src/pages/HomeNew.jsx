import React, { useState, useEffect, useMemo } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Home, Play, Download, Menu, X, Search, Calendar, Bookmark, User,
  ChevronLeft, ChevronRight, Filter, RefreshCw
} from 'lucide-react';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Skeleton } from '../components/common/Skeleton';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { GenrePill } from '../components/domain/GenrePill';
import { fetchPopular, fetchTrendingAnime, fetchRecent, fetchGenres } from '../services/api';

// Hero section with carousel for featured anime
const HeroSection = ({ anime, loading, onSlideChange, currentSlide }) => {
  return (
    <div className="relative h-[280px] sm:h-[340px] md:h-[400px] lg:h-[500px] mb-6 sm:mb-8 overflow-hidden rounded-xl sm:rounded-2xl shadow-2xl">
      <div className="absolute inset-0">
        {loading ? (
          <div className="w-full h-full flex items-center justify-center bg-kz-card">
            <Skeleton className="w-64 h-64 rounded-full" />
          </div>
        ) : anime && anime.length > 0 ? (
          <img
            src={anime[currentSlide].bannerImage || anime[currentSlide].coverImage}
            alt={anime[currentSlide].title}
            className="w-full h-full object-cover transition-all duration-500"
            style={{
              filter: 'brightness(0.6)',
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-kz-card">
            <p className="text-kz-muted">No content available</p>
          </div>
        )}
      </div>

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-kz-bg via-kz-bg/70 to-transparent" />

      {/* Navigation dots */}
      {anime && anime.length > 1 && (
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

      {/* Left arrow */}
      {anime && anime.length > 1 && (
        <button
          onClick={() => onSlideChange((currentSlide - 1 + anime.length) % anime.length)}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 rounded-full p-2 transition-all"
          aria-label="Previous slide"
        >
          <ChevronLeft size={20} className="text-white" />
        </button>
      )}

      {/* Right arrow */}
      {anime && anime.length > 1 && (
        <button
          onClick={() => onSlideChange((currentSlide + 1) % anime.length)}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 rounded-full p-2 transition-all"
          aria-label="Next slide"
        >
          <ChevronRight size={20} className="text-white" />
        </button>
      )}
    </div>
  );
};

// Section header with "View All" link
const SectionHeader = ({ title, viewAllTo, viewAllLabel }) => {
  return (
    <div className="flex justify-between items-center mb-4 sm:mb-5">
      <h2 className="text-xl sm:text-2xl font-bold text-kz-text">{title}</h2>
      {viewAllTo && viewAllLabel && (
        <Link to={viewAllTo} className="text-kz-primary hover:underline text-sm font-medium">
          {viewAllLabel}
        </Link>
      )}
    </div>
  );
};

// Predefined fallback genres for dynamic loading
const FALLBACK_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror',
  'Isekai', 'Mecha', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life',
  'Sports', 'Supernatural', 'Thriller'
];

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

      // Batch requests using Promise.all for optimal performance
      const [heroRes, trendingRes, recentRes, genreRes] = await Promise.allSettled([
        fetchPopular(),
        fetchTrendingAnime(),
        fetchRecent(),
        fetchGenres()
      ]);

      // Process results with fallbacks
      if (heroRes.status === 'fulfilled') {
        setHeroAnime(heroRes.value.slice(0, 8));
      } else {
        console.warn('Failed to fetch hero data:', heroRes.reason);
      }

      if (trendingRes.status === 'fulfilled') {
        setTrendingData(trendingRes.value.slice(0, 12));
      } else {
        console.warn('Failed to fetch trending data:', trendingRes.reason);
      }

      if (recentRes.status === 'fulfilled') {
        setRecentData(recentRes.value.slice(0, 12));
      } else {
        console.warn('Failed to fetch recent data:', recentRes.reason);
      }

      if (genreRes.status === 'fulfilled') {
        setGenres(Array.isArray(genreRes.value) ? genreRes.value : FALLBACK_GENRES);
      } else {
        console.warn('Failed to fetch genres, using fallback');
        setGenres(FALLBACK_GENRES);
      }

      setLoading({ hero: false, trending: false, recent: false, genres: false });
    };

    fetchData();
  }, []);

  // Auto-slide carousel
  useEffect(() => {
    if (!loading.hero && heroAnime && heroAnime.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % heroAnime.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [loading.hero, heroAnime]);

  const handleSlideChange = (index) => {
    setCurrentSlide(index);
  };

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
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
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden absolute top-4 right-4 z-40 p-3 rounded-full bg-kz-surface/80 backdrop-blur border border-kz-border hover:text-kz-primary transition-colors"
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-kz-bg/95 backdrop-blur z-50 lg:hidden p-4 overflow-y-auto">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-kz-text hover:text-kz-primary"
              aria-label="Close menu"
            >
              <X size={24} />
            </button>
            <nav className="mt-16 space-y-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                      isActive
                        ? 'bg-kz-primary/20 text-kz-primary'
                        : 'text-kz-muted hover:text-kz-text hover:bg-kz-card/50'
                    }`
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
            <h2 className="text-2xl font-bold mb-4 text-kz-text">Genres</h2>
            <div className="flex flex-wrap gap-2">
              {genres.length > 0 ? (
                genres.slice(0, 10).map((genre) => (
                  <GenrePill key={genre} genre={genre} />
                ))
              ) : (
                <div className="flex gap-2">
                  {['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports'].map((g) => (
                    <GenrePill key={g} genre={g} />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Latest Releases / Trending Section */}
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
                trendingData.map((item) => (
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
                recentData.map((item) => (
                  <Link key={item._id || item.malId || item.id} to={`/anime/${item._id || item.malId || item.id}`}>
                    <AnimeCard anime={item} />
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* New Episodes Section */}
          <section>
            <SectionHeader
              title="New Episodes"
              viewAllTo="/schedule"
              viewAllLabel="View Schedule"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {loading.hero ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="aspect-[16/9] bg-kz-card rounded-xl overflow-hidden">
                    <Skeleton className="w-full h-full" />
                  </div>
                ))
              ) : (
                heroAnime.slice(0, 4).map((item, i) => (
                  <Link key={item._id || item.malId || i} to={`/anime/${item._id || item.malId || i}/watch/1`} className="group block aspect-[16/9] rounded-xl overflow-hidden">
                    <div className="relative">
                      <img
                        src={item.coverImage || item.bannerImage}
                        alt={item.title}
                        className="w-full h-full object-cover transition-all group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                        <div className="text-sm font-bold text-white">
                          {item.title}
                        </div>
                      </div>
                    </div>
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
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${
                  isActive ? 'text-kz-primary' : 'text-kz-muted hover:text-kz-text'
                }`
              }
            >
              <item.icon size={20} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};
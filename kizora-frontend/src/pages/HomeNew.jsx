import React, { useState, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Home, Play, Star, Download, Menu, X, Search, Calendar, Bookmark, User } from 'lucide-react';
import { useAnime } from '../hooks/useAnime';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Skeleton } from '../components/common/Skeleton';

export const HomeNew = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const { anime, loading, error } = useAnime('/provider/popular');
  
  // Auto-slide carousel
  useEffect(() => {
    if (!loading && anime && anime.length > 0) {
      const interval = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % anime.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [loading, anime]);

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/search', icon: Search, label: 'Search' },
    { to: '/schedule', icon: Calendar, label: 'Schedule' },
    { to: '/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="min-h-screen bg-kz-bg text-kz-text">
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

      <div className="pb-20 lg:pb-0">
        {/* Hero Carousel */}
        <div className="relative h-[300px] md:h-[400px] lg:h-[600px] mb-8 overflow-hidden rounded-2xl shadow-2xl">
          <div className="absolute inset-0">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center">
                <Skeleton className="w-64 h-64 rounded-full" />
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-full p-4 text-center">
                <p className="text-kz-muted mb-2">Unable to load featured content</p>
                <button 
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 rounded-full bg-kz-primary/20 text-kz-primary hover:bg-kz-primary/30 transition-colors"
                >
                  Try Again
                </button>
              </div>
            ) : anime && anime.length > 0 ? (
              <img
                src={anime[currentSlide].bannerImage || anime[currentSlide].coverImage}
                alt={anime[currentSlide].title}
                className="w-full h-full object-cover transition-all duration-500"
                style={{
                  filter: 'brightness(0.7)',
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-kz-card">
                <p className="text-kz-muted">No content available</p>
              </div>
            )}
          </div>

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-kz-bg via-kz-bg/70 to-transparent" />

          {/* Content Overlay */}
          {!loading && !error && anime && anime.length > 0 && (
            <>
              <div className="absolute bottom-8 left-8 max-w-md">
                <h2 className="text-3xl md:text-4xl font-bold mb-4 text-kz-text drop-shadow-lg">
                  {anime[currentSlide].title}
                </h2>
                <p className="text-kz-muted mb-4 drop-shadow-md">
                  {anime[currentSlide].synopsis?.substring(0, 120)}...
                </p>
                <div className="flex items-center gap-3">
                  <Link
                    to={`/anime/${anime[currentSlide]._id || anime[currentSlide].malId}/watch`}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-kz-primary to-kz-secondary text-white font-medium hover:brightness-110 transition-all active:scale-95"
                  >
                    <Play size={18} />
                    Watch Now
                  </Link>
                  <button className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 text-white font-medium hover:bg-white/20 transition-colors">
                    <Star size={18} />
                    Add to Watchlist
                  </button>
                </div>
                <div className="flex items-center gap-4 mt-3 text-sm text-kz-muted">
                  <span className="flex items-center gap-1">
                    <Star size={14} className="text-yellow-400" />
                    {anime[currentSlide].score || anime[currentSlide].rating || '8.5'}
                  </span>
                  <span>•</span>
                  <span>{anime[currentSlide].totalEpisodes || anime[currentSlide].episodes?.length || 24} Episodes</span>
                  <span>•</span>
                  <span>{anime[currentSlide].releaseYear || anime[currentSlide].year || 2024}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden absolute top-4 right-4 z-40 p-3 rounded-full bg-kz-surface/80 backdrop-blur border border-kz-border hover:text-kz-primary transition-colors"
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>

        {/* Content Sections */}
        <div className="space-y-12 px-4 lg:px-0">
          {/* Featured Section */}
          <section>
            <h2 className="text-2xl font-bold mb-6 text-kz-text">Featured Anime</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-6 gap-4">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-kz-card rounded-xl overflow-hidden">
                    <Skeleton className="w-full h-full" />
                  </div>
                ))
              ) : (
                anime?.slice(0, 6).map((item) => (
                  <AnimeCard key={item._id || item.malId} anime={item} />
                ))
              )}
            </div>
          </section>

          {/* Popular Section */}
          <section>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-kz-text">Popular This Week</h2>
              <NavLink to="/watchlist" className="text-kz-primary hover:underline text-sm font-medium">
                View All
              </NavLink>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-6 gap-4">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-kz-card rounded-xl overflow-hidden">
                    <Skeleton className="w-full h-full" />
                  </div>
                ))
              ) : (
                anime?.slice(6, 14).map((item) => (
                  <AnimeCard key={item._id || item.malId} anime={item} />
                ))
              )}
            </div>
          </section>

          {/* Recent Section */}
          <section>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-kz-text">Recently Added</h2>
              <Link to="/search" className="text-kz-primary hover:underline text-sm font-medium">
                Browse All
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-6 gap-4">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-kz-card rounded-xl overflow-hidden">
                    <Skeleton className="w-full h-full" />
                  </div>
                ))
              ) : (
                anime?.slice(14, 22).map((item) => (
                  <AnimeCard key={item._id || item.malId} anime={item} />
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
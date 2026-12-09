import React from 'react';
import { HeroSkeleton, GridSkeleton } from '../components/common/Skeleton';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { useAnime } from '../hooks/useAnime';

export function HomeNew() {
  const { anime: popularData, loading, error } = useAnime('/popular');
  const { anime: spotlightData } = useAnime('/spotlight');

  const featured = React.useMemo(() => {
    return Array.isArray(spotlightData) ? spotlightData.slice(0, 5) : [];
  }, [spotlightData]);

  const popular = React.useMemo(() => {
    return Array.isArray(popularData) ? popularData.slice(5, 11) : [];
  }, [popularData]);

  const allPopular = React.useMemo(() => {
    return Array.isArray(popularData) ? popularData : [];
  }, [popularData]);

  const continueWatching = React.useMemo(() => {
    return Array.isArray(popularData) ? popularData.slice(0, 3) : [];
  }, [popularData]);

  // KIZORA-branded hero background
  const heroStyle = {
    background: 'linear-gradient(135deg, #5b21b6 0%, #7c3aed 50%, #a855f7 100%)'
  };

  return (
    <div className="space-y-8">
      {/* KIZORA Hero Section - Hianimes Style */}
      <section className="relative mb-8">
        <div 
          className="absolute inset-0 rounded-3xl overflow-hidden"
          style={heroStyle}
        />
        <div className="relative glass p-6 md:p-10 rounded-3xl border border-[var(--color-global-border-color)] shadow-2xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                Stream Anime Like KIZORA
              </h1>
              <p className="text-lg text-gray-300 mb-6 max-w-2xl">
                High-quality streaming with episode tracking, personalized recommendations, 
                and KIZORA's unique viewing experience.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <button
                  onClick={() => document.getElementById('popular-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-6 py-3 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-medium hover:scale-105 transition-transform shadow-lg shadow-[var(--color-primary-accent)]/20"
                >
                  Browse Popular
                </button>
                <button
                  onClick={() => document.getElementById('featured-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-6 py-3 rounded-xl bg-purple-700/30 text-white font-medium border border-purple-600/50 hover:bg-purple-600/40 transition-colors"
                >
                  Browse Featured
                </button>
              </div>
            </div>
            <div className="hidden md:block w-48 h-48 bg-gradient-to-br from-purple-600/30 to-indigo-600/30 rounded-full flex-shrink-0" />
          </div>
        </div>
      </section>

      {/* KIZORA Logo Banner */}
      <div className="text-center py-8">
        <h2 className="text-6xl md:text-7xl font-bold bg-gradient-to-r from-purple-400 via-pink-500 to-red-500 bg-clip-text text-transparent">
          KIZORA
        </h2>
        <p className="text-gray-400 mt-2">Your anime streaming destination</p>
      </div>

      {/* Continue Watching Section */}
      <section id="continue-section">
        <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
          <div className="w-1 h-8 bg-[var(--color-primary-accent)] rounded-full" />
          Continue Watching
        </h2>
        {loading ? (
          <GridSkeleton count={6} />
        ) : continueWatching.length > 0 ? (
          <AnimeCardGrid animeList={continueWatching} />
        ) : (
          <div className="glass rounded-3xl p-12 text-center text-gray-400 border border-[var(--color-global-border-color)]">
            <p className="text-lg">No continue watching yet. Start watching an anime to see it here.</p>
          </div>
        )}
      </section>

      {/* Featured Section - KIZORA Style */}
      <section id="featured-section">
        <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
          <div className="w-1 h-8 bg-purple-400/70 rounded-full" />
          Featured
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <HeroSkeleton />
            <div className="hidden lg:block xl:grid-cols-2 gap-6">
              <GridSkeleton count={2} />
            </div>
          </div>
        ) : featured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {featured.map((anime) => (
              <div key={anime.id} className="group">
                <AnimeCardGrid animeList={[anime]} />
              </div>
            ))}
          </div>
        ) : (
          <div className="glass rounded-3xl p-12 text-center text-gray-400 border border-[var(--color-global-border-color)]">
            <p className="text-lg">No featured anime available.</p>
          </div>
        )}
      </section>

      {/* Popular Section - KIZORA Style */}
      <section id="popular-section">
        <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
          <div className="w-1 h-8 bg-[var(--color-primary-accent)] rounded-full" />
          Popular
        </h2>
        {loading ? (
          <GridSkeleton count={6} />
        ) : popular.length > 0 ? (
          <AnimeCardGrid animeList={popular} />
        ) : (
          <div className="glass rounded-3xl p-12 text-center text-gray-400 border border-[var(--color-global-border-color)]">
            <p className="text-lg">No popular anime available.</p>
          </div>
        )}
      </section>

      {error && (
        <div className="glass rounded-3xl p-6 text-center text-red-400 border border-red-500/30">
          <p>Error loading content: {error.message}</p>
        </div>
      )}
    </div>
  );
}
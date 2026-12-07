import React from 'react';
import { HeroSkeleton, GridSkeleton } from '../components/common/Skeleton';
import { AnimeCardGrid } from '../components/domain/AnimeCard';

// API URL - use relative path for proxy
const API_BASE = '/api/provider';

export function HomeNew() {
  const [anime, setAnime] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [featured, setFeatured] = React.useState([]);
  const [popular, setPopular] = React.useState([]);
  const [continueWatching, setContinueWatching] = React.useState([]);

  React.useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch spotlight (featured) and popular anime
        const [spotlightRes, popularRes] = await Promise.all([
          fetch(`${API_BASE}/spotlight`),
          fetch(`${API_BASE}/popular`)
        ]);
        const spotlightData = await spotlightRes.json();
        const popularData = await popularRes.json();

        setFeatured(Array.isArray(spotlightData) ? spotlightData.slice(0, 5) : []);
        setPopular(Array.isArray(popularData) ? popularData.slice(5, 11) : []);
        setAnime(Array.isArray(popularData) ? popularData : []);

        // Simulate continue watching (would come from user data)
        setContinueWatching(Array.isArray(popularData) ? popularData.slice(0, 3) : []);
      } catch (err) {
        console.error('Failed to fetch anime:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero Section with Glass Background */}
      <section className="relative mb-8">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/40 via-purple-800/20 to-transparent rounded-3xl" />
        <div className="relative glass p-6 md:p-10 rounded-3xl border border-[var(--color-global-border-color)] shadow-2xl">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Watch Your Favorite Anime
          </h1>
          <p className="text-lg text-gray-300 mb-6 max-w-2xl">
            Stream anime in the highest quality with an advanced player, episode tracking, and personalized recommendations.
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
      </section>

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

      {/* Featured Section */}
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
            <div className="md:col-span-2 lg:col-span-1">
              <AnimeCardGrid animeList={featured} />
            </div>
          </div>
        ) : (
          <div className="glass rounded-3xl p-12 text-center text-gray-400 border border-[var(--color-global-border-color)]">
            <p className="text-lg">No featured anime available.</p>
          </div>
        )}
      </section>

      {/* Popular Section */}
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
    </div>
  );
}
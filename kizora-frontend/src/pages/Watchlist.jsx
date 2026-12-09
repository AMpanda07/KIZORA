import React from 'react';
import { Bookmark, Settings, User, LogOut, Bell, Shield, Heart } from 'lucide-react';
import { useAuth } from '../providers/AuthProvider';
import { useSettings } from '../providers/SettingsProvider';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { PageSpinner } from '../components/common/Spinner';

export function Watchlist() {
  const { user } = useAuth();
  const [watchlist, setWatchlist] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    // Load watchlist from local storage or API
    const loadWatchlist = async () => {
      setLoading(true);
      try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 500));
        const stored = localStorage.getItem('kizora-watchlist');
        if (stored) {
          setWatchlist(JSON.parse(stored));
        } else {
          setWatchlist([]);
        }
      } catch (err) {
        console.error('Failed to load watchlist:', err);
        setWatchlist([]);
      } finally {
        setLoading(false);
      }
    };
    loadWatchlist();
  }, []);

  return (
    <div className="space-y-8">
      {/* Loading State */}
      {loading ? (
        <PageSpinner message="Loading your watchlist..." />
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white flex items-center gap-3">
                <Bookmark className="w-8 h-8 text-purple-400" />
                <span>My Watchlist</span>
              </h1>
              <p className="text-gray-400 mt-1">Keep track of anime you want to watch</p>
            </div>
            <span className="text-lg px-3 py-1 rounded-full bg-purple-900/30 text-purple-300 border border-purple-700/50">
              {watchlist.length} items
            </span>
          </div>

          {/* Watchlist Content */}
          {watchlist.length > 0 ? (
            <div className="glass rounded-3xl border border-[var(--color-global-border-color)] p-4">
              <AnimeCardGrid animeList={watchlist} />
            </div>
          ) : (
            <div className="glass rounded-3xl border border-[var(--color-global-border-color)] p-8 md:p-12 text-center">
              <div className="w-20 h-20 bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <Bookmark className="w-10 h-10 text-purple-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-3">Your watchlist is empty</h2>
              <p className="text-gray-400 mb-6 max-w-md mx-auto">
                Bookmark your favorite anime to keep track of what you want to watch or continue later.
              </p>
              <button
                onClick={() => {/* Navigate to popular or search */}}
                className="px-6 py-3 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-medium hover:scale-105 transition-transform shadow-glow"
              >
                Browse Popular Anime
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
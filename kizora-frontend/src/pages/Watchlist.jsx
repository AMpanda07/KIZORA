import React from 'react';
import { Bookmark, Settings, User, LogOut, Bell, Shield, Heart } from 'lucide-react';
import { useAuth } from '../providers/AuthProvider';
import { useSettings } from '../providers/SettingsProvider';
import { AnimeCardGrid } from '../components/domain/AnimeCard';

export function Watchlist() {
  const { user } = useAuth();
  const [watchlist, setWatchlist] = React.useState([]);

  React.useEffect(() => {
    // Load watchlist from local storage or mock
    const stored = localStorage.getItem('kizora-watchlist');
    if (stored) {
      try {
        setWatchlist(JSON.parse(stored));
      } catch {
        setWatchlist([]);
      }
    } else {
      // Mock some items if empty
      setWatchlist([]);
    }
  }, []);

  return (
    <div className="space-y-8">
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
    </div>
  );
}
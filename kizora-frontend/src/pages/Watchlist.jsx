import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Compass } from 'lucide-react';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { PageSpinner } from '../components/common/Spinner';
import { Reveal } from '../components/common/Reveal';

export function Watchlist() {
  const [watchlist, setWatchlist] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    // Load watchlist from local storage or API
    const loadWatchlist = async () => {
      setLoading(true);
      try {
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 500));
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
          <Reveal>
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h1 className="text-display-lg flex items-center gap-3">
                  <span className="w-1 h-10 bg-gradient-to-b from-[var(--color-primary-accent)] to-fuchsia-400 rounded-full shadow-glow" aria-hidden="true" />
                  <Bookmark className="w-7 h-7 text-[var(--color-primary-accent)]" aria-hidden="true" />
                  <span>My Watchlist</span>
                </h1>
                <p className="text-lead mt-1">Keep track of anime you want to watch</p>
              </div>
              <span className="px-3 py-1.5 rounded-full glass-pill text-sm text-[var(--color-primary-accent)] font-medium tabular-nums">
                {watchlist.length} {watchlist.length === 1 ? 'item' : 'items'}
              </span>
            </div>
          </Reveal>

          {/* Watchlist Content */}
          {watchlist.length > 0 ? (
            <Reveal delay={100}>
              <div className="glass-panel rounded-3xl p-4">
                <AnimeCardGrid animeList={watchlist} />
              </div>
            </Reveal>
          ) : (
            <Reveal delay={100}>
              <div className="glass-panel rounded-3xl p-8 md:p-14 text-center">
                <div className="relative w-20 h-20 glass-pill rounded-full flex items-center justify-center mx-auto mb-6">
                  <Bookmark className="w-10 h-10 text-[var(--color-primary-accent)]" aria-hidden="true" />
                  <span className="absolute inset-0 rounded-full border border-[var(--color-primary-accent-tr)] animate-ping-slow" aria-hidden="true" />
                </div>
                <h2 className="text-display-md text-[var(--color-global-text)] mb-3">Your watchlist is empty</h2>
                <p className="text-lead mb-8 max-w-md mx-auto">
                  Bookmark your favorite anime to keep track of what you want to watch or continue later.
                </p>
                <Link
                  to="/search"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-semibold shadow-glow hover:brightness-110 hover:-translate-y-0.5 transition-all active:scale-95"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  Browse Popular Anime
                </Link>
              </div>
            </Reveal>
          )}
        </>
      )}
    </div>
  );
}

export default Watchlist;

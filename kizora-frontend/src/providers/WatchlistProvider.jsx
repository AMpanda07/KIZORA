import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const WatchlistContext = createContext(null);

const STORAGE_KEY = 'kizora-watchlist';

/** Normalize any anime object (catalog, schedule, details) into a storable entry. */
const normalize = (anime) => ({
  id: String(anime.id ?? anime.malId ?? anime._id ?? ''),
  title: anime.title || anime.title_english || anime.title_romaji || 'Unknown',
  coverImage: anime.coverImage || anime.image || '',
  genres: anime.genres || [],
  status: anime.status || '',
  episodes: anime.episodes || anime.totalEpisodes || null,
  score: anime.averageScore || anime.score || null,
  addedAt: Date.now(),
});

const load = () => {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export function WatchlistProvider({ children }) {
  const [watchlist, setWatchlist] = useState(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  const isWatchlisted = useCallback(
    (id) => watchlist.some((item) => item.id === String(id)),
    [watchlist]
  );

  const toggleWatchlist = useCallback((anime) => {
    const entry = normalize(anime);
    let added = false;
    setWatchlist((prev) => {
      const exists = prev.some((item) => item.id === entry.id);
      if (exists) {
        added = false;
        return prev.filter((item) => item.id !== entry.id);
      }
      added = true;
      return [entry, ...prev];
    });
    return added;
  }, []);

  const removeFromWatchlist = useCallback((id) => {
    setWatchlist((prev) => prev.filter((item) => item.id !== String(id)));
  }, []);

  const clearWatchlist = useCallback(() => setWatchlist([]), []);

  return (
    <WatchlistContext.Provider
      value={{ watchlist, isWatchlisted, toggleWatchlist, removeFromWatchlist, clearWatchlist }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (!context) {
    throw new Error('useWatchlist must be used within a WatchlistProvider');
  }
  return context;
}

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';
import { useAuth } from './AuthProvider';

const WatchlistContext = createContext(null);

export const WatchlistProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchLists = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch('/api/lists');
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchLists();
  }, [fetchLists]);

  const getItem = useCallback(
    (mediaType, mediaId) =>
      items.find((i) => i.mediaType === mediaType && String(i.mediaId) === String(mediaId)) || null,
    [items]
  );

  const upsertItem = useCallback(
    async (payload) => {
      const data = await apiFetch('/api/lists', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (data.item) {
        setItems((prev) => {
          const rest = prev.filter(
            (i) => !(i.mediaType === data.item.mediaType && String(i.mediaId) === String(data.item.mediaId))
          );
          return [data.item, ...rest];
        });
      }
      return data.item;
    },
    []
  );

  const removeItem = useCallback(async (mediaType, mediaId) => {
    await apiFetch(`/api/lists/${mediaType}/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
    });
    setItems((prev) =>
      prev.filter((i) => !(i.mediaType === mediaType && String(i.mediaId) === String(mediaId)))
    );
  }, []);

  return (
    <WatchlistContext.Provider value={{ items, loading, fetchLists, getItem, upsertItem, removeItem }}>
      {children}
    </WatchlistContext.Provider>
  );
};

export const useWatchlist = () => {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlist must be used within WatchlistProvider');
  return ctx;
};

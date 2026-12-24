import React from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://kizora-backend.vercel.app';

export function useAnime(endpoint, options = {}) {
  const [anime, setAnime] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const timeoutMs = options.timeout || 10000;

  React.useEffect(() => {
    if (!endpoint) {
      setAnime([]);
      setLoading(false);
      return undefined;
    }

    let isCancelled = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
          },
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (!isCancelled) {
          // Guard: backend may return a 200 with an error payload object
          if (data && typeof data === 'object' && !Array.isArray(data) && data.error) {
            throw new Error(data.message || data.error || 'API error');
          }
          setAnime(Array.isArray(data) ? data : (data ? [data] : []));
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err);
          setAnime([]);
        }
      } finally {
        clearTimeout(timeoutId);
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [endpoint, timeoutMs]);

  return { anime, loading, error };
}

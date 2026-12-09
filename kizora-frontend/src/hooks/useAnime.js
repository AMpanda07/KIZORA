import React from 'react';

const API_BASE = '/api/provider';

export function useAnime(endpoint, options = {}) {
  const [anime, setAnime] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    let isCancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), options.timeout || 10000);
        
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
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isCancelled = true;
    };
  }, [endpoint, options.timeout]);

  return { anime, loading, error };
}
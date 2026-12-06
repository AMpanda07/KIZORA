import { useState, useEffect } from 'react';
import { 
  fetchPopular, 
  fetchTrendingAnime, 
  fetchSpotlight, 
  fetchRecent,
  fetchGenres,
  fetchSearchResults 
} from '../services/api';

export const useAnime = (endpoint = 'popular', options = {}) => {
  const { immediate = true, onSuccess, onError } = options;
  const [anime, setAnime] = useState([]);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!immediate) return;

    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        let result = [];
        switch (endpoint) {
          case 'popular':
            result = await fetchPopular();
            break;
          case 'trending':
            result = await fetchTrendingAnime();
            break;
          case 'spotlight':
            result = await fetchSpotlight();
            break;
          case 'recent':
            result = await fetchRecent();
            break;
          default:
            result = await fetchPopular();
        }

        if (isMounted) {
          const normalizedResult = result || [];
          setAnime(normalizedResult);
          if (onSuccess) onSuccess(normalizedResult);
        }
      } catch (err) {
        if (isMounted) {
          const errorMsg = err.message || 'Failed to load anime';
          setError(errorMsg);
          if (onError) onError(errorMsg);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, [endpoint, immediate, onSuccess, onError]);

  // Function to refetch data
  const refetch = () => {
    setAnime([]);
    setLoading(true);
    setError(null);
    fetchData();
  };

  return { anime, loading, error, refetch };
};

export const useSearchAnime = (query, genre, type) => {
  const [anime, setAnime] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!query && !genre && !type) {
      setAnime([]);
      return;
    }

    let isMounted = true;
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await fetchSearchResults(query, genre, type);
        if (isMounted) {
          setAnime(result || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Search failed');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchData, 300);
    return () => { 
      isMounted = false; 
      clearTimeout(timer);
    };
  }, [query, genre, type]);

  return { anime, loading, error };
};

export const useGenres = () => {
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        setLoading(true);
        const result = await fetchGenres();
        if (isMounted) {
          setGenres(result || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to load genres');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, []);

  return { genres, loading, error };
};
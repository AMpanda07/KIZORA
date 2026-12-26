import React, { useEffect, useState } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import MediaCard from '../components/common/MediaCard';

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const urlQuery = searchParams.get('q') || '';
  const urlType = searchParams.get('type') || 'all';

  const [input, setInput] = useState(urlQuery);
  const [type, setType] = useState(urlType);
  const [anime, setAnime] = useState([]);
  const [movies, setMovies] = useState([]);
  const [tmdbConfigured, setTmdbConfigured] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setInput(urlQuery);
    setType(urlType);
  }, [urlQuery, urlType, location.search]);

  // Debounced search synced with URL
  useEffect(() => {
    const trimmed = input.trim();
    const timer = setTimeout(() => {
      const next = new URLSearchParams();
      if (trimmed) next.set('q', trimmed);
      if (type && type !== 'all') next.set('type', type);
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: true });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [input, type, searchParams, setSearchParams]);

  useEffect(() => {
    const trimmed = urlQuery.trim();
    if (!trimmed) {
      setAnime([]);
      setMovies([]);
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError('');

    apiFetch(`/api/discovery/search?q=${encodeURIComponent(trimmed)}&type=${encodeURIComponent(urlType)}`, {
      signal: controller.signal,
    })
      .then((d) => {
        setTmdbConfigured(d.tmdbConfigured !== false);
        setAnime(d.anime || []);
        setMovies(d.movies || []);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Search failed.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [urlQuery, urlType]);

  return (
    <div className="kz-container kz-main">
      <h1 className="kz-section-title" style={{ fontSize: '1.85rem', marginBottom: '16px' }}>
        Search Anime &amp; Movies
      </h1>

      <div className="kz-panel kz-filter-bar" style={{ gridTemplateColumns: '1fr 180px' }}>
        <input
          type="search"
          className="kz-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search anime (Jikan) and movies (TMDB)..."
          aria-label="Search anime and movies"
        />
        <select className="kz-select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Media type">
          <option value="all">All (Anime &amp; Movies)</option>
          <option value="anime">Anime Only</option>
          <option value="movie">Movies Only</option>
        </select>
      </div>

      {!tmdbConfigured && (urlType === 'all' || urlType === 'movie') && (
        <div className="kz-alert">
          Movie search requires <code>TMDB_API_KEY</code> on the backend. Anime search is active via Jikan.
        </div>
      )}
      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {!urlQuery.trim() ? (
        <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>
          Start typing above to search real anime and movie catalogs.
        </div>
      ) : loading ? (
        <div className="kz-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3' }} />
          ))}
        </div>
      ) : (
        <>
          {(urlType === 'all' || urlType === 'anime') && (
            <section className="kz-section">
              <h2 className="kz-section-title" style={{ marginBottom: '14px' }}>
                Anime Results ({anime.length})
              </h2>
              {anime.length === 0 ? (
                <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>No anime found.</div>
              ) : (
                <div className="kz-grid">
                  {anime.map((item) => (
                    <MediaCard key={`a-${item.id}`} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}

          {(urlType === 'all' || urlType === 'movie') && tmdbConfigured && (
            <section className="kz-section">
              <h2 className="kz-section-title" style={{ marginBottom: '14px' }}>
                Movie Results ({movies.length})
              </h2>
              {movies.length === 0 ? (
                <div className="kz-panel" style={{ color: 'var(--kz-text-muted)' }}>No movies found.</div>
              ) : (
                <div className="kz-grid">
                  {movies.map((item) => (
                    <MediaCard key={`m-${item.id}`} item={item} />
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default Search;
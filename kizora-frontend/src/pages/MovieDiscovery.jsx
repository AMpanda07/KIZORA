import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import MediaCard from '../components/common/MediaCard';

const LANGUAGES = [
  { value: '', label: 'All Languages' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: 'Japanese' },
  { value: 'hi', label: 'Hindi' },
  { value: 'ko', label: 'Korean' },
  { value: 'fr', label: 'French' },
  { value: 'es', label: 'Spanish' },
];

const MovieDiscovery = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [genres, setGenres] = useState([]);
  const [results, setResults] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [pagination, setPagination] = useState({ current_page: 1, has_next_page: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const q = searchParams.get('q') || '';
  const genre = searchParams.get('genre') || '';
  const year = searchParams.get('year') || '';
  const language = searchParams.get('language') || '';
  const maxRuntime = searchParams.get('max_runtime') || '';
  const minRating = searchParams.get('min_rating') || '';
  const sort = searchParams.get('sort') || 'popularity';
  const page = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(q);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/discovery/movies/genres', { signal: controller.signal })
      .then((d) => setGenres(d.genres || []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (genre) qs.set('genre', genre);
    if (year) qs.set('year', year);
    if (language) qs.set('language', language);
    if (maxRuntime) qs.set('max_runtime', maxRuntime);
    if (minRating) qs.set('min_rating', minRating);
    if (sort) qs.set('sort', sort);
    qs.set('page', String(page));

    apiFetch(`/api/discovery/movies?${qs.toString()}`, { signal: controller.signal })
      .then((d) => {
        setConfigured(d.configured !== false);
        setResults(d.results || []);
        setPagination(d.pagination || { current_page: page, has_next_page: false });
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Failed to load movies.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, genre, year, language, maxRuntime, minRating, sort, page]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div className="kz-container kz-main">
      <div className="kz-section-head">
        <h1 className="kz-section-title" style={{ fontSize: '1.85rem' }}>Discover Movies</h1>
      </div>

      <form
        className="kz-panel kz-filter-bar"
        onSubmit={(e) => {
          e.preventDefault();
          updateFilter('q', searchInput.trim());
        }}
      >
        <input
          type="text"
          className="kz-input"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search movie title..."
          aria-label="Search movies"
        />

        <select className="kz-select" value={genre} onChange={(e) => updateFilter('genre', e.target.value)} aria-label="Filter by genre">
          <option value="">All Genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <input
          type="number"
          className="kz-input"
          value={year}
          onChange={(e) => updateFilter('year', e.target.value)}
          placeholder="Year (e.g. 2025)"
          min="1920"
          max="2030"
          aria-label="Filter by year"
        />

        <select className="kz-select" value={language} onChange={(e) => updateFilter('language', e.target.value)} aria-label="Filter by language">
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>

        <select className="kz-select" value={maxRuntime} onChange={(e) => updateFilter('max_runtime', e.target.value)} aria-label="Maximum runtime">
          <option value="">Runtime: Any</option>
          <option value="90">Under 90 min</option>
          <option value="120">Under 120 min</option>
          <option value="150">Under 150 min</option>
        </select>

        <select className="kz-select" value={minRating} onChange={(e) => updateFilter('min_rating', e.target.value)} aria-label="Minimum rating">
          <option value="">Min Score: Any</option>
          <option value="8">8.0+</option>
          <option value="7">7.0+</option>
          <option value="6">6.0+</option>
        </select>

        <select className="kz-select" value={sort} onChange={(e) => updateFilter('sort', e.target.value)} aria-label="Sort by">
          <option value="popularity">Most Popular</option>
          <option value="rating">Highest Rated</option>
          <option value="newest">Newest</option>
        </select>

        <button type="submit" className="kz-btn kz-btn-primary">
          Apply
        </button>
      </form>

      {!configured && (
        <div className="kz-alert">
          TMDB movie discovery requires <code>TMDB_API_KEY</code> in <code>kizora-backend/.env</code>.
        </div>
      )}
      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {loading ? (
        <div className="kz-grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3' }} />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="kz-panel">No movies found.</div>
      ) : (
        <>
          <div className="kz-grid">
            {results.map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '28px' }}>
            <button
              type="button"
              className="kz-btn"
              disabled={page <= 1}
              onClick={() => updateFilter('page', String(page - 1))}
            >
              ← Previous
            </button>
            <span style={{ alignSelf: 'center', color: 'var(--kz-text-muted)' }}>Page {page}</span>
            <button
              type="button"
              className="kz-btn"
              disabled={!pagination.has_next_page}
              onClick={() => updateFilter('page', String(page + 1))}
            >
              Next →
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default MovieDiscovery;

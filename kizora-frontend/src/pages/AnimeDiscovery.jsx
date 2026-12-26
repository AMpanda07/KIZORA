import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import MediaCard from '../components/common/MediaCard';

const SEASONS = ['winter', 'spring', 'summer', 'fall'];
const FORMATS = ['tv', 'movie', 'ova', 'ona', 'special'];
const STATUSES = ['airing', 'complete', 'upcoming'];

const AnimeDiscovery = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [genres, setGenres] = useState([]);
  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, has_next_page: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const q = searchParams.get('q') || '';
  const genre = searchParams.get('genre') || '';
  const season = searchParams.get('season') || '';
  const year = searchParams.get('year') || '';
  const format = searchParams.get('format') || '';
  const status = searchParams.get('status') || '';
  const minRating = searchParams.get('min_rating') || '';
  const sort = searchParams.get('sort') || 'popularity';
  const page = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(q);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch('/api/discovery/anime/genres', { signal: controller.signal })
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
    if (season) qs.set('season', season);
    if (year) qs.set('year', year);
    if (format) qs.set('format', format);
    if (status) qs.set('status', status);
    if (minRating) qs.set('min_rating', minRating);
    if (sort) qs.set('sort', sort);
    qs.set('page', String(page));

    apiFetch(`/api/discovery/anime?${qs.toString()}`, { signal: controller.signal })
      .then((d) => {
        setResults(d.results || []);
        setPagination(d.pagination || { current_page: page, has_next_page: false });
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Failed to load anime.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, genre, season, year, format, status, minRating, sort, page]);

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
        <h1 className="kz-section-title" style={{ fontSize: '1.85rem' }}>Discover Anime</h1>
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
          placeholder="Search anime title..."
          aria-label="Search anime"
        />

        <select className="kz-select" value={genre} onChange={(e) => updateFilter('genre', e.target.value)} aria-label="Filter by genre">
          <option value="">All Genres</option>
          {genres.slice(0, 30).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <select className="kz-select" value={season} onChange={(e) => updateFilter('season', e.target.value)} aria-label="Filter by season">
          <option value="">Any Season</option>
          {SEASONS.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>

        <input
          type="number"
          className="kz-input"
          value={year}
          onChange={(e) => updateFilter('year', e.target.value)}
          placeholder="Year (e.g. 2025)"
          min="1960"
          max="2030"
          aria-label="Filter by year"
        />

        <select className="kz-select" value={format} onChange={(e) => updateFilter('format', e.target.value)} aria-label="Filter by format">
          <option value="">All Formats</option>
          {FORMATS.map((f) => (
            <option key={f} value={f}>
              {f.toUpperCase()}
            </option>
          ))}
        </select>

        <select className="kz-select" value={status} onChange={(e) => updateFilter('status', e.target.value)} aria-label="Filter by status">
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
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

      {error && <div className="kz-alert kz-alert-error">{error}</div>}

      {loading ? (
        <div className="kz-grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="kz-skeleton" style={{ aspectRatio: '2 / 3' }} />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="kz-panel">No anime matched those filters.</div>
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

export default AnimeDiscovery;

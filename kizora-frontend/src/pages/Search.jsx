import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { animeService } from '../services/animeService';
import { AnimeCard } from '../components/domain/AnimeCard';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { Search as SearchIcon, Filter, RefreshCw } from 'lucide-react';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { GenrePill } from '../components/domain/GenrePill';

export const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const selectedGenre = searchParams.get('genre') || '';
  const selectedType = searchParams.get('type') || '';

  const [results, setResults] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // AbortController ref for search cancellation
  const searchAbortRef = useRef(null);

  // Load genre options once (with AbortController for cleanup)
  useEffect(() => {
    const controller = new AbortController();
    const loadGenres = async () => {
      try {
        const genreList = await animeService.getGenres({ signal: controller.signal });
        setGenres(genreList || []);
      } catch (e) {
        if (e.name === 'AbortError') return;
        console.warn('Failed to load genre filters', e);
        // Fallback genres
        setGenres(['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Isekai', 'Mecha', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller']);
      }
    };
    loadGenres();
    return () => controller.abort();
  }, []);

  // Execute search whenever query, genre, or type changes
  // Debounced with AbortController for request cancellation
  useEffect(() => {
    // Abort previous search request
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    const controller = new AbortController();
    searchAbortRef.current = controller;

    const fetchResults = async () => {
      // Don't search if all filters are empty (showing genre pills instead)
      if (!query && !selectedGenre && !selectedType) {
        setLoading(false);
        setResults([]);
        setError(null);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await animeService.searchAnime(query, selectedGenre, selectedType, {
          signal: controller.signal
        });
        setResults(data || []);
      } catch (err) {
        if (err.name === 'AbortError' || err.name === 'CanceledError') {
          return;
        }
        setError(err.message || 'Failed to search anime.');
      } finally {
        setLoading(false);
      }
    };

    // 300ms debounce
    const timeoutId = setTimeout(() => {
      fetchResults();
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
      searchAbortRef.current = null;
    };
  }, [query, selectedGenre, selectedType]);

  const handleGenreChange = (e) => {
    const genre = e.target.value;
    const newParams = new URLSearchParams(searchParams);
    if (genre) newParams.set('genre', genre);
    else newParams.delete('genre');
    setSearchParams(newParams);
  };

  const handleTypeChange = (e) => {
    const type = e.target.value;
    const newParams = new URLSearchParams(searchParams);
    if (type) newParams.set('type', type);
    else newParams.delete('type');
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-kz-bg text-kz-text">
      <KizoraNavbar />

      <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
        <div className="space-y-6">
          {/* Search Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-kz-border/50 pb-5 px-4 lg:px-0">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                <SearchIcon className="text-kz-primary" size={28} />
                {query ? `Results for "${query}"` : selectedGenre ? `Genre: ${selectedGenre}` : 'Explore Catalog'}
              </h1>
              <p className="text-sm text-kz-muted mt-1">
                {results.length > 0 
                  ? `${results.length} title${results.length !== 1 ? 's' : ''} found`
                  : 'No results found'
                }
              </p>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-kz-surface border border-kz-border rounded px-3 py-1.5 text-sm">
                <Filter size={16} className="text-kz-muted" />
                <label htmlFor="genre-filter" className="sr-only">Filter by genre</label>
                <select
                  id="genre-filter"
                  value={selectedGenre}
                  onChange={handleGenreChange}
                  className="bg-transparent text-kz-text focus:outline-none cursor-pointer"
                >
                  <option value="" className="bg-kz-surface">All Genres</option>
                  {genres.map((g) => (
                    <option key={g} value={g} className="bg-kz-surface">
                      {typeof g === 'object' ? g.name : g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 bg-kz-surface border border-kz-border rounded px-3 py-1.5 text-sm">
                <label htmlFor="type-filter" className="sr-only">Filter by type</label>
                <select
                  id="type-filter"
                  value={selectedType}
                  onChange={handleTypeChange}
                  className="bg-transparent text-kz-text focus:outline-none cursor-pointer"
                >
                  <option value="" className="bg-kz-surface">All Formats</option>
                  <option value="tv" className="bg-kz-surface">TV Series</option>
                  <option value="movie" className="bg-kz-surface">Movie</option>
                  <option value="ova" className="bg-kz-surface">OVA</option>
                  <option value="special" className="bg-kz-surface">Special</option>
                  <option value="ona" className="bg-kz-surface">ONA</option>
                  <option value="music" className="bg-kz-surface">Music Video</option>
                </select>
              </div>

              {(query || selectedGenre || selectedType) && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1.5 text-xs text-kz-muted hover:text-kz-primary transition-colors px-2 py-1.5 rounded"
                >
                  <RefreshCw size={14} /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Active Filters Display */}
          {(selectedGenre || selectedType) && (
            <div className="flex flex-wrap gap-2 px-4 lg:px-0">
              {selectedGenre && (
                <span className="px-2 py-1 text-xs bg-kz-primary/20 text-kz-primary rounded">
                  Genre: {selectedGenre}
                </span>
              )}
              {selectedType && (
                <span className="px-2 py-1 text-xs bg-kz-secondary/20 text-kz-secondary rounded">
                  Type: {selectedType}
                </span>
              )}
            </div>
          )}

          {/* Genre Pills */}
          {!query && !selectedGenre && (
            <div className="px-4 lg:px-0">
              <div className="flex flex-wrap gap-2">
                {genres.slice(0, 12).map((g) => (
                  <GenrePill key={g} genre={g} />
                ))}
              </div>
            </div>
          )}

          {/* Results Grid */}
          {error ? (
            <div className="px-4 lg:px-0">
              <EmptyState
                title="Search Error"
                description={error}
              />
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 px-4 lg:px-0">
              {Array(20).fill(0).map((_, i) => (
                <div key={i} className="aspect-[2/3] bg-kz-card rounded-lg overflow-hidden">
                  <Skeleton className="w-full h-full" />
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 lg:px-0">
              <EmptyState
                title="No anime found"
                description={query ? `No match found for "${query}". Try adjusting filters or search keywords.` : 'No titles available.'}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 px-4 lg:px-0">
              {results.map(anime => (
                <AnimeCard key={anime._id || anime.malId || anime.id} anime={anime} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
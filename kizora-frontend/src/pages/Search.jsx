import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { DropSearch } from '../components/navigation/DropSearch';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { GridSkeleton } from '../components/common/Skeleton';

export function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const fetchResults = async () => {
      setIsLoading(true);
      try {
        const apiUrl = '/api/provider';
        const response = await fetch(`${apiUrl}/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        setResults(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Search failed:', err);
          setResults([]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();
    return () => controller.abort();
  }, [query]);

  return (
    <div className="space-y-8">
      {/* Hero Search Section */}
      <div className="text-center space-y-6">
        <h1 className="text-4xl md:text-5xl font-bold text-white">
          Find Your Anime
        </h1>
        <p className="text-lg text-gray-400 max-w-2xl mx-auto">
          Search through thousands of anime titles, genres, and keywords to discover your next favorite series.
        </p>
        <div className="max-w-2xl mx-auto">
          <DropSearch
            placeholder="Search anime title, genre, or character..."
            autoFocus={true}
            className="w-full"
          />
        </div>
      </div>

      {/* Results Section */}
      {isLoading ? (
        <div className="glass rounded-3xl p-6 border border-[var(--color-global-border-color)]">
          <GridSkeleton count={12} />
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-gray-400">Found {results.length} results for &quot;<span className="text-[var(--color-primary-accent)]">{query}</span>&quot;</p>
            <button
              onClick={() => navigator.clipboard.writeText(query)}
              className="px-3 py-1.5 rounded-lg bg-purple-900/30 text-gray-300 hover:text-white text-sm transition-colors border border-purple-700/50"
              title="Copy search query"
            >
              Copy Query
            </button>
          </div>
          <AnimeCardGrid animeList={results} />
        </div>
      ) : query ? (
        <div className="glass rounded-3xl p-12 text-center border border-[var(--color-global-border-color)]">
          <div className="w-16 h-16 bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <SearchIcon className="w-8 h-8 text-purple-400" />
          </div>
          <p className="text-xl text-gray-400 mb-2">No results found for &quot;{query}&quot;</p>
          <p className="text-gray-500">Try searching for a different title or genre</p>
        </div>
      ) : (
        <div className="glass rounded-3xl p-12 text-center border border-[var(--color-global-border-color)]">
          <div className="w-16 h-16 bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <SearchIcon className="w-8 h-8 text-purple-400" />
          </div>
          <p className="text-xl text-gray-400 mb-2">Type something to search anime</p>
          <p className="text-gray-500">Examples: Naruto, Studio Ghibli, Action, Slice of Life</p>
        </div>
      )}
    </div>
  );
}
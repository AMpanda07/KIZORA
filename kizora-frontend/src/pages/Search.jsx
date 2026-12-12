import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, Copy, Check } from 'lucide-react';
import { DropSearch } from '../components/navigation/DropSearch';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { GridSkeleton } from '../components/common/Skeleton';
import { Reveal } from '../components/common/Reveal';

export function Search() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return undefined;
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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(query);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — ignore */
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Search Section */}
      <Reveal>
        <div className="relative text-center space-y-6 py-6">
          {/* Ambient glow */}
          <div className="absolute left-1/2 top-0 -translate-x-1/2 w-64 h-64 bg-[var(--color-primary-accent)]/10 blur-[110px] rounded-full pointer-events-none" aria-hidden="true" />
          <h1 className="relative text-display-xl">
            Find Your <span className="text-shimmer">Anime</span>
          </h1>
          <p className="relative text-lead max-w-2xl mx-auto">
            Search through thousands of anime titles, genres, and keywords to discover your next favorite series.
          </p>
          <div className="relative max-w-lg mx-auto">
            <DropSearch
              placeholder="Search anime title, genre, or character..."
              autoFocus={true}
              className="w-full"
            />
          </div>
        </div>
      </Reveal>

      {/* Results Section */}
      {isLoading ? (
        <div className="glass-panel rounded-3xl p-6">
          <GridSkeleton count={12} />
        </div>
      ) : results.length > 0 ? (
        <Reveal className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[var(--color-global-text-muted)]">
              Found <span className="text-[var(--color-global-text)] font-semibold tabular-nums">{results.length}</span> results for&nbsp;
              &quot;<span className="text-[var(--color-primary-accent)]">{query}</span>&quot;
            </p>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] text-sm transition-colors"
              title="Copy search query"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Query
                </>
              )}
            </button>
          </div>
          <AnimeCardGrid animeList={results} />
        </Reveal>
      ) : query ? (
        <Reveal>
          <div className="glass-panel rounded-3xl p-12 text-center">
            <div className="w-16 h-16 glass-pill rounded-full flex items-center justify-center mx-auto mb-4">
              <SearchIcon className="w-8 h-8 text-[var(--color-primary-accent)]" aria-hidden="true" />
            </div>
            <p className="text-display-md text-[var(--color-global-text)] mb-2">No results found for &quot;{query}&quot;</p>
            <p className="text-lead">Try searching for a different title or genre</p>
          </div>
        </Reveal>
      ) : (
        // Empty state pushed behind - not visible
        <div className="absolute -z-10 invisible pointer-events-none">
          <div className="glass-panel rounded-3xl p-12 text-center">
            <div className="w-16 h-16 glass-pill rounded-full flex items-center justify-center mx-auto mb-4">
              <SearchIcon className="w-8 h-8 text-[var(--color-primary-accent)]" aria-hidden="true" />
            </div>
            <p className="text-display-md text-[var(--color-global-text)] mb-2">Type something to search anime</p>
            <p className="text-lead">Examples: Naruto, Studio Ghibli, Action, Slice of Life</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Search;
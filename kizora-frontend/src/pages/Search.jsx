import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Copy, Check, X } from 'lucide-react';
import { AnimeCardGrid } from '../components/domain/AnimeCard';
import { GridSkeleton } from '../components/common/Skeleton';
import { Reveal } from '../components/common/Reveal';

const QUICK_TAGS = [
  'Solo Leveling',
  'One Piece',
  'Dandadan',
  'Naruto',
  'Bleach',
  'Jujutsu Kaisen',
  'Attack on Titan',
  'Demon Slayer',
];

export function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const [inputValue, setInputValue] = React.useState(query);
  const [results, setResults] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setInputValue(query);
  }, [query]);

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
        if (!response.ok) {
          throw new Error(`Search failed: ${response.status}`);
        }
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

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
      {/* Search Header & Bar */}
      <Reveal>
        <div className="glass-panel rounded-3xl p-5 sm:p-8 space-y-5">
          <div>
            <h1 className="text-display-lg flex items-center gap-3">
              <span className="w-1 h-9 bg-gradient-to-b from-[var(--color-primary-accent)] to-[var(--color-primary-accent-dk)] rounded-full shadow-glow" aria-hidden="true" />
              Search Anime
            </h1>
            <p className="text-lead mt-1">Find your next series by title, franchise, or keyword.</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3" role="search">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-global-text-dim)] pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search titles like Solo Leveling, One Piece, Dandadan..."
                aria-label="Search anime"
                className="w-full pl-12 pr-10 py-3 rounded-2xl bg-[var(--color-global-secondary-bg)] text-[var(--color-global-text)] placeholder-[var(--color-global-text-dim)] border border-[var(--color-global-border-color)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-accent-tr)]"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('');
                    setSearchParams({});
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[var(--color-global-text-dim)] hover:text-[var(--color-global-text)]"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-[var(--color-primary-accent)] text-white font-semibold hover:brightness-110 transition-all shadow-glow active:scale-95 whitespace-nowrap"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-[var(--color-global-text-dim)] mr-1">Popular:</span>
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => navigate(`/search?q=${encodeURIComponent(tag)}`)}
                className="px-3 py-1 rounded-full glass-pill text-xs font-medium text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-colors"
              >
                {tag}
              </button>
            ))}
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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-[var(--color-global-text-muted)]">
              Found <span className="text-[var(--color-global-text)] font-semibold tabular-nums">{results.length}</span> results for&nbsp;
              &quot;<span className="text-[var(--color-primary-accent)]">{query}</span>&quot;
            </p>
            <button
              type="button"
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
          <div className="glass-panel rounded-3xl p-8 sm:p-12 text-center">
            <div className="w-16 h-16 glass-pill rounded-full flex items-center justify-center mx-auto mb-4">
              <SearchIcon className="w-8 h-8 text-[var(--color-primary-accent)]" aria-hidden="true" />
            </div>
            <p className="text-display-md text-[var(--color-global-text)] mb-2">No results found for &quot;{query}&quot;</p>
            <p className="text-lead">Try searching for a different title or select one of the popular tags above.</p>
          </div>
        </Reveal>
      ) : (
        <Reveal>
          <div className="glass-panel rounded-3xl p-8 sm:p-12 text-center">
            <div className="w-16 h-16 glass-pill rounded-full flex items-center justify-center mx-auto mb-4">
              <SearchIcon className="w-8 h-8 text-[var(--color-primary-accent)]" aria-hidden="true" />
            </div>
            <h2 className="text-display-md text-[var(--color-global-text)] mb-2">Ready to explore</h2>
            <p className="text-lead max-w-md mx-auto">
              Type an anime title above or pick a popular tag to browse the catalog.
            </p>
          </div>
        </Reveal>
      )}
    </div>
  );
}

export default Search;

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Loader2, X, CornerDownLeft } from 'lucide-react';

export const DropSearch = ({
  placeholder = 'Search anime...',
  className = '',
  onSearch,
  autoFocus = false,
}) => {
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [showResults, setShowResults] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const inputRef = React.useRef(null);
  const navigate = useNavigate();

  // Debounce API calls with AbortController
  React.useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ q: query });
        const response = await fetch(
          `/api/provider/search?${params}`,
          { signal: controller.signal }
        );
        const data = await response.json();
        setResults(Array.isArray(data) ? data.slice(0, 8) : []);
        setActiveIndex(-1);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Search failed:', err);
          setResults([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSelect = (anime) => {
    const id = anime._id || anime.malId || anime.id || '';
    navigate(`/anime/${id}`);
    setQuery('');
    setResults([]);
    setShowResults(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setShowResults(false);
      setActiveIndex(-1);
    }
    if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    }
    if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
    }
    if (e.key === 'Enter') {
      if (activeIndex >= 0 && results[activeIndex]) {
        handleSelect(results[activeIndex]);
      } else if (query.trim()) {
        navigate(`/search?q=${encodeURIComponent(query.trim())}`);
        setShowResults(false);
      }
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setShowResults(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  // Show/hide based on click outside
  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (inputRef.current && !inputRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`} ref={inputRef}>
      <div className="relative group">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-global-text-dim)] group-focus-within:text-[var(--color-primary-accent)] transition-colors pointer-events-none" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-10 pr-20 py-2.5 rounded-full glass-pill text-[var(--color-global-text)] placeholder-[var(--color-global-text-dim)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-accent-tr)] focus:border-[var(--color-primary-accent-tr)] transition-all"
          autoFocus={autoFocus}
          aria-label="Search anime"
          aria-autocomplete="list"
          aria-controls="search-results"
          aria-expanded={showResults && results.length > 0}
        />
        {query && (
          <button
            onClick={clearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--color-global-text-dim)] hover:text-[var(--color-global-text)] transition-colors"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {isLoading && (
          <div className="absolute right-10 top-1/2 -translate-y-1/2" aria-hidden="true">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--color-primary-accent)]" />
          </div>
        )}
      </div>

      {showResults && results.length > 0 && (
        <div
          id="search-results"
          className="absolute top-full left-0 right-0 mt-2 glass-panel rounded-2xl shadow-2xl max-h-80 overflow-y-auto z-50 animate-scale-in"
          role="listbox"
          aria-label="Search results"
        >
          <div className="p-1.5">
            {results.map((anime, idx) => {
              const id = anime._id || anime.malId || anime.id || '';
              const title = anime.title || anime.title_english || 'Untitled';
              const isActive = idx === activeIndex;
              return (
                <button
                  key={id || idx}
                  onClick={() => handleSelect(anime)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full px-3 py-2 text-left rounded-xl transition-colors flex items-center gap-3 ${
                    isActive
                      ? 'bg-[var(--color-primary-accent-tr)]'
                      : 'hover:bg-[var(--color-surface-hover)]'
                  }`}
                  role="option"
                  aria-selected={isActive}
                >
                  {anime.coverImage ? (
                    <img
                      src={anime.coverImage}
                      alt=""
                      className="w-10 h-14 object-cover rounded-lg ring-1 ring-white/10"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-10 h-14 rounded-lg bg-[var(--color-surface-subtle)] ring-1 ring-[var(--color-border-subtle)] flex-shrink-0" aria-hidden="true" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className={`font-medium line-clamp-1 ${isActive ? 'text-[var(--color-primary-accent)]' : 'text-[var(--color-global-text)]'}`}>
                      {title}
                    </p>
                    {anime.genres && (
                      <p className="text-xs text-[var(--color-global-text-dim)] line-clamp-1">
                        {Array.isArray(anime.genres) ? anime.genres.join(', ') : anime.genres}
                      </p>
                    )}
                  </div>
                  {isActive && (
                    <CornerDownLeft className="w-3.5 h-3.5 text-[var(--color-primary-accent)] flex-shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
          {onSearch && (
            <div className="p-2 border-t border-[var(--color-border-subtle)]">
              <button
                onClick={() => {
                  navigate(`/search?q=${encodeURIComponent(query)}`);
                  setShowResults(false);
                }}
                className="w-full text-center text-sm text-[var(--color-primary-accent)] hover:brightness-110 font-medium py-1.5 rounded-xl hover:bg-[var(--color-surface-hover)] transition-colors"
              >
                See all results for &quot;{query}&quot;
              </button>
            </div>
          )}
        </div>
      )}

      {showResults && isLoading && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 glass-panel rounded-2xl p-4 text-center" role="status">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--color-primary-accent)] mx-auto" />
        </div>
      )}
    </div>
  );
};

export default DropSearch;

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Loader2, X } from 'lucide-react';
import { useToast } from '../../components/common/Toaster';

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
  const inputRef = React.useRef(null);
  const toast = useToast();
  const navigate = useNavigate();

  // Debounce API calls with AbortController
  React.useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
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
    setShowResults(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setShowResults(false);
    }
    if (e.key === 'Enter' && query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
      setShowResults(false);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setShowResults(false);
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
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowResults(true);
          }}
          onFocus={() => setShowResults(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2 rounded-lg bg-purple-900/30 border border-purple-700/50 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
          autoFocus={autoFocus}
          aria-label="Search anime"
          aria-autocomplete="list"
          aria-controls="search-results"
          aria-expanded={showResults && results.length > 0}
        />
        {query && (
          <button
            onClick={clearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white transition-colors"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {isLoading && (
          <div className="absolute right-12 top-1/2 -translate-y-1/2" aria-hidden="true">
            <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
          </div>
        )}
      </div>

      {showResults && results.length > 0 && (
        <div
          id="search-results"
          className="absolute top-full left-0 right-0 mt-1 bg-purple-900/95 backdrop-blur rounded-lg border border-purple-700/50 shadow-xl max-h-80 overflow-y-auto z-50"
          style={{ animation: 'fadeIn 200ms ease-out' }}
          role="listbox"
          aria-label="Search results"
        >
          <div className="p-1">
            {results.map((anime, idx) => {
              const id = anime._id || anime.malId || anime.id || '';
              const title = anime.title || anime.title_english || 'Untitled';
              return (
                <button
                  key={id || idx}
                  onClick={() => handleSelect(anime)}
                  className="w-full px-3 py-2 text-left hover:bg-purple-700/30 rounded transition-colors flex items-center gap-3"
                  role="option"
                  aria-selected={false}
                >
                  {anime.coverImage && (
                    <img
                      src={anime.coverImage}
                      alt={title}
                      className="w-10 h-14 object-cover rounded"
                      loading="lazy"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white line-clamp-1">{title}</p>
                    {anime.genres && (
                      <p className="text-xs text-gray-400">
                        {Array.isArray(anime.genres) ? anime.genres.join(', ') : anime.genres}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {onSearch && (
            <div className="p-2 border-t border-purple-700/50">
              <button
                onClick={() => {
                  navigate(`/search?q=${encodeURIComponent(query)}`);
                  setShowResults(false);
                }}
                className="w-full text-center text-sm text-purple-400 hover:text-purple-300 font-medium"
              >
                See all results for &quot;{query}&quot;
              </button>
            </div>
          )}
        </div>
      )}

      {showResults && isLoading && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-purple-900/95 rounded-lg border border-purple-700/50 p-4 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-purple-400 mx-auto" />
        </div>
      )}
    </div>
  );
};
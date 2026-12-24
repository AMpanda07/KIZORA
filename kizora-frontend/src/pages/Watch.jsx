import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Moon, Sun, List, ArrowLeft, Tv, Star, RotateCcw, AlertCircle, Play, Youtube, Film } from 'lucide-react';
import { EpisodeSelector } from '../components/domain/EpisodeList';
import { useSettings } from '../providers/SettingsProvider';
import { useTheme } from '../providers/ThemeProvider';
import { PageSpinner } from '../components/common/Spinner';
import { ErrorState } from '../components/common/ErrorState';

export function Watch() {
  const { animeId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialLanguage = searchParams.get('language') || 'trailer';
  const { theme, toggleTheme } = useTheme();
  const { settings, updateSetting } = useSettings();

  const [anime, setAnime] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const mountedRef = useRef(true);
  const [iframeReady, setIframeReady] = useState(false);
  const iframeWatchdogRef = useRef(null);

  // Watch progress (kept for UI but not used for actual watching)
  const progress = anime?.progress || 0;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Fetch anime info
  useEffect(() => {
    let cancelled = false;

    const fetchAnime = async () => {
      setLoading(true);
      setPageError(null);

      for (let attempt = 1; attempt <= 3 && !cancelled; attempt++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);

        try {
          const infoUrl = `/api/provider/info/${animeId}`;
          const animeRes = await fetch(infoUrl, {
            headers: { 'Accept': 'application/json' },
            signal: controller.signal
          });

          if (!animeRes.ok) {
            throw new Error(`Failed to fetch anime: ${animeRes.status}`);
          }

          const animeData = await animeRes.json();

          if (cancelled || !mountedRef.current) return;
          setAnime(animeData);

          // Generate episodes list for UI (if any)
          const total = parseInt(animeData?.totalEpisodes, 10) || 12;
          const eps = Array.from({ length: total }, (_, i) => ({
            id: String(i + 1),
            number: i + 1,
            title: `Episode ${i + 1}`,
          }));
          return;
        } catch (err) {
          if (cancelled || !mountedRef.current) return;
          if (attempt < 3 && err.name === 'AbortError') {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            continue;
          }
          if (mountedRef.current) {
            setPageError(err);
          }
          return;
        } finally {
          clearTimeout(timeoutId);
        }
      }
    };

    if (animeId) fetchAnime();
    return () => {
      cancelled = true;
    };
  }, [animeId, retryKey]);

  // Effect: Watchdog for iframe load
  useEffect(() => {
    if (!iframeReady) return undefined;

    const videoUrl = anime?.tmdb?.trailer?.embedUrl;
    if (!videoUrl || iframeReady) {
      setIframeReady(false);
      return undefined;
    }

    iframeWatchdogRef.current = setTimeout(() => {
      if (!iframeReady) {
        setIframeReady(true);
      }
    }, 10000);
    return () => clearTimeout(iframeWatchdogRef.current);
  }, [iframeReady, anime?.tmdb?.trailer?.embedUrl]);

  const handleIframeLoad = useCallback(() => {
    iframeWatchdogRef.current = clearTimeout(iframeWatchdogRef.current);
    setIframeReady(true);
  }, []);

  if (loading) {
    return <PageSpinner message="Loading trailer..." />;
  }

  // Page-level error
  if (pageError) {
    return (
      <div className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center p-4">
        <ErrorState
          title="Unable to Load Content"
          message={pageError.message || 'An error occurred while loading the trailer.'}
          onRetry={() => setRetryKey(k => k + 1)}
          showReset
          onReset={() => navigate(`/anime/${animeId}`)}
          variant="default"
        />
      </div>
    );
  }

  const trailer = anime?.tmdb?.trailer;
  const title = anime?.title || 'Unknown';
  const score = anime?.tmdb?.vote_average ? anime.tmdb.vote_average.toFixed(1) : (anime?.score || 'N/A');
  const rating = anime?.tmdb?.vote_count ? `${anime.tmdb.vote_count} votes` : '';
  const coverImage = anime?.coverImage || '';
  const bannerImage = anime?.bannerImage || coverImage;

  const handleSelectEpisode = (ep) => {
    const epId = ep.id || ep._id || ep.number || 1;
    navigate(`/watch/${animeId}/${epId}`);
  };

  // Get available servers for current episode (from stream endpoint)
  const availableServers = [];

  return (
    <div className={`relative min-h-screen ${settings.lightsOut ? 'bg-[#000000]' : 'bg-[var(--color-global-primary-bg)]'}`}>
      {/* Ambient background glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[var(--color-primary-accent)] opacity-[0.03] blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[var(--color-primary-accent)] opacity-[0.05] blur-[120px] rounded-full" />
      </div>

      <div className="relative max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
        {/* Top Header */}
        <div className="flex items-center justify-between mb-6 gap-2 sm:gap-4">
          <button
            onClick={() => navigate(`/anime/${animeId}`)}
            className="group flex items-center gap-2 sm:gap-3 text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] transition-all glass-pill px-3 sm:px-4 py-2 rounded-full border border-[var(--color-border-subtle)] min-w-0"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform flex-shrink-0" />
            <span className="font-medium truncate max-w-[40vw] sm:max-w-xs md:max-w-md">{anime?.title || 'Back'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-full glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-primary-accent)] border border-[var(--color-border-subtle)] transition-all"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Trailer Player Section */}
        <div className="glass-panel rounded-2xl border border-[var(--color-border-subtle)] overflow-hidden mb-6">
          <div className="relative aspect-video">
            {trailer ? (
              <iframe
                key={trailer.key}
                src={trailer.embedUrl}
                title={`${title} - Trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                onLoad={handleIframeLoad}
                className="w-full h-full border-0"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-[var(--color-global-text-muted)] bg-[var(--color-global-tertiary-bg)]">
                <div className="text-center space-y-4">
                  <Youtube className="w-16 h-16 mx-auto opacity-20" />
                  <p className="text-xl font-medium">Trailer unavailable</p>
                  <p className="text-sm text-[var(--color-global-text-muted)]">Click the button below to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Section */}
        <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-[var(--color-border-subtle)] space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[var(--color-global-text)] tracking-tight uppercase italic break-words min-w-0">
                {title}
              </h1>
              <div className="flex items-center gap-4 text-sm text-[var(--color-global-text-muted)]">
                <span className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-[var(--color-primary-accent)] fill-current" />
                  {score}
                </span>
                {rating && (
                  <>
                    <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]" />
                    <span className="text-xs">{rating}</span>
                  </>
                )}
                <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]" />
                <span>{anime?.format || 'TV'}</span>
                <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]" />
                <span>{anime?.status}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(`/anime/${animeId}`)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-primary-accent)] text-white font-bold text-sm transition-all"
              >
                <Film className="w-4 h-4" />
                View Details
              </button>
            </div>
          </div>
        </div>

        {/* Cast Section */}
        {anime?.tmdb?.cast && anime.tmdb.cast.length > 0 && (
          <section className="mt-8">
            <h3 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-wider mb-4">
              Cast
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {anime.tmdb.cast.slice(0, 12).map((member) => (
                <div
                  key={member.id}
                  className="group flex flex-col items-center gap-2 p-3 glass-panel rounded-xl border border-[var(--color-border-subtle)] hover:scale-[1.02] transition-transform"
                >
                  {member.profile_path ? (
                    <img
                      src={member.profile_path}
                      alt={member.name}
                      className="w-16 h-16 object-cover rounded-full border-2 border-[var(--color-border-subtle)] group-hover:border-[var(--color-primary-accent)] transition-colors"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[var(--color-surface-subtle)] flex items-center justify-center">
                      <Film className="w-6 h-6 text-[var(--color-global-text-muted)]" />
                    </div>
                  )}
                  <div className="text-center">
                    <p className="text-xs font-bold text-[var(--color-global-text)] truncate max-w-16">
                      {member.name}
                    </p>
                    <p className="text-[10px] text-[var(--color-global-text-muted)] truncate">
                      {member.character}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Watch Providers Section */}
        {anime?.tmdb?.watchProviders && (
          <section className="mt-8">
            <h3 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-wider mb-4">
              Watch / Rent
            </h3>
            <div className="glass-panel p-4 rounded-2xl border border-[var(--color-border-subtle)] space-y-4">
              {/* Streaming (Subscription) */}
              {anime.tmdb.watchProviders.flatrate && anime.tmdb.watchProviders.flatrate.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-global-text-muted)] mb-2">Streaming</p>
                  <div className="flex flex-wrap gap-2">
                    {anime.tmdb.watchProviders.flatrate.map((p) => (
                      <span
                        key={p.provider_id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] text-sm font-medium"
                      >
                        {p.logo_path && <img src={p.logo_path} alt={p.provider_name} className="w-4 h-4" />}
                        <span>{p.provider_name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Rent */}
              {anime.tmdb.watchProviders.rent && anime.tmdb.watchProviders.rent.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-global-text-muted)] mb-2">Rent</p>
                  <div className="flex flex-wrap gap-2">
                    {anime.tmdb.watchProviders.rent.map((p) => (
                      <span
                        key={p.provider_id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] text-sm font-medium"
                      >
                        {p.logo_path && <img src={p.logo_path} alt={p.provider_name} className="w-4 h-4" />}
                        <span>{p.provider_name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Crew Section */}
        {anime?.tmdb?.crew && anime.tmdb.crew.length > 0 && (
          <section className="mt-8">
            <h3 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-wider mb-3">
              Crew
            </h3>
            <div className="glass-panel p-4 rounded-2xl border border-[var(--color-border-subtle)]">
              <div className="flex flex-col sm:flex-row items-center gap-2">
                {anime.tmdb.crew.map((member) => (
                  <span key={member.id} className="text-sm text-[var(--color-global-text)]">
                    <span className="font-bold">{member.name}</span>
                    <span className="text-[var(--color-global-text-muted)] mx-1">•</span>
                    <span className="text-[var(--color-global-text-muted)]">{member.job}</span>
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Quick Actions */}
        <div className="mt-8 pt-6 border-t border-[var(--color-border-subtle)]">
          <button
            onClick={() => {
              if (trailer?.embedUrl) {
                window.open(trailer.embedUrl.replace('/embed/', '/'), '_blank');
              }
            }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-primary-accent)] text-white font-bold text-sm transition-all"
          >
            <Youtube className="w-4 h-4" />
            Watch Trailer on YouTube
          </button>
        </div>
      </div>
    </div>
  );
}
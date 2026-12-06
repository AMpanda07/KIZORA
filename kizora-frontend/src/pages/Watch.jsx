import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Server, Film, ChevronRight, ChevronLeft, Check, Play, Pause,
  Volume2, VolumeX, Maximize, Minimize, RotateCw, RotateCcw, Settings, Loader2
} from 'lucide-react';
import { animeService } from '../services/animeService';
import { VideoPlayer } from '../components/domain/VideoPlayer';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { fetchEpisodeStream, fetchAvailableServers } from '../services/api';
import { useWatchHistory, useSettings } from '../hooks/useStorage';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { AnimeCard } from '../components/domain/AnimeCard';
import { VirtualEpisodeList } from '../components/domain/VirtualEpisodeList';

export const Watch = () => {
  const { animeId, episodeId } = useParams();
  const navigate = useNavigate();

  const [anime, setAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [streamData, setStreamData] = useState(null);
  const [availableServers, setAvailableServers] = useState([]);
  const [activeSourceIndex, setActiveSourceIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [streamLoading, setStreamLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  const { updateProgress } = useWatchHistory();
  const { settings, updateSetting } = useSettings();

  // Reference for scroll position
  const containerRef = useRef(null);

  // 1. Calculate target episode number deterministically from route param
  const currentEpNum = useMemo(() => {
    if (!episodeId) return 1;
    const parsed = parseInt(episodeId, 10);
    if (!isNaN(parsed) && parsed > 0 && String(parsed) === String(episodeId)) {
      return parsed;
    }
    if (typeof episodeId === 'string' && episodeId.includes('-ep-')) {
      const match = episodeId.match(/-ep-(\d+)/);
      if (match && match[1]) return parseInt(match[1], 10);
    }
    return 1;
  }, [episodeId]);

  // Fetch Anime details and Episode list once per animeId
  useEffect(() => {
    const fetchAnimeAndEpisodes = async () => {
      try {
        setLoading(true);
        setError(null);
        const [animeData, episodesData] = await Promise.all([
          animeService.getAnime(animeId),
          animeService.getEpisodes(animeId)
        ]);
        setAnime(animeData);
        setEpisodes(episodesData || []);
      } catch (err) {
        console.error('Failed to load anime details/episodes:', err);
        setError(err.message || 'Failed to load video player');
      } finally {
        setLoading(false);
      }
    };
    fetchAnimeAndEpisodes();
  }, [animeId]);

  // Fetch Stream data whenever target episode number changes
  useEffect(() => {
    const controller = new AbortController();
    const loadStream = async () => {
      try {
        setStreamLoading(true);
        setError(null);
        setStreamData(null);

        // Fetch available servers in background (non-blocking)
        fetchAvailableServers(animeId, currentEpNum, controller.signal)
          .then(res => {
            if (res && res.success && res.servers) {
              setAvailableServers(res.servers);
            }
          })
          .catch(e => console.warn('Could not fetch available servers', e));

        console.log(`[WATCH] Requesting stream for animeId: ${animeId}, epNum: ${currentEpNum}, server: ${settings.preferredProvider}`);
        const data = await fetchEpisodeStream(animeId, currentEpNum, controller.signal, settings.preferredProvider);
        setStreamData(data);
        setActiveSourceIndex(0);

        // If preferred provider failed and it fell back to auto, update the settings
        if (settings.preferredProvider !== 'auto' && data.provider !== settings.preferredProvider && data.success) {
          console.warn(`Preferred provider ${settings.preferredProvider} failed. Fell back to ${data.provider}`);
        }
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        console.error('Stream load error:', err);
        setError(`Unable to resolve stream for Episode ${currentEpNum}. The episode may not be available.`);
      } finally {
        setStreamLoading(false);
      }
    };
    loadStream();
    return () => controller.abort();
  }, [animeId, currentEpNum, settings.preferredProvider, retryKey]);

  // Auto scroll to top when episode changes
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentEpNum]);

  if (error) return (
    <div className="min-h-screen bg-kz-bg text-kz-text">
      <KizoraNavbar />
      <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
        <div className="px-4 lg:px-0">
          <ErrorState 
            message={error}
            onRetry={() => setRetryKey(k => k + 1)}
          />
        </div>
      </div>
    </div>
  );

  if (loading || !anime) {
    return (
      <div className="min-h-screen bg-kz-bg text-kz-text">
        <KizoraNavbar />
        <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
          <div className="space-y-6">
            <Skeleton className="w-full aspect-video rounded-2xl" />
            <Skeleton className="h-8 w-1/3 rounded" />
          </div>
        </div>
      </div>
    );
  }

  const totalEpisodes = anime.totalEpisodes || episodes?.length || currentEpNum;
  const maxEp = totalEpisodes;
  const nextEpNum = currentEpNum < maxEp ? currentEpNum + 1 : null;
  const prevEpNum = currentEpNum > 1 ? currentEpNum - 1 : null;

  // Selected video URL from sources array or fallback stream url
  const sources = streamData?.sources || [];
  const selectedSource = sources[activeSourceIndex] || sources[0];
  const videoUrl = selectedSource?.url || streamData?.url || '';

  const handleNextEpisode = () => {
    if (nextEpNum) {
      navigate(`/watch/${animeId}/${nextEpNum}`);
    }
  };

  const handlePrevEpisode = () => {
    if (prevEpNum) {
      navigate(`/watch/${animeId}/${prevEpNum}`);
    }
  };

  return (
    <div className="min-h-screen bg-kz-bg text-kz-text" ref={containerRef}>
      <KizoraNavbar />

      <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
        <div ref={containerRef} className="max-w-7xl mx-auto space-y-6">
          {/* Top Breadcrumb */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 lg:px-0">
            <div className="flex items-center">
              <Link 
                to={`/anime/${animeId}`} 
                className="inline-flex items-center text-kz-muted hover:text-kz-primary transition-colors text-sm font-medium"
              >
                <ArrowLeft size={16} className="mr-2" />
                Back to {anime.title}
              </Link>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
              {anime.seasons && anime.seasons.length > 1 && (
                <select
                  className="bg-kz-surface border border-kz-border rounded px-3 py-1 text-xs text-white focus:outline-none focus:border-kz-primary w-48 truncate"
                  value={anime.seasons.find(s => s.isCurrent)?._id || anime.id}
                  onChange={(e) => {
                    if (e.target.value !== anime.id) {
                      navigate(`/anime/${e.target.value}/watch/1`);
                    }
                  }}
                >
                  {anime.seasons.map((season) => (
                    <option key={season._id} value={season._id}>
                      {season.title}
                    </option>
                  ))}
                </select>
              )}
              <span className="text-xs text-kz-muted font-mono whitespace-nowrap">
                Playing Episode {currentEpNum}
              </span>
            </div>
          </div>

          {/* Main Layout: Video Player (Left) + Episode Grid (Right on Desktop) */}
          <div ref={containerRef} className="grid grid-cols-1 lg:grid-cols-3 gap-6 px-4 lg:px-0">

            {/* Left Column: Player & Stream Controls */}
            <div className="lg:col-span-2 space-y-4">
              {streamLoading ? (
                <div className="w-full aspect-video bg-kz-surface rounded-2xl flex items-center justify-center border border-kz-border">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-12 h-12 animate-spin text-kz-primary" />
                    <span className="text-sm text-kz-muted">Loading Episode {currentEpNum} Stream...</span>
                  </div>
                </div>
              ) : (
                <div className="aspect-video">
                  <VideoPlayer
                    videoUrl={videoUrl}
                    type={selectedSource?.type || streamData?.type}
                    isIframe={selectedSource?.isIframe ?? streamData?.isIframe}
                    sources={sources}
                    servers={streamData?.servers || availableServers}
                    poster={anime.coverImage || anime.bannerImage}
                    title={`${anime.title} - Episode ${currentEpNum}`}
                    onTimeUpdate={(currentTime, duration) => {
                      updateProgress({
                        animeId: anime.id,
                        episodeNumber: currentEpNum,
                        episodeId: episodes.find(e => (e.number || e.episodeNumber) === currentEpNum)?.id || `${animeId}-ep-${currentEpNum}`,
                        animeTitle: anime.title,
                        episodeTitle: episodes.find(e => (e.number || e.episodeNumber) === currentEpNum)?.title || `Episode ${currentEpNum}`,
                        poster: anime.coverImage,
                        currentTime,
                        duration
                      });
                    }}
                    onEnded={handleNextEpisode}
                  />
                </div>
              )}

              {/* Episode Info & Navigation Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-kz-card/30 rounded-xl border border-kz-border px-4 lg:px-0">
                <div>
                  <h1 className="text-xl font-bold text-kz-text line-clamp-1">
                    {anime.title}
                  </h1>
                  <p className="text-kz-primary font-semibold text-sm mt-0.5">
                    Episode {currentEpNum}: {episodes.find(e => (e.number || e.episodeNumber) === currentEpNum)?.title || `Episode ${currentEpNum}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={handlePrevEpisode}
                    disabled={!prevEpNum}
                    className="flex items-center gap-1 px-3 py-1.5 bg-kz-card hover:bg-kz-border disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold rounded text-kz-text transition-colors border border-kz-border"
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>

                  <button
                    onClick={handleNextEpisode}
                    disabled={!nextEpNum}
                    className="flex items-center gap-1 px-3 py-1.5 bg-kz-primary hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold rounded text-white transition-colors"
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Multi-Server Selection Bar */}
              <div className="p-4 bg-kz-card/30 rounded-xl border border-kz-border">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-kz-muted flex items-center gap-1.5">
                    <Server size={14} className="text-kz-primary" />
                    Available Servers & Qualities
                  </span>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-kz-muted font-medium">Server:</span>
                    <select
                      className="bg-kz-bg border border-kz-border rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-kz-primary w-40"
                      value={settings.preferredProvider || 'auto'}
                      onChange={(e) => updateSetting('preferredProvider', e.target.value)}
                    >
                      <option value="auto">Auto (Recommended)</option>
                      {availableServers.map(srv => (
                        <option key={srv.id} value={srv.id}>
                          {srv.name} {srv.id === streamData?.provider ? '(Active)' : ''}
                        </option>
                      ))}
                      {streamData?.provider && !availableServers.some(s => s.id === streamData.provider) && (
                        <option value={streamData.provider} disabled>
                          {streamData.provider.charAt(0).toUpperCase() + streamData.provider.slice(1)} (Active)
                        </option>
                      )}
                    </select>
                  </div>
                </div>

                {/* Quality & Source Buttons */}
                {streamData && sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-kz-border/50">
                    {sources.map((srcItem, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveSourceIndex(idx)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-all border ${
                          activeSourceIndex === idx
                            ? 'bg-kz-primary/20 border-kz-primary text-kz-primary'
                            : 'bg-kz-card border-kz-border text-kz-muted hover:text-kz-text'
                        }`}
                      >
                        {activeSourceIndex === idx && <Check size={12} />}
                        {srcItem.quality || `Source ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Episode Grid List - Virtualized for Performance */}
            <div className="bg-kz-card/30 p-4 rounded-xl border border-kz-border flex flex-col max-h-[600px] lg:max-h-none">
              <div className="flex items-center justify-between pb-3 border-b border-kz-border/20 mb-3">
                <h3 className="font-bold text-sm text-kz-text flex items-center gap-2">
                  <Film size={16} className="text-kz-primary" />
                  Episode List ({totalEpisodes})
                </h3>
              </div>

              <div className="flex-1 overflow-y-auto pr-1">
                {episodes.length > 0 ? (
                  <VirtualEpisodeList
                    episodes={episodes}
                    animeId={animeId}
                    currentEpNum={currentEpNum}
                    height={500}
                    itemHeight={56}
                  />
                ) : (
                  // Fallback for loading or generate placeholder episodes
                  <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
                    {Array.from({ length: Math.min(totalEpisodes, 24) }, (_, i) => {
                      const epNum = i + 1;
                      const isActive = epNum === currentEpNum;
                      return (
                        <Link
                          key={epNum}
                          to={`/watch/${animeId}/${epNum}`}
                          className={`flex items-center justify-between p-2.5 rounded-lg transition-colors border text-xs ${
                            isActive ? 'bg-kz-primary text-white font-bold border-kz-primary' : 'bg-kz-card/60 hover:bg-kz-card text-kz-text border-kz-border/30'
                          }`}
                        >
                          <span className="truncate pr-2">
                            Ep {epNum}: Episode {epNum}
                          </span>
                          {isActive && (
                            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-white/20 rounded">
                              Playing
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
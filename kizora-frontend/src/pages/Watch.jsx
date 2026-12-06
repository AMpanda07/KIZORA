import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ChevronRight, ChevronLeft, Check, Loader2, Film, Server
} from 'lucide-react';
import { animeService } from '../services/animeService';
import { Video } from '../components/Watch/Video';
import { MediaSource } from '../components/Watch/MediaSource';
import { Skeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/ErrorState';
import { fetchEpisodeStream, fetchAvailableServers } from '../services/api';
import { useWatchHistory, useSettings } from '../hooks/useStorage';
import { KizoraNavbar } from '../components/layout/KizoraNavbar';
import { BottomNav } from '../components/Navigation/BottomNav';
import { VirtualEpisodeList } from '../components/domain/VirtualEpisodeList';
import { WatchErrorBoundary } from '../components/Watch/WatchErrorBoundary';
import { useToast } from '../components/common/Toaster';

export const Watch = () => {
  const { animeId, episodeId } = useParams();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [anime, setAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [streamLoading, setStreamLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const [mediaError, setMediaError] = useState(null);

  const { updateProgress } = useWatchHistory();
  const { settings } = useSettings();

  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);

  // Calculate episode number from route param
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

  // Fetch anime details and episodes
  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [animeData, episodesData] = await Promise.allSettled([
          animeService.getAnime(animeId),
          animeService.getEpisodes(animeId),
        ]);

        if (animeData.status === 'fulfilled') {
          setAnime(animeData.value);
        }
        if (episodesData.status === 'fulfilled') {
          setEpisodes(animeData.value?.episodes || episodesData.value || []);
        }
      } catch (err) {
        setError(err.message || 'Failed to load data');
        showError(`Failed to load anime data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    return () => controller.abort();
  }, [animeId, retryKey]);

  // Stream data state
  const [streamData, setStreamData] = useState(null);
  const [availableServers, setAvailableServers] = useState([]);
  const [activeSourceIndex, setActiveSourceIndex] = useState(0);
  const [currentSourceUrl, setCurrentSourceUrl] = useState(null);

  // Fetch stream for current episode - with AbortController for cancellation
  useEffect(() => {
    const controller = new AbortController();

    const loadStream = async () => {
      try {
        setStreamLoading(true);
        setMediaError(null);
        setStreamData(null);

        const epNum = currentEpNum || 1;

        // Fetch available servers in background
        fetchAvailableServers(animeId, epNum, controller.signal)
          .then(res => {
            if (res?.success && res.servers) {
              setAvailableServers(res.servers);
            }
          })
          .catch(e => console.warn('Could not fetch servers', e));

        console.log(`[WATCH] Loading stream: ${animeId}/ep${epNum}`);
        const data = await fetchEpisodeStream(animeId, epNum, controller.signal);
        setStreamData(data);
        setActiveSourceIndex(0);

        if (data?.success && data?.url) {
          setCurrentSourceUrl(data.url);
        }
      } catch (err) {
        if (err.name === 'AbortError' || err.name === 'CanceledError') {
          console.log('[WATCH] Request aborted');
          return;
        }
        console.error('Stream load error:', err);
        setMediaError(`Unable to load stream for Episode ${currentEpNum}`);
        showError(`Failed to load stream: ${err.message}`);
      } finally {
        setStreamLoading(false);
      }
    };

    loadStream();

    return () => controller.abort();
  }, [animeId, currentEpNum, retryKey]);

  const handlePlayPause = useCallback(() => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play()
          .then(() => setIsPlaying(true))
          .catch(err => {
            console.warn('Play failed:', err.message);
            setIsPlaying(false);
          });
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  }, []);

  const handleTimeUpdate = useCallback((time, dur) => {
    setCurrentTime(time);
    setDuration(dur);
    onProgress?.(time, dur);
  }, []);

  const handleProgress = useCallback(() => {}, []);

  const onProgress = useCallback((time, dur) => {
    setCurrentTime(time);
    setDuration(dur);
  }, []);

  const handleSeek = useCallback((time) => {
    setCurrentTime(time);
  }, []);

  const handleSkip = useCallback((sec) => {
    if (videoRef.current) {
      videoRef.current.currentTime += sec;
    }
  }, []);

  const handleVolumeChange = useCallback((vol) => {
    setVolume(vol);
    setIsMuted(vol === 0);
    if (videoRef.current) {
      videoRef.current.volume = vol;
      videoRef.current.muted = vol === 0;
    }
  }, []);

  const handleMuteToggle = useCallback((muted) => {
    setIsMuted(muted);
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, []);

  const handleFullscreenToggle = useCallback(() => {
    if (!document.fullscreenElement) {
      videoRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  const totalEpisodes = anime?.totalEpisodes || episodes?.length || currentEpNum;
  const maxEp = totalEpisodes;
  const nextEpNum = currentEpNum < maxEp ? currentEpNum + 1 : null;
  const prevEpNum = currentEpNum > 1 ? currentEpNum - 1 : null;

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

  const sources = streamData?.sources || [];
  const selectedSource = sources[activeSourceIndex] || {};

  if (error) {
    return (
      <div className="min-h-screen bg-purple-900 text-white">
        <KizoraNavbar />
        <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
          <div className="px-4 lg:px-0">
            <ErrorState
              message={error}
              onRetry={() => setRetryKey(k => k + 1)}
            />
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (loading || !anime) {
    return (
      <div className="min-h-screen bg-purple-900 text-white">
        <KizoraNavbar />
        <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
          <div className="space-y-6">
            <Skeleton className="w-full aspect-video rounded-2xl" />
            <Skeleton className="h-8 w-1/3 rounded" />
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <WatchErrorBoundary animeId={animeId} episodeId={episodeId} onRetry={() => setRetryKey(k => k + 1)}>
      <div className="min-h-screen bg-purple-900 text-white" style={{ minHeight: '100vh' }}>
        <KizoraNavbar />

        <div className="pt-16 lg:pt-20 pb-20 lg:pb-0">
          <div className="max-w-7xl mx-auto space-y-6 px-4 lg:px-0">
            {/* Top Breadcrumb */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center">
                <Link
                  to={`/anime/${animeId}`}
                  className="inline-flex items-center text-purple-300 hover:text-white transition-colors text-sm font-medium"
                >
                  <ArrowLeft size={16} className="mr-2" />
                  Back to {anime.title || 'Anime'}
                </Link>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                {anime.seasons && anime.seasons.length > 1 && (
                  <select
                    className="bg-purple-800/30 border border-purple-700/50 rounded px-3 py-1 text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                <span className="text-xs text-purple-400 font-medium">
                  Episode {currentEpNum} of {totalEpisodes}
                </span>
              </div>
            </div>

            {/* Main Layout: Video Player + Episode List */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Player & Stream Controls */}
              <div className="lg:col-span-2 space-y-4">
                {streamLoading || !currentSourceUrl ? (
                  <div className="w-full aspect-video bg-purple-800/30 rounded-2xl flex items-center justify-center border border-purple-700/50">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="w-12 h-12 animate-spin text-purple-400" />
                      <span className="text-sm text-purple-300">Loading Episode {currentEpNum} Stream...</span>
                    </div>
                  </div>
                ) : mediaError ? (
                  <div className="w-full aspect-video bg-purple-800/30 rounded-2xl flex items-center justify-center border border-purple-700/50">
                    <div className="text-center p-4">
                      <p className="text-red-400 mb-2">{mediaError}</p>
                      <button
                        onClick={() => setRetryKey(k => k + 1)}
                        className="px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-500 transition-colors"
                      >
                        Retry Stream
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <video
                      ref={videoRef}
                      src={currentSourceUrl}
                      poster={anime.coverImage || anime.bannerImage}
                      controls
                      playsInline
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onTimeUpdate={handleTimeUpdate}
                      onLoadedMetadata={() => setDuration(videoRef.current?.duration || 0)}
                      onEnded={handleNextEpisode}
                      onError={() => {
                        setMediaError('Failed to load video');
                        showError('Video playback error occurred');
                      }}
                      className="w-full aspect-video rounded-2xl"
                      style={{
                        background: '#000',
                        borderRadius: '16px',
                        border: '1px solid rgba(124,58,237,0.2)',
                      }}
                    />

                    {/* Video Controls Overlay */}
                    <Video
                      videoRef={videoRef}
                      src={{ url: currentSourceUrl, type: 'auto' }}
                      playbackType="hls"
                      title={`${anime.title} - Episode ${currentEpNum}`}
                      isPlaying={isPlaying}
                      isBuffering={isBuffering}
                      currentTime={currentTime}
                      duration={duration}
                      volume={volume}
                      isMuted={isMuted}
                      showControls={showControls}
                      sources={sources}
                      selectedQuality={selectedSource?.quality || 'Auto'}
                      selectedSourceIndex={activeSourceIndex}
                      onPlayPause={handlePlayPause}
                      onSkip={handleSkip}
                      onSeek={handleSeek}
                      onVolumeChange={handleVolumeChange}
                      onMuteToggle={handleMuteToggle}
                      onFullscreenToggle={handleFullscreenToggle}
                    />
                  </div>
                )}

                {/* Episode Info & Navigation Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-purple-800/30 rounded-xl border border-purple-700/50">
                  <div>
                    <h1 className="text-xl font-bold text-white">
                      {anime.title || 'Unknown Anime'}
                    </h1>
                    <p className="text-purple-400 font-semibold text-sm mt-0.5">
                      Episode {currentEpNum}: {episodes.find(e => (e.number || e.episodeNumber) === currentEpNum)?.title || `Episode ${currentEpNum}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={handlePrevEpisode}
                      disabled={!prevEpNum}
                      className="flex items-center gap-1 px-3 py-1.5 bg-purple-800/50 hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold rounded text-purple-300 transition-colors border border-purple-700/50"
                      aria-label="Previous episode"
                    >
                      <ChevronLeft size={16} /> Prev
                    </button>

                    <button
                      onClick={handleNextEpisode}
                      disabled={!nextEpNum}
                      className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold rounded text-white transition-colors"
                      aria-label="Next episode"
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                {/* Multi-Server Selection Bar */}
                {sources.length > 0 && (
                  <div className="p-4 bg-purple-800/30 rounded-xl border border-purple-700/50">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                        <Server size={14} className="text-purple-400" />
                        Available Servers & Qualities
                      </span>

                      <div className="flex items-center gap-3">
                        <span className="text-xs text-purple-400 font-medium">Source:</span>
                        {sources.map((srcItem, idx) => (
                          <button
                            key={idx}
                            onClick={() => setActiveSourceIndex(idx)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-all border"
                            style={{
                              background: activeSourceIndex === idx ? 'rgba(168, 85, 247, 0.2)' : 'transparent',
                              border: activeSourceIndex === idx ? '1px solid rgba(168, 85, 247, 0.4)' : '1px solid rgba(75, 89, 229, 0.2)',
                              color: activeSourceIndex === idx ? '#C4B5FD' : '#A1A1AA',
                            }}
                          >
                            {activeSourceIndex === idx && <Check className="w-3.5 h-3.5" style={{ color: '#8B5CF6' }} />}
                            {srcItem.quality || `Source ${idx + 1}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Episode List */}
              <div className="bg-purple-800/30 p-4 rounded-xl border border-purple-700/50 flex flex-col max-h-[600px] lg:max-h-none">
                <div className="flex items-center justify-between pb-3 border-b border-purple-700/30 mb-3">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <Film size={16} className="text-purple-400" />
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
                    <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
                      {Array.from({ length: Math.min(totalEpisodes, 24) }, (_, i) => {
                        const epNum = i + 1;
                        const isActive = epNum === currentEpNum;
                        return (
                          <Link
                            key={epNum}
                            to={`/watch/${animeId}/${epNum}`}
                            className={`flex items-center justify-between p-2.5 rounded-lg transition-colors border text-xs ${
                              isActive
                                ? 'bg-purple-600 text-white font-bold border-purple-400'
                                : 'bg-purple-800/30 hover:bg-purple-700/30 text-purple-300 border-purple-700/30'
                            }`}
                            aria-current={isActive ? true : undefined}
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
        <BottomNav />
      </div>
    </WatchErrorBoundary>
  );
};
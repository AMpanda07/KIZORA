import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Moon, Sun, List, ArrowLeft, Tv, Star, RotateCcw, AlertCircle, Play } from 'lucide-react';
import { EpisodeSelector } from '../components/domain/EpisodeList';
import { useSettings } from '../providers/SettingsProvider';
import { useTheme } from '../providers/ThemeProvider';
import { saveWatchProgress } from '../utils/progress';
import { PageSpinner } from '../components/common/Spinner';
import { ErrorState } from '../components/common/ErrorState';
import { HlsPlayer } from '../components/common/HlsPlayer';

export function Watch() {
  const { animeId, episodeId } = useParams();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { settings, updateSetting } = useSettings();

  console.log('[Watch] Component rendering, animeId:', animeId, 'episodeId:', episodeId);

  // Direct body log - should run on every render
  console.log('[Watch] BODY executing, loading will be:', true);

  const [anime, setAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [streamData, setStreamData] = useState(null); // Full stream info including iframes
  const [loading, setLoading] = useState(true);
  const [streamLoading, setStreamLoading] = useState(false);
  const [pageError, setPageError] = useState(null); // Error fetching anime info
  const [playerError, setPlayerError] = useState(null); // Stream/player error
  const [fallbackCount, setFallbackCount] = useState(0); // Auto server-fallback attempts
  const [retryKey, setRetryKey] = useState(0);
  const [audioLanguage, setAudioLanguage] = useState('sub');
  const episodesRef = useRef(null);

  // Extract video URL and iframe info from stream data
  const videoUrl = streamData?.url;
  const isIframe = streamData?.isIframe !== false;
  const isHls =
    streamData?.type === 'hls' ||
    /\.(m3u8)(\?|$)/i.test(videoUrl || '');

  // Debug: This should run on every render
  useEffect(() => {
    console.log('[Watch] Debug useEffect running');
    return () => console.log('[Watch] Debug useEffect cleanup');
  });

  const handleStreamError = useCallback(() => {
    const servers = streamData?.servers || [];
    const currentIdx = servers.findIndex((s) => s.url === streamData?.url);

    // Auto-fallback: silently hop to the next untried server before showing
    // any error UI, so a dead server costs at most a couple of seconds.
    if (fallbackCount < servers.length - 1) {
      const next = servers[(currentIdx + 1) % servers.length];
      if (next && next.url && next.url !== streamData?.url) {
        setFallbackCount((c) => c + 1);
        setPlayerError(null);
        setStreamData((prev) => ({
          ...prev,
          url: next.url,
          type: next.type,
          isIframe: next.isIframe,
        }));
        return;
      }
    }

    setPlayerError('This server failed to load. Try another server or retry.');
  }, [streamData, fallbackCount]);

  // Keep a ref to the latest error handler so the iframe watchdog (armed in an
  // effect keyed only by URL) always hops with fresh server data.
  const streamErrorHandlerRef = useRef(handleStreamError);
  useEffect(() => {
    streamErrorHandlerRef.current = handleStreamError;
  }, [handleStreamError]);

  // Clear player error when user switches server
  const handleServerSwitch = useCallback((server) => {
    setPlayerError(null);
    setFallbackCount(0);
    setStreamData(prev => ({
      ...prev,
      url: server.url,
      type: server.type,
      isIframe: server.isIframe,
    }));
  }, []);

  // Retry current stream (re-fetch from API)
  const handleRetryStream = useCallback(() => {
    setPlayerError(null);
    setFallbackCount(0);
    setRetryKey(k => k + 1);
  }, []);

  // Embed loading state: true once the current iframe fired `load`.
  const [iframeReady, setIframeReady] = useState(false);
  const iframeLoadedRef = useRef(false);
  const iframeWatchdogRef = useRef(null);

  // Watchdog: if the embed iframe never fires `load` (unreachable host,
  // hang), auto-hop to the next server instead of leaving a black frame.
  useEffect(() => {
    if (!videoUrl || !isIframe || isHls) {
      setIframeReady(false);
      return undefined;
    }
    iframeLoadedRef.current = false;
    setIframeReady(false);
    clearTimeout(iframeWatchdogRef.current);
    iframeWatchdogRef.current = setTimeout(() => {
      if (!iframeLoadedRef.current) {
        iframeLoadedRef.current = true; // hop only once per watchdog
        streamErrorHandlerRef.current();
      }
    }, 12000);
    return () => clearTimeout(iframeWatchdogRef.current);
  }, [videoUrl, isIframe, isHls]);

  const handleIframeLoad = useCallback(() => {
    iframeLoadedRef.current = true;
    clearTimeout(iframeWatchdogRef.current);
    setIframeReady(true);
  }, []);

  // Keyboard shortcuts (theater mode 't', lights out 'l', play/pause ' ')
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 't') {
        updateSetting('theaterMode', !settings.theaterMode);
      } else if (e.key.toLowerCase() === 'l') {
        updateSetting('lightsOut', !settings.lightsOut);
      } else if (e.code === 'Space') {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.theaterMode, settings.lightsOut, updateSetting]);

  // Effect 1: Fetch anime info + episode list once per anime
  useEffect(() => {
    console.log('[Watch] Effect 1 running, animeId:', animeId, 'episodeId:', episodeId, 'retryKey:', retryKey);
    let cancelled = false;
    const fetchAnime = async () => {
      console.log('[Watch] fetchAnime called');
      setLoading(true);
      setPageError(null);
      try {
        const apiUrl = '/api/provider';
        const infoUrl = `${apiUrl}/info/${animeId}`;
        console.log('[Watch] Fetching anime from:', infoUrl);
        
        // Add timeout to prevent hanging
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        
        const animeRes = await fetch(infoUrl, {
          headers: { 'Accept': 'application/json' },
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        
        console.log('[Watch] Anime fetch response:', animeRes.status, animeRes.ok, animeRes.url, animeRes.type);
        if (!animeRes.ok) {
          const text = await animeRes.text();
          console.error('[Watch] Anime fetch failed with:', text);
          throw new Error(`Failed to fetch anime: ${animeRes.status}`);
        }
        const animeData = await animeRes.json();
        console.log('[Watch] Anime data received:', animeData?.title);
        if (cancelled) return;
        setAnime(animeData);

        const total = parseInt(animeData?.totalEpisodes, 10) || 12;
        const eps = Array.from({ length: total }, (_, i) => ({
          id: String(i + 1),
          number: i + 1,
          title: `Episode ${i + 1}`,
        }));
        if (cancelled) return;
        setEpisodes(eps);
      } catch (err) {
        if (!cancelled) {
          console.error('[Watch] Failed to fetch anime:', err, err?.name, err?.message);
          setPageError(err);
        }
      } finally {
        console.log('[Watch] Effect 1 finally, cancelled:', cancelled);
        if (!cancelled) setLoading(false);
      }
    };

    if (animeId) fetchAnime();
    return () => { cancelled = true; };
  }, [animeId, retryKey]);

  // Effect 2: Fetch stream for the selected episode (on demand)
  useEffect(() => {
    console.log('[Watch] Effect 2 running, animeId:', animeId, 'episodeId:', episodeId, 'audioLanguage:', audioLanguage);
    let cancelled = false;
    const fetchStream = async () => {
      setStreamLoading(true);
      setStreamData(null);
      setPlayerError(null); // Clear previous player error when loading new episode/server/lang
      setFallbackCount(0); // Reset auto-fallback budget
      try {
        const apiUrl = '/api/provider';
        const epNum = Math.max(1, parseInt(episodeId, 10) || 1);
        const streamUrl = `${apiUrl}/stream/${animeId}/${epNum}?language=${audioLanguage}`;
        console.log('[Watch] Fetching stream from:', streamUrl);
        
        // Add timeout to prevent hanging
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        
        const streamRes = await fetch(streamUrl, { 
          headers: { 'Accept': 'application/json' },
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        
        console.log('[Watch] Stream fetch response:', streamRes.status, streamRes.ok, streamRes.url);
        if (!streamRes.ok) {
          const text = await streamRes.text();
          console.error('[Watch] Stream fetch failed with:', text);
          throw new Error(`Failed to fetch stream: ${streamRes.status}`);
        }
        const data = await streamRes.json();
        console.log('[Watch] Stream data received:', data?.success, data?.url, data?.servers?.length);
        if (cancelled) return;
        if (!data.success) throw new Error(data.error?.message || 'No stream available');
        setStreamData(data);
      } catch (err) {
        if (!cancelled) {
          console.error('[Watch] Failed to fetch stream:', err);
          setPlayerError(err.message || 'Failed to load video stream.');
        }
      } finally {
        if (!cancelled) setStreamLoading(false);
      }
    };

    if (animeId && episodeId) fetchStream();
    return () => { cancelled = true; };
  }, [animeId, episodeId, retryKey, audioLanguage]);

  // Effect 3: Persist watch progress for the Continue Watching rail (real data)
  useEffect(() => {
    if (!anime) return;
    const epNum = Math.max(1, parseInt(episodeId, 10) || 1);
    saveWatchProgress({
      id: anime.malId || animeId,
      title: anime.title,
      coverImage: anime.coverImage || anime.image,
      episode: epNum,
      totalEpisodes: anime.totalEpisodes || anime.episodes,
    });
  }, [anime, episodeId, animeId]);

  if (loading) {
    return <PageSpinner message="Loading video player..." />;
  }

  // Page-level error (anime info failed) - show full page error
  if (pageError) {
    return (
      <div className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center p-4">
        <ErrorState
          title="Unable to Load Episode"
          message={pageError.message || 'An error occurred while loading the video player.'}
          onRetry={() => setRetryKey(k => k + 1)}
          showReset
          onReset={() => navigate(`/anime/${animeId}`)}
          variant="default"
        />
      </div>
    );
  }

  const handleSelectEpisode = (ep) => {
    const epId = ep.id || ep._id || ep.number || 1;
    navigate(`/watch/${animeId}/${epId}`);
  };

  // Get available servers for current episode
  const availableServers = streamData?.servers || [];
  const currentServerIndex = availableServers.findIndex(s => s.url === videoUrl);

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
            <button
              onClick={() => updateSetting('theaterMode', !settings.theaterMode)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all ${
                settings.theaterMode
                  ? 'bg-[var(--color-primary-accent)] text-white border-[var(--color-primary-accent)] shadow-glow'
                  : 'glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] border-[var(--color-border-subtle)]'
              }`}
              title="Theater Mode (T)"
            >
              <Tv className="w-4 h-4" />
              <span className="hidden md:inline">Theater</span>
            </button>
            <button
              onClick={() => updateSetting('lightsOut', !settings.lightsOut)}
              className={`p-2.5 rounded-full border transition-all ${
                settings.lightsOut
                  ? 'bg-[var(--color-primary-accent)] text-white border-[var(--color-primary-accent)] shadow-glow'
                  : 'glass-pill text-[var(--color-global-text-muted)] border-[var(--color-border-subtle)]'
              }`}
              aria-label="Toggle Lights Out (L)"
              title="Lights Out (L)"
            >
              <Moon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Player Side */}
          <div className={`space-y-4 sm:space-y-6 ${settings.theaterMode ? 'lg:col-span-4' : 'lg:col-span-3'}`}>
            <div className="relative aspect-video bg-black rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 group">
              {/* Player loading overlay - signal rings, minimal text */}
              {(streamLoading || (videoUrl && isIframe && !isHls && !iframeReady && !playerError)) && (
                <div className="absolute inset-0 flex items-center justify-center z-50 bg-[#000]/95 backdrop-blur-sm">
                  <div className="flex flex-col items-center gap-5">
                    <div className="relative w-24 h-24">
                      <span
                        className="absolute inset-0 rounded-full border-2 border-[var(--color-primary-accent)]/50 animate-ping"
                        style={{ animationDuration: '1.8s' }}
                      />
                      <span
                        className="absolute inset-0 rounded-full border-2 border-[var(--color-primary-accent)]/30 animate-ping"
                        style={{ animationDuration: '1.8s', animationDelay: '0.45s' }}
                      />
                      <span className="absolute inset-0 rounded-full bg-[var(--color-primary-accent)]/10 border border-[var(--color-primary-accent)]/25" />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <Play className="w-9 h-9 text-[var(--color-primary-accent)] fill-current" />
                      </span>
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--color-global-text-muted)]">
                      {streamLoading
                        ? 'Finding servers'
                        : `${availableServers.find((s) => s.url === videoUrl)?.name || 'Stream'} — starting`}
                    </p>
                  </div>
                </div>
              )}

              {/* Player Error Overlay - keeps UI accessible */}
              {playerError && videoUrl && !streamLoading && (
                <div className="absolute inset-0 flex items-center justify-center z-40 bg-[#000]/95 backdrop-blur-sm border border-[var(--color-primary-accent)]/30">
                  <div className="text-center space-y-4 p-6 max-w-md">
                    <AlertCircle className="w-16 h-16 mx-auto text-[var(--color-primary-accent)]" />
                    <div className="space-y-2">
                      <p className="text-xl font-bold text-[var(--color-global-text)]">Playback Error</p>
                      <p className="text-[var(--color-global-text-muted)]">{playerError}</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                      <button
                        onClick={handleRetryStream}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-bold text-sm transition-all hover:shadow-glow"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Retry Connection
                      </button>
                      <a
                        href={videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white/5 text-[var(--color-global-text)] font-bold text-sm transition-all hover:bg-white/10 border border-white/10"
                      >
                        Open Directly
                      </a>
                      {availableServers.length > 1 && (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <span className="text-[10px] font-bold uppercase text-[var(--color-global-text-muted)]">Switch Server:</span>
                          {availableServers.map((server, srvIdx) => (
                            <button
                              key={server.url || server.id}
                              onClick={() => handleServerSwitch(server)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                                srvIdx === currentServerIndex
                                  ? 'bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] border-[var(--color-primary-accent)]'
                                  : 'bg-white/5 text-[var(--color-global-text-muted)] hover:bg-white/10 border-white/5'
                              }`}
                            >
                              {server.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {videoUrl ? (
                isHls ? (
                  <HlsPlayer
                    key={videoUrl}
                    src={videoUrl}
                    poster={anime?.bannerImage}
                    autoPlay={settings.autoplay}
                    onError={handleStreamError}
                    subtitles={
                      settings.subtitlesEnabled
                        ? streamData?.subtitles
                        : undefined
                    }
                    preferredLanguage={settings.subtitleLanguage}
                  />
                ) : isIframe ? (
                  <iframe
                    key={videoUrl}
                    src={videoUrl}
                    title={`${anime?.title} - Ep ${episodeId}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    onLoad={handleIframeLoad}
                    className="w-full h-full border-0"
                  />
                ) : (
                  <video
                    src={videoUrl}
                    controls
                    autoPlay={settings.autoplay}
                    className="w-full h-full object-contain"
                    poster={anime?.bannerImage}
                    onError={handleStreamError}
                  />
                )
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-[var(--color-global-text-muted)] bg-[var(--color-global-tertiary-bg)]">
                  <div className="text-center space-y-4">
                    <Tv className="w-16 h-16 mx-auto opacity-20" />
                    <p className="text-xl font-medium">No playable stream found</p>
                    <button onClick={handleRetryStream} className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-full text-sm transition-colors border border-white/10">Retry Connection</button>
                  </div>
                </div>
              )}
            </div>

            {/* Info and Servers Below Player */}
            <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-[var(--color-border-subtle)] space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[var(--color-global-text)] tracking-tight uppercase italic break-words min-w-0">
                      {anime?.title}
                    </h1>
                    <span className="px-2 py-0.5 rounded bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] text-[var(--color-global-text-muted)] text-[10px] font-bold uppercase">
                      Ep {episodeId}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-[var(--color-global-text-muted)]">
                    <span className="flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-[var(--color-primary-accent)] fill-current" />
                      {anime?.score || 'N/A'}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]" />
                    <span>{anime?.status}</span>
                    <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]" />
                    <span className="text-[var(--color-primary-accent)] font-bold">{anime?.format}</span>
                  </div>
                </div>

                {/* Server selection */}
                {availableServers.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--color-global-text-muted)]">Select Server</p>
                    <div className="flex flex-wrap gap-2">
                      {availableServers.map((server, _srvIdx) => {
                        const isActive = videoUrl === server.url;
                        return (
                          <button
                            key={server.url || server.id}
                            onClick={() => handleServerSwitch(server)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                              isActive
                                ? 'bg-[var(--color-primary-accent)] text-white border-[var(--color-primary-accent)] shadow-glow'
                                : 'bg-[var(--color-surface-subtle)] text-[var(--color-global-text-muted)] hover:bg-[var(--color-surface-hover)] border-[var(--color-border-subtle)]'
                            }`}
                          >
                            {server.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {/* Subtitle Language Selector */}
                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-[var(--color-global-text-muted)]">
                  <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                    Subtitle:
                    <select
                      className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-global-surface)] text-[var(--color-global-text)] text-[11px] px-2 py-1.5 cursor-pointer"
                      value={settings.subtitleLanguage}
                      onChange={(e) => updateSetting('subtitleLanguage', e.target.value)}
                      disabled={!settings.subtitlesEnabled}
                    >
                      <option value="en">English</option>
                      <option value="ja">Japanese</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                      <option value="zh">Chinese</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                    Audio:
                    <select
                      className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-global-surface)] text-[var(--color-global-text)] text-[11px] px-2 py-1.5 cursor-pointer"
                      value={audioLanguage}
                      onChange={(e) => setAudioLanguage(e.target.value)}
                    >
                      <option value="sub">Sub (JP)</option>
                      <option value="dub">Dub (EN)</option>
                      <option value="hindi">Hindi (Hindi Dub)</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-3.5 w-3.5 accent-[var(--color-primary-accent)]"
                      checked={settings.subtitlesEnabled}
                      onChange={(e) => updateSetting('subtitlesEnabled', e.target.checked)}
                    />
                    CC
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--color-border-subtle)]">
                <button
                  onClick={() => {
                    const nextEp = episodes.find(e => e.number === parseInt(episodeId) + 1);
                    if (nextEp) handleSelectEpisode(nextEp);
                  }}
                  disabled={parseInt(episodeId) >= episodes.length}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--color-surface-subtle)] hover:bg-[var(--color-surface-hover)] text-[var(--color-global-text)] font-bold text-sm border border-[var(--color-border-subtle)] transition-all disabled:opacity-20"
                >
                  Next Episode
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                </button>
                <button
                  onClick={() => episodesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="lg:hidden flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--color-primary-accent)] text-white font-bold text-sm transition-all"
                >
                  <List className="w-4 h-4" />
                  Episodes
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar - Episodes List (hidden in theater mode; theater renders it below the player) */}
          {!settings.theaterMode && (
            <div ref={episodesRef} className="space-y-6 scroll-mt-24">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-[var(--color-primary-accent)] rounded-full" />
                  Episodes
                </h3>
                <span className="text-[10px] font-bold text-[var(--color-global-text-muted)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] px-2 py-1 rounded">
                  {episodes.length} TOTAL
                </span>
              </div>

              <div className="glass-panel p-4 rounded-2xl border border-[var(--color-border-subtle)] max-h-[700px] overflow-hidden flex flex-col">
                <EpisodeSelector
                  episodes={episodes}
                  currentEpisodeId={episodeId}
                  onSelect={handleSelectEpisode}
                />
              </div>
            </div>
          )}
        </div>

        {/* Theater Mode: episodes move below the full-width player */}
        {settings.theaterMode && (
          <div ref={episodesRef} className="mt-8 pb-20 grid grid-cols-1 lg:grid-cols-4 gap-8 scroll-mt-24">
            <div className="lg:col-span-4 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black text-[var(--color-global-text)] italic uppercase tracking-wider flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-[var(--color-primary-accent)] rounded-full" />
                  Episodes
                </h3>
                <span className="text-[10px] font-bold text-[var(--color-global-text-muted)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-subtle)] px-2 py-1 rounded">
                  {episodes.length} TOTAL
                </span>
              </div>
              <div className="glass-panel p-4 rounded-2xl border border-[var(--color-border-subtle)]">
                <EpisodeSelector
                  episodes={episodes}
                  currentEpisodeId={episodeId}
                  onSelect={handleSelectEpisode}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

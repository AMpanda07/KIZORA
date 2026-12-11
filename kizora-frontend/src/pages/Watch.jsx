import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Moon, List, ArrowLeft, Tv, Loader2 } from 'lucide-react';
import { EpisodeSelector } from '../components/domain/EpisodeList';
import { useSettings } from '../providers/SettingsProvider';
import { PageSpinner, Spinner } from '../components/common/Spinner';
import { ErrorState } from '../components/common/ErrorState';
import { HlsPlayer } from '../components/common/HlsPlayer';

export function Watch() {
  const { animeId, episodeId } = useParams();
  const navigate = useNavigate();
  const { settings, updateSetting } = useSettings();

  const [anime, setAnime] = React.useState(null);
  const [episodes, setEpisodes] = React.useState([]);
  const [streamData, setStreamData] = React.useState(null); // Full stream info including iframes
  const [loading, setLoading] = React.useState(true);
  const [streamLoading, setStreamLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [retryKey, setRetryKey] = React.useState(0);
  const [showEpisodesDrawer, setShowEpisodesDrawer] = React.useState(false);

  // Derive current episode from URL episodeId (avoids extra state sync)
  const currentEpisode = React.useMemo(() => {
    const n = parseInt(episodeId, 10);
    return episodes.find((ep) => ep.number === n) || episodes[0] || null;
  }, [episodes, episodeId]);

  // Extract video URL and iframe info from stream data
  const videoUrl = streamData?.url;
  const isIframe = streamData?.isIframe !== false;
  const isHls =
    streamData?.type === 'hls' ||
    /\.(m3u8)(\?|$)/i.test(videoUrl || '');

  const handleStreamError = React.useCallback(() => {
    setError(new Error('This server failed to load. Try another server or retry.'));
  }, []);

  // Keyboard shortcuts (theater mode 't', lights out 'l', play/pause ' ')
  React.useEffect(() => {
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
  React.useEffect(() => {
    let cancelled = false;
    const fetchAnime = async () => {
      setLoading(true);
      setError(null);
      try {
        const apiUrl = '/api/provider';

        const animeRes = await fetch(`${apiUrl}/info/${animeId}`);
        if (!animeRes.ok) throw new Error(`Failed to fetch anime: ${animeRes.status}`);
        const animeData = await animeRes.json();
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
          console.error('Failed to fetch anime:', err);
          setError(err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (animeId) fetchAnime();
    return () => { cancelled = true; };
  }, [animeId, retryKey]);

  // Effect 2: Fetch stream for the selected episode (on demand)
  React.useEffect(() => {
    let cancelled = false;
    const fetchStream = async () => {
      setStreamLoading(true);
      setStreamData(null);
      try {
        const apiUrl = '/api/provider';
        const epNum = Math.max(1, parseInt(episodeId, 10) || 1);
        const streamRes = await fetch(`${apiUrl}/stream/${animeId}/${epNum}`);
        if (!streamRes.ok) throw new Error(`Failed to fetch stream: ${streamRes.status}`);
        const data = await streamRes.json();
        if (cancelled) return;
        if (!data.success) throw new Error(data.error?.message || 'No stream available');
        setStreamData(data);
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to fetch stream:', err);
          setError(err);
        }
      } finally {
        if (!cancelled) setStreamLoading(false);
      }
    };

    if (animeId && episodeId) fetchStream();
    return () => { cancelled = true; };
  }, [animeId, episodeId, retryKey]);

  if (loading) {
    return <PageSpinner message="Loading video player..." />;
  }

  if (error) {
    return (
      <div className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center p-4">
        <ErrorState
          title="Unable to Load Episode"
          message={error.message || 'An error occurred while loading the video player.'}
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

  return (
    <div className={`relative min-h-[calc(100vh-5rem)] ${settings.lightsOut ? 'bg-black text-white' : ''}`}>
      {/* Ambient glow behind the player */}
      {!settings.lightsOut && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[80%] h-72 bg-violet-600/15 blur-[120px] rounded-full pointer-events-none" aria-hidden="true" />
      )}

      {/* Top Navbar / Back */}
      <div className="relative flex items-center justify-between mb-4 px-2 gap-2">
        <button
          onClick={() => navigate(`/anime/${animeId}`)}
          className="flex items-center gap-2 text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] transition-colors glass-pill px-3 py-2 rounded-full"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline max-w-[220px] truncate">{anime?.title || 'Back to Anime'}</span>
          <span className="sm:hidden">Back</span>
        </button>

        {/* Quick Toggles */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateSetting('theaterMode', !settings.theaterMode)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              settings.theaterMode
                ? 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] border-[var(--color-primary-accent-tr)] shadow-glow'
                : 'glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] border-transparent'
            }`}
            title="Toggle Theater Mode (Press 'T')"
          >
            <Tv className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Theater</span>
          </button>

          <button
            onClick={() => updateSetting('lightsOut', !settings.lightsOut)}
            className={`p-2 rounded-full border transition-all ${
              settings.lightsOut
                ? 'bg-violet-600/40 text-white border-violet-500/50 shadow-glow'
                : 'glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] border-transparent'
            }`}
            title="Toggle Lights Out (Press 'L')"
          >
            <Moon className="w-4 h-4" />
          </button>

          <button
            onClick={() => updateSetting('autoplay', !settings.autoplay)}
            className={`p-2 rounded-full border transition-all ${
              settings.autoplay
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] border-transparent'
            }`}
            title="Toggle Autoplay"
          >
            <Play className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Player & Episodes Grid */}
      <div className={`relative grid grid-cols-1 ${settings.theaterMode ? 'lg:grid-cols-1' : 'lg:grid-cols-4'} gap-6`}>
        {/* Video Player Section - renders iframe or video element */}
        <div className={settings.theaterMode ? 'lg:col-span-1' : 'lg:col-span-3 space-y-4'}>
          <div className="relative aspect-video bg-black rounded-2xl overflow-hidden border border-white/10 shadow-2xl ring-1 ring-white/5">
            {streamLoading && (
              <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/80">
                <div className="flex flex-col items-center gap-3 text-[var(--color-primary-accent)]">
                  <Spinner size="lg" />
                  <p className="text-sm font-medium">Loading episode...</p>
                </div>
              </div>
            )}
            {videoUrl ? (
              isHls ? (
                // HLS (m3u8) streams via hls.js
                <HlsPlayer
                  key={videoUrl}
                  src={videoUrl}
                  poster={anime?.coverImage}
                  autoPlay={settings.autoplay}
                  onError={handleStreamError}
                />
              ) : isIframe ? (
                // Render iframe embed for streaming services
                <iframe
                  key={videoUrl} // Force re-mount on server/retry change
                  src={videoUrl}
                  title={`${anime?.title || 'Anime'} - Episode ${currentEpisode?.number || episodeId}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="w-full h-full"
                />
              ) : (
                // Render video element for direct video URLs
                <video
                  src={videoUrl}
                  controls
                  autoPlay={settings.autoplay}
                  className="w-full h-full object-contain"
                  poster={anime?.coverImage}
                  onCanPlay={() => console.log('Video loaded and can play')}
                  onError={handleStreamError}
                />
              )
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-[var(--color-global-text-dim)]">
                <p className="text-lg">No video stream available</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 glass-panel p-4 rounded-2xl">
            <div className="min-w-0">
              <h1 className="text-display-md text-[var(--color-global-text)] truncate">
                {anime?.title}
              </h1>
              <p className="text-sm text-[var(--color-global-text-dim)] flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--color-primary-accent)]">
                  <span className="live-dot" aria-hidden="true" />
                  Episode {currentEpisode?.number || episodeId}
                </span>
                {currentEpisode?.title && <span className="truncate">· {currentEpisode.title}</span>}
              </p>
            </div>

            {/* Server Switcher - show when multiple servers available */}
            {streamData?.servers?.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-[var(--color-global-text-dim)] hidden sm:inline">Server:</span>
                <div className="flex gap-1.5 flex-wrap">
                  {streamData.servers.map((server, idx) => {
                    const isActive = videoUrl === server.url;
                    return (
                      <button
                        key={server.url || idx}
                        onClick={() => {
                          setStreamData(prev => ({
                            ...prev,
                            url: server.url,
                            type: server.type,
                            isIframe: server.isIframe,
                          }));
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                          isActive
                            ? 'bg-[var(--color-primary-accent-tr)] text-[var(--color-primary-accent)] border-[var(--color-primary-accent-tr)]'
                            : 'glass-pill text-[var(--color-global-text-muted)] hover:text-[var(--color-global-text)] border-transparent'
                        }`}
                        title={`Switch to ${server.name}`}
                      >
                        {server.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              onClick={() => setShowEpisodesDrawer(!showEpisodesDrawer)}
              className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] text-sm font-semibold shadow-glow hover:brightness-110 active:scale-95 transition-all"
            >
              <List className="w-4 h-4" />
              Episodes
            </button>
          </div>
        </div>

        {/* Sidebar Episodes List */}
        {!settings.theaterMode && (
          <div className="hidden lg:block space-y-4">
            <h3 className="text-lg font-bold text-[var(--color-global-text)] flex items-center gap-2">
              <List className="w-5 h-5 text-[var(--color-primary-accent)]" aria-hidden="true" />
              Episodes ({episodes.length})
            </h3>
            <div className="glass-panel rounded-2xl p-4 max-h-[600px] overflow-y-auto">
              <EpisodeSelector
                episodes={episodes}
                currentEpisodeId={currentEpisode?.id || episodeId}
                onSelect={handleSelectEpisode}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Episodes Drawer */}
      {showEpisodesDrawer && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end animate-fade-in">
          <div className="w-full max-w-sm glass-panel p-6 h-full overflow-y-auto animate-slide-in-right">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[var(--color-global-text)]">Episodes</h3>
              <button
                onClick={() => setShowEpisodesDrawer(false)}
                className="p-1.5 rounded-full text-[var(--color-global-text-dim)] hover:text-[var(--color-global-text)] hover:bg-white/5 transition-colors"
                aria-label="Close episodes"
              >
                ✕
              </button>
            </div>
            <EpisodeSelector
              episodes={episodes}
              currentEpisodeId={currentEpisode?.id || episodeId}
              onSelect={(ep) => {
                handleSelectEpisode(ep);
                setShowEpisodesDrawer(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
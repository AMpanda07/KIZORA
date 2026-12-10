import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Pause, Volume2, VolumeX, Maximize, Settings, ArrowLeft, SkipForward, RotateCcw, List, Moon, RefreshCw } from 'lucide-react';
import { EpisodeSelector } from '../components/domain/EpisodeList';
import { useSettings } from '../providers/SettingsProvider';
import { PageSpinner } from '../components/common/Spinner';
import { ErrorState } from '../components/common/ErrorState';

export function Watch() {
  const { animeId, episodeId } = useParams();
  const navigate = useNavigate();
  const { settings, updateSetting } = useSettings();

  const [anime, setAnime] = React.useState(null);
  const [episodes, setEpisodes] = React.useState([]);
  const [currentEpisode, setCurrentEpisode] = React.useState(null);
  const [streamData, setStreamData] = React.useState(null); // Full stream info including iframes
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [retryKey, setRetryKey] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(true);
  const [isMuted, setIsMuted] = React.useState(false);
  const [showEpisodesDrawer, setShowEpisodesDrawer] = React.useState(false);

  // Extract video URL and iframe info from stream data
  const videoUrl = streamData?.url;
  const isIframe = streamData?.isIframe !== false;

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
        setIsPlaying(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.theaterMode, settings.lightsOut, updateSetting]);

  React.useEffect(() => {
    const fetchWatchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const apiUrl = '/api/provider';

        // Fetch anime details
        const animeRes = await fetch(`${apiUrl}/info/${animeId}`);
        if (!animeRes.ok) throw new Error(`Failed to fetch anime: ${animeRes.status}`);
        const animeData = await animeRes.json();
        setAnime(animeData);

        // API returns totalEpisodes (not an episodes array) - generate the list
        const total = parseInt(animeData?.totalEpisodes, 10) || 12;
        const eps = Array.from({ length: total }, (_, i) => ({
          id: String(i + 1),
          number: i + 1,
          title: `Episode ${i + 1}`,
        }));
        setEpisodes(eps);

        const activeEp =
          eps.find(ep => (ep.id || ep.number)?.toString() === episodeId?.toString()) || eps[0];
        setCurrentEpisode(activeEp);

        // Fetch stream sources - need animeId and episode number
        const epNum = activeEp?.number || episodeId || 1;
        const streamRes = await fetch(`${apiUrl}/stream/${animeId}/${epNum}`);
        if (!streamRes.ok) throw new Error(`Failed to fetch stream: ${streamRes.status}`);
        const streamData = await streamRes.json();
        
        if (!streamData.success) {
          throw new Error(streamData.error?.message || 'No stream available');
        }
        
        setStreamData(streamData);
      } catch (err) {
        console.error('Failed to fetch watch data:', err);
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    if (animeId && episodeId) {
      fetchWatchData();
    }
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
      {/* Background Glow for Theater Mode */}
      {settings.theaterMode && (
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/40 via-purple-800/20 to-transparent pointer-events-none" />
      )}
      
      {/* Top Navbar / Back */}
      <div className="relative flex items-center justify-between mb-4 px-2">
        <button
          onClick={() => navigate(`/anime/${animeId}`)}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors bg-purple-900/20 px-3 py-2 rounded-xl hover:bg-purple-700/30"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="hidden sm:inline">{anime?.title || 'Back to Anime'}</span>
          <span className="sm:hidden">Back</span>
        </button>

        {/* Quick Toggles */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateSetting('theaterMode', !settings.theaterMode)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
              settings.theaterMode
                ? 'bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] border-[var(--color-primary-accent)] shadow-glow'
                : 'bg-purple-900/30 text-gray-300 border-purple-700/50 hover:bg-purple-700/30 hover:text-white'
            }`}
            title="Toggle Theater Mode (Press 'T')"
          >
            <span className="hidden sm:inline">Theater Mode {settings.theaterMode ? 'ON' : 'OFF'}</span>
            <span className="sm:hidden font-bold">{settings.theaterMode ? 'T' : 'T'}</span>
          </button>

          <button
            onClick={() => updateSetting('lightsOut', !settings.lightsOut)}
            className={`p-2 rounded-lg border transition-all ${
              settings.lightsOut
                ? 'bg-purple-600 text-white border-purple-500'
                : 'bg-purple-900/30 text-gray-300 border-purple-700/50 hover:bg-purple-700/30 hover:text-white'
            }`}
            title="Toggle Lights Out (Press 'L')"
          >
            <Moon className="w-5 h-5" />
          </button>
          
          <button
            onClick={() => updateSetting('autoplay', !settings.autoplay)}
            className={`p-2 rounded-lg border transition-all ${
              settings.autoplay
                ? 'bg-green-600/30 text-green-400 border-green-500/50'
                : 'bg-purple-900/30 text-gray-300 border-purple-700/50 hover:bg-purple-700/30 hover:text-white'
            }`}
            title="Toggle Autoplay"
          >
            <Play className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Player & Episodes Grid */}
      <div className={`grid grid-cols-1 ${settings.theaterMode ? 'lg:grid-cols-1' : 'lg:grid-cols-4'} gap-6`}>
        {/* Video Player Section - renders iframe or video element */}
        <div className={settings.theaterMode ? 'lg:col-span-1' : 'lg:col-span-3 space-y-4'}>
          <div className="relative aspect-video bg-black rounded-2xl overflow-hidden border border-purple-700/50 shadow-2xl">
            {videoUrl ? (
              isIframe ? (
                // Render iframe embed for streaming services
                <iframe
                  key={retryKey} // Force re-mount on retry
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
                  onError={(e) => {
                    console.error('Video error:', e);
                    setError(new Error('Video failed to load'));
                  }}
                />
              )
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                <p className="text-lg">No video stream available</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 glass p-4 rounded-xl border border-[var(--color-global-border-color)]">
            <div>
              <h1 className="text-xl font-bold text-white">
                {anime?.title} - Episode {currentEpisode?.number || episodeId}
              </h1>
              {currentEpisode?.title && (
                <p className="text-sm text-gray-400">{currentEpisode?.title}</p>
              )}
            </div>

            {/* Server Switcher - show when multiple servers available */}
            {streamData?.servers?.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-400 hidden sm:inline">Server:</span>
                <div className="flex gap-1.5 flex-wrap">
                  {streamData.servers.map((server, idx) => (
                    <button
                      key={server.url || idx}
                      onClick={() => {
                        setStreamData(prev => ({ ...prev, url: server.url }));
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                        videoUrl === server.url
                          ? 'bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] border-[var(--color-primary-accent)]'
                          : 'bg-purple-900/30 text-gray-300 border-purple-700/50 hover:bg-purple-700/30 hover:text-white'
                      }`}
                      title={`Switch to ${server.name}`}
                    >
                      {server.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setShowEpisodesDrawer(!showEpisodesDrawer)}
              className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary-accent)] text-[var(--color-global-primary-bg)] font-medium hover:scale-105 transition-transform"
            >
              <List className="w-5 h-5" />
              Episodes
            </button>
          </div>
        </div>

        {/* Sidebar Episodes List */}
        {!settings.theaterMode && (
          <div className="hidden lg:block space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <List className="w-5 h-5 text-purple-400" />
              Episodes ({episodes.length})
            </h3>
            <div className="glass rounded-2xl border border-[var(--color-global-border-color)] p-4 max-h-[600px] overflow-y-auto">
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
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur flex justify-end">
          <div className="w-full max-w-sm glass p-6 h-full overflow-y-auto border-l border-purple-700/50">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Episodes</h3>
              <button
                onClick={() => setShowEpisodesDrawer(false)}
                className="p-1 text-gray-400 hover:text-white"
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
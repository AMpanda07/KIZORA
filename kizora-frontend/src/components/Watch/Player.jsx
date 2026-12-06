import React from 'react';
import { Video } from './Video';
import { MediaSource } from './MediaSource';

/**
 * Player – Main orchestrator for video playback.
 * Handles HLS, MP4, and iframe embed sources with proper fallbacks.
 * Uses AbortController for request cancellation and memory cleanup.
 */
export const Player = ({
  videoUrl,
  sources = [],
  servers = [],
  poster,
  title,
  isPlaying: initialPlaying = false,
  onPlay,
  onPause,
  onTimeUpdate,
  onEnded,
  onError,
  onProgress,
  episodeNumber,
  animeTitle,
}) => {
  const [currentSrc, setCurrentSrc] = React.useState(null);
  const [activeSources, setActiveSources] = React.useState([]);
  const [activeServer, setActiveServer] = React.useState(null);
  const [playbackType, setPlaybackType] = React.useState('hls');
  const [isBuffering, setIsBuffering] = React.useState(false);
  const [mediaError, setMediaError] = React.useState(null);
  const [showControls, setShowControls] = React.useState(true);
  const hideTimerRef = React.useRef(null);

  const videoRef = React.useRef(null);
  const hlsRef = React.useRef(null);

  // Resolve source on mount/change
  React.useEffect(() => {
    let resolved = null;

    if (videoUrl) {
      resolved = { url: videoUrl, type: getPlaybackType(videoUrl) };
    } else if (sources && sources.length > 0) {
      const first = sources.find(s => s.url) || sources[0];
      resolved = { url: first.url, type: first.type || getPlaybackType(first.url) };
    } else if (servers && servers.length > 0) {
      const first = servers.find(s => s.url) || servers[0];
      resolved = { url: first.url, type: getPlaybackType(first.url) };
    }

    if (resolved) {
      setCurrentSrc(resolved);
      setPlaybackType(resolved.type);
      setMediaError(null);
    }
  }, [videoUrl, sources, servers]);

  // Set available servers/sources
  React.useEffect(() => {
    if (servers && servers.length > 0) {
      setActiveServers(servers);
    }
    if (sources && sources.length > 0) {
      setActiveSources(sources);
    }
  }, [servers, sources]);

  // HLS engine setup and cleanup
  React.useEffect(() => {
    if (playbackType !== 'hls' || !videoRef.current) return;

    const video = videoRef.current;
    setIsBuffering(true);
    setMediaError(null);

    // Destroy previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Initialize HLS.js
    const Hls = window.Hls;
    if (Hls && Hls.isSupported()) {
      console.log('[PLAYER] Initializing HLS.js');
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30,
      });

      hls.loadSource(currentSrc.url);
      hls.attachMedia(video);
      hlsRef.current = hls;

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsBuffering(false);
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            setIsBuffering(false);
            onPlay?.();
          }).catch((err) => {
            console.warn('[PLAYER] Autoplay blocked:', err.message);
            setIsBuffering(false);
          });
        }
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (!data.fatal) return;

        console.error('[PLAYER] HLS Error:', data);
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          hls.startLoad();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          setMediaError('Playback error');
          onError?.(data);
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari native HLS
      console.log('[PLAYER] Using native HLS');
      video.src = currentSrc.url;
      video.play().catch(() => setIsBuffering(false));
    }

    // Cleanup on unmount or source change
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [playbackType, currentSrc]);

  // Controls auto-hide
  const resetHideTimer = React.useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 3500);
  }, [isPlaying]);

  React.useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().then(() => onPlay?.());
      } else {
        videoRef.current.pause();
        onPause?.();
      }
    }
  };

  const handleSeek = (sec) => {
    if (videoRef.current) {
      videoRef.current.currentTime += sec;
      onSeekComplete?.(videoRef.current.currentTime);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      onTimeUpdate?.(videoRef.current.currentTime, videoRef.current.duration);
    }
  };

  const handleVideoLoadStart = () => {
    setIsBuffering(true);
  };

  const handlePlaying = () => {
    setIsBuffering(false);
    onPlay?.();
  };

  const handleWaiting = () => {
    setIsBuffering(true);
  };

  const handleEnded = () => {
    setIsBuffering(false);
    onEnded?.();
  };

  const handleError = (e) => {
    console.error('[PLAYER] Video error:', e);
    setMediaError('Failed to load video');
    onError?.(e);
  };

  const isIframe = playbackType === 'embed';

  return (
    <div
      className="relative w-full select-none overflow-hidden"
      style={{
        aspectRatio: '16/9',
        background: '#000',
        borderRadius: '16px',
        border: '1px solid rgba(124,58,237,0.2)',
        boxShadow: '0 0 40px -8px rgba(124,58,237,0.5), 0 20px 60px rgba(0,0,0,0.8)',
      }}
      onMouseMove={resetHideTimer}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      {/* Iframe Embed */}
      {isIframe && currentSrc?.url && (
        <iframe
          src={currentSrc.url}
          title={title || 'Anime Player'}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      )}

      {/* HTML5 Video */}
      {!isIframe && (
        <video
          ref={videoRef}
          poster={poster}
          onClick={handlePlayPause}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={() => {}}
          onPlay={handlePlaying}
          onPause={onPause}
          onWaiting={handleWaiting}
          onPlaying={handlePlaying}
          onEnded={handleEnded}
          onError={handleError}
          className="w-full h-full object-contain cursor-pointer"
          playsInline
        />
      )}

      {/* Error State */}
      {mediaError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-4 text-center z-50">
          <p className="text-red-400 text-sm font-semibold mb-2">{mediaError}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded bg-purple-600 text-white hover:bg-purple-500"
          >
            Retry
          </button>
        </div>
      )}

      {/* Player Controls - Video component handles this */}
      {isIframe && (
        <Video
          videoRef={videoRef}
          src={currentSrc}
          playbackType={playbackType}
        />
      )}
    </div>
  );
};

function getPlaybackType(url) {
  const lower = url.toLowerCase();
  if (lower.endsWith('.m3u8')) return 'hls';
  if (lower.endsWith('.mp4') || lower.endsWith('.webm')) return 'mp4';
  if (BROWSER_PLAYABLE_PATTERNS.some(p => lower.includes(p))) return 'embed';
  return 'unknown';
}

const BROWSER_PLAYABLE_PATTERNS = [
  '/embed', 'display=embed', 'player.php', '/iframe/',
  'youtube.com/embed', 'vimeo.com/video', 'dailymotion.com/embed',
  'oload.web', 'botscene.net',
];

Player.displayName = 'Player';
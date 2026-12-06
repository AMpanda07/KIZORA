import React from 'react';
import {
  Play, Pause, Volume2, VolumeX,
  Maximize, Minimize, RotateCcw, RotateCw,
  Settings as SettingsIcon, Check, Loader2
} from 'lucide-react';

/**
 * Video – Control bar and overlay for the Player component.
 * Supports theater mode, lights out, keyboard shortcuts.
 */
export const Video = ({
  videoRef,
  src,
  playbackType,
  title,
  isPlaying,
  isBuffering,
  currentTime,
  duration,
  volume,
  isMuted,
  showControls,
  sources = [],
  selectedQuality,
  selectedSourceIndex,
  onPlayPause,
  onSkip,
  onSeek,
  onVolumeChange,
  onMuteToggle,
  onFullscreenToggle,
  onQualityMenuToggle,
  onSourceSelect,
  settings = {},
}) => {
  const [showQualityMenu, setShowQualityMenu] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [theaterMode, setTheaterMode] = React.useState(settings?.theaterMode || false);
  const [lightsOut, setLightsOut] = React.useState(settings?.lightsOut || false);

  const fmt = (s) => {
    if (!s || isNaN(s)) return '00:00';
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          onPlayPause?.();
          break;
        case 'arrowleft':
          e.preventDefault();
          onSkip?.(-5);
          break;
        case 'arrowright':
          e.preventDefault();
          onSkip?.(5);
          break;
        case 'f':
          e.preventDefault();
          onFullscreenToggle?.();
          break;
        case 't':
          e.preventDefault();
          setTheaterMode(t => !t);
          break;
        case 'l':
          if (!e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            setLightsOut(l => !l);
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onPlayPause, onSkip, onFullscreenToggle]);

  const handleSkip = (sec) => {
    if (videoRef?.current) {
      videoRef.current.currentTime += sec;
      onSkip?.(sec);
    }
  };

  const toggleMute = () => {
    if (videoRef?.current) {
      const next = !isMuted;
      videoRef.current.muted = next;
      onMuteToggle?.(next);
    }
  };

  const handleSeek = (e) => {
    const t = parseFloat(e.target.value);
    if (videoRef?.current) {
      videoRef.current.currentTime = t;
    }
    onSeek?.(t);
  };

  const handleVolumeChange = (e) => {
    const v = parseFloat(e.target.value);
    onVolumeChange?.(v);
  };

  if (!src || !src.url) {
    return null;
  }

  const playerClass = `
    absolute bottom-0 left-0 right-0 z-30
    flex flex-col gap-2 px-4 py-3 rounded-2xl transition-all duration-300
  `;

  const playerStyle = {
    background: 'rgba(15,10,30,0.85)',
    backdropFilter: 'blur(24px)',
    border: '1px solid rgba(124,58,237,0.2)',
    boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
    opacity: showControls ? 1 : 0,
    pointerEvents: showControls ? 'auto' : 'none',
  };

  const theaterStyle = {
    maxWidth: theaterMode ? '100vw' : 'none',
    margin: theaterMode ? '0 auto' : '0',
    background: lightsOut ? '#000' : 'transparent',
  };

  return (
    <div style={{ ...playerStyle, ...theaterStyle }} className={playerClass}>
      {/* Progress Bar */}
      <div className="relative w-full group/progress flex items-center">
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime || 0}
          step={0.1}
          onChange={handleSeek}
          className="w-full h-1 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #8B5CF6 ${progress}%, rgba(139,92,246,0.25) ${progress}%)`,
            accentColor: '#8B5CF6',
          }}
        />
        {playbackType === 'embed' && (
          <span className="ml-2 text-xs text-gray-400 bg-black/50 px-2 py-0.5 rounded">
            {title || 'Live'}
          </span>
        )}
      </div>

      {/* Controls Row */}
      <div className="flex items-center justify-between">
        {/* Left Cluster */}
        <div className="flex items-center gap-3">
          {/* Play/Pause */}
          <button
            onClick={onPlayPause}
            aria-label={isPlaying ? 'Pause playback' : 'Play video'}
            className="p-2 rounded-xl transition-all duration-200"
            style={{
              background: 'rgba(124,58,237,0.15)',
              border: '1px solid rgba(124,58,237,0.25)',
              color: '#E2D9F3',
            }}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            )}
          </button>

          {/* Skip Back 10s */}
          <button
            onClick={() => handleSkip(-10)}
            aria-label="Rewind 10 seconds"
            className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-purple-400"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Skip Forward 10s */}
          <button
            onClick={() => handleSkip(10)}
            aria-label="Forward 10 seconds"
            className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-purple-400"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Timestamp */}
          <span className="text-xs font-mono text-gray-400 hidden sm:block">
            <span style={{ color: '#C4B5FD' }}>{fmt(currentTime)}</span>
            <span style={{ color: '#4B3E7A', margin: '0 4px' }}>/</span>
            {duration ? fmt(duration) : '--:--'}
          </span>
        </div>

        {/* Right Cluster */}
        <div className="flex items-center gap-3">
          {/* Quality/Server Selector */}
          {sources.length > 0 && (
            <div className="relative">
              <button
                onClick={() => setShowQualityMenu(!showQualityMenu)}
                aria-label="Stream quality selector"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200"
                style={{
                  background: showQualityMenu ? 'rgba(124,58,237,0.25)' : 'rgba(124,58,237,0.1)',
                  border: '1px solid rgba(124,58,237,0.25)',
                  color: '#C4B5FD',
                }}
              >
                <SettingsIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{selectedQuality || 'Quality'}</span>
              </button>

              {showQualityMenu && (
                <div
                  className="absolute bottom-full mb-2 w-48 p-2 rounded-xl text-xs flex flex-col gap-1"
                  style={{
                    background: 'rgba(15,10,30,0.92)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(124,58,237,0.3)',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.7)',
                  }}
                >
                  {sources.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        onSourceSelect?.(i);
                        setShowQualityMenu(false);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between transition-all duration-200"
                      style={{
                        background: selectedSourceIndex === i ? 'rgba(124,58,237,0.2)' : 'transparent',
                        border: selectedSourceIndex === i ? '1px solid rgba(124,58,237,0.4)' : '1px solid transparent',
                        color: selectedSourceIndex === i ? '#C4B5FD' : '#A1A1AA',
                      }}
                    >
                      <span>{s.quality || `Source ${i + 1}`}</span>
                      {selectedSourceIndex === i && (
                        <Check className="w-3.5 h-3.5" style={{ color: '#8B5CF6' }} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Volume */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="transition-colors text-gray-400 hover:text-purple-400"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-red-400" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-16 h-1 rounded-full appearance-none cursor-pointer"
              style={{ accentColor: '#8B5CF6' }}
              aria-label="Volume level"
            />
            <span className="sr-only">Audio volume</span>
          </div>

          {/* Fullscreen */}
          <button
            onClick={onFullscreenToggle}
            aria-label={isFullscreen ? 'Exit fullscreen mode' : 'Enter fullscreen mode'}
            className="p-2 rounded-xl transition-all duration-200"
            style={{
              background: 'rgba(124,58,237,0.15)',
              border: '1px solid rgba(124,58,237,0.25)',
              color: '#E2D9F3',
            }}
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Theater Mode */}
          <button
            onClick={() => setTheaterMode(t => !t)}
            aria-label={theaterMode ? 'Exit theater mode' : 'Enter theater mode'}
            className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-purple-400"
            title="Theater Mode (T)"
          >
            {theaterMode ? (
              <div className="w-4 h-4 bg-purple-400 rounded-full" />
            ) : (
              <div className="w-4 h-4 border border-gray-400 rounded-full" />
            )}
          </button>

          {/* Lights Out */}
          <button
            onClick={() => setLightsOut(l => !l)}
            aria-label={lightsOut ? 'Enable lights' : 'Lights out mode'}
            className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-purple-400"
            title="Lights Out (L)"
          >
            <div
              className="w-4 h-4 rounded-full"
              style={{
                background: lightsOut ? 'rgba(124,58,237,0.6)' : 'rgba(124,58,237,0.2)',
                boxShadow: lightsOut ? '0 0 8px rgba(124,58,237,0.6)' : 'none',
              }}
            />
          </button>
        </div>
      </div>

      {/* Loading Spinner */}
      {isBuffering && playbackType !== 'embed' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <Loader2
            className="w-14 h-14 animate-spin"
            style={{ color: '#8B5CF6', filter: 'drop-shadow(0 0 12px rgba(139,92,246,0.8))' }}
          />
        </div>
      )}
    </div>
  );
};

Video.displayName = 'Video';
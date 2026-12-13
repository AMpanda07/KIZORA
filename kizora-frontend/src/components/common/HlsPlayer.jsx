import React from 'react';
import Hls from 'hls.js';

/**
 * HLS (m3u8) video player with auto quality selection.
 * Uses hls.js where supported, falls back to native playback (Safari/iOS).
 * onError is kept in a ref so a changing callback never re-inits the stream.
 * Implements network/media error recovery per hls.js best practices.
 */
export function HlsPlayer({ src, poster, autoPlay = false, onError, subtitles, preferredLanguage = 'en' }) {
  const videoRef = React.useRef(null);
  const hlsRef = React.useRef(null);
  const onErrorRef = React.useRef(onError);
  const recoveryAttemptedRef = React.useRef(false);

  React.useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return undefined;

    let hls = null;
    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30,
        maxMaxBufferLength: 600,
        startLevel: -1, // Auto quality
        capLevelToPlayerSize: true,
        manifestLoadingTimeOut: 10000,
        manifestLoadingMaxRetry: 2,
        manifestLoadingRetryDelay: 1000,
        levelLoadingTimeOut: 10000,
        levelLoadingMaxRetry: 4,
        levelLoadingRetryDelay: 1000,
        fragLoadingTimeOut: 20000,
        fragLoadingMaxRetry: 6,
        fragLoadingRetryDelay: 1000,
        fragLoadingLoopThreshold: 3,
        appendErrorMaxRetry: 3,
        appendErrorRetryDelay: 500,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
      hlsRef.current = hls;

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn('[HLS] Fatal network error, attempting recovery...', data.details);
              // Try to recover network error by restarting load
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn('[HLS] Fatal media error, attempting recovery...', data.details);
              // Try to recover media error
              hls.recoverMediaError();
              break;
            default:
              // Cannot recover - destroy and report
              console.error('[HLS] Unrecoverable error:', data.type, data.details);
              hls.destroy();
              hlsRef.current = null;
              if (onErrorRef.current) {
                onErrorRef.current(new Error(`Stream error: ${data.details || data.type}`));
              }
              break;
          }
        } else if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          // Non-fatal network error - hls.js handles retries internally
          console.debug('[HLS] Non-fatal network error:', data.details);
        }
      });

      hls.on(Hls.Events.MANIFEST_LOADED, () => {
        recoveryAttemptedRef.current = false;
      });

    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS (Safari/iOS)
      video.src = src;
    } else if (onErrorRef.current) {
      onErrorRef.current(new Error('HLS playback is not supported in this browser'));
    }

    return () => {
      if (hls) {
        hls.destroy();
        hlsRef.current = null;
      }
    };
  }, [src]);

  // Public API for quality switching (if needed by parent) - prefixed with _ to indicate internal/unused for now
  const _getQualityLevels = React.useCallback(() => {
    return hlsRef.current?.levels || [];
  }, []);

  const _setQuality = React.useCallback((level) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = level;
    }
  }, []);

  const subtitleLangs = Object.keys(subtitles || {});
  const defaultSubtitleLang = subtitleLangs.includes(preferredLanguage)
    ? preferredLanguage
    : subtitleLangs[0];

  // Only set crossOrigin if we have external subtitles (VTT tracks)
  // to avoid breaking streams that don't support CORS
  const needsCrossOrigin = subtitleLangs.length > 0;

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      autoPlay={autoPlay}
      poster={poster}
      className="w-full h-full object-contain bg-black"
      crossOrigin={needsCrossOrigin ? 'anonymous' : undefined}
    >
      {subtitles && Object.entries(subtitles).map(([lang, url]) => (
        <track
          key={lang}
          kind="subtitles"
          src={url}
          srclang={lang}
          label={lang.toUpperCase()}
          default={lang === defaultSubtitleLang}
        />
      ))}
    </video>
  );
}

export default HlsPlayer;
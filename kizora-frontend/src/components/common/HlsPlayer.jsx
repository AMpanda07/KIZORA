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
        backBufferLength: 90,
        // Bigger forward buffer = fewer stalls mid-episode
        maxBufferLength: 45,
        maxMaxBufferLength: 600,
        maxBufferSize: 120 * 1000 * 1000,
        // Prefetch the first fragment while the media element attaches so
        // playback starts as soon as the source is ready (cuts start delay)
        startFragPrefetch: true,
        // Assume a decent connection for the first segments instead of
        // starting at the lowest quality and ramping up
        abrEwmaDefaultEstimate: 1500000,
        startLevel: -1, // Auto quality
        capLevelToPlayerSize: true,
        manifestLoadingTimeOut: 10000,
        manifestLoadingMaxRetry: 2,
        manifestLoadingRetryDelay: 1000,
        levelLoadingTimeOut: 10000,
        levelLoadingMaxRetry: 3,
        levelLoadingRetryDelay: 1000,
        fragLoadingTimeOut: 20000,
        fragLoadingMaxRetry: 6,
        fragLoadingRetryDelay: 1000,
        fragLoadingLoopThreshold: 3,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
      hlsRef.current = hls;

      // Recovery is bounded: retry a couple of times, then hand the error to
      // the parent (which can auto-switch to the next server) instead of
      // retrying forever against a dead stream.
      let networkRecoveries = 0;
      let mediaRecoveries = 0;
      const reportFatal = (details) => {
        hls.destroy();
        hlsRef.current = null;
        if (onErrorRef.current) {
          onErrorRef.current(new Error(`Stream error: ${details || 'unknown'}`));
        }
      };

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              if (networkRecoveries < 2) {
                networkRecoveries += 1;
                console.warn(`[HLS] Fatal network error (${data.details}), recovery attempt ${networkRecoveries}/2`);
                hls.startLoad();
              } else {
                console.error('[HLS] Network recovery exhausted:', data.details);
                reportFatal(data.details);
              }
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              if (mediaRecoveries === 0) {
                mediaRecoveries += 1;
                console.warn(`[HLS] Fatal media error (${data.details}), attempting recovery...`);
                hls.recoverMediaError();
              } else {
                console.error('[HLS] Media recovery exhausted:', data.details);
                reportFatal(data.details);
              }
              break;
            default:
              console.error('[HLS] Unrecoverable error:', data.type, data.details);
              reportFatal(data.details);
              break;
          }
        } else if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          // Non-fatal network error - hls.js handles retries internally
          console.debug('[HLS] Non-fatal network error:', data.details);
        }
      });

      // A fresh manifest resets the recovery budget for this stream
      hls.on(Hls.Events.MANIFEST_LOADED, () => {
        networkRecoveries = 0;
        mediaRecoveries = 0;
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS (Safari/iOS)
      video.src = src;
      video.preload = 'auto';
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
      preload="auto"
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
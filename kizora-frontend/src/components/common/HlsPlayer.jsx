import React from 'react';
import Hls from 'hls.js';

/**
 * HLS (m3u8) video player with auto quality selection.
 * Uses hls.js where supported, falls back to native playback (Safari/iOS).
 * onError is kept in a ref so a changing callback never re-inits the stream.
 */
export function HlsPlayer({ src, poster, autoPlay = false, onError, subtitles, preferredLanguage = 'en' }) {
  const videoRef = React.useRef(null);
  const onErrorRef = React.useRef(onError);

  React.useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return undefined;

    let hls = null;
    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal && onErrorRef.current) {
          onErrorRef.current(new Error(`Stream error: ${data.details || data.type}`));
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
    } else if (onErrorRef.current) {
      onErrorRef.current(new Error('HLS playback is not supported in this browser'));
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src]);

  const subtitleLangs = Object.keys(subtitles || {});
  const defaultSubtitleLang = subtitleLangs.includes(preferredLanguage)
    ? preferredLanguage
    : subtitleLangs[0];

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      autoPlay={autoPlay}
      poster={poster}
      className="w-full h-full object-contain bg-black"
      crossOrigin="anonymous"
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

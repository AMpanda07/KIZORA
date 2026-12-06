import React from 'react';
import { getSourcePlaybackType, isBrowserPlayableEmbedSource } from './lib/watchEmbedFallback';

/**
 * MediaSource – Abstracts HLS, MP4, and iframe embed sources.
 * Determines the correct playback method and returns the appropriate source.
 */
export const MediaSource = ({
  source,
  onSourceChange,
  servers,
  onServerChange,
}) => {
  const [playbackType, setPlaybackType] = React.useState('hls');
  const [selectedServer, setSelectedServer] = React.useState(null);

  const analyzeSource = React.useCallback((src) => {
    if (!src) return { type: 'unknown', url: null };

    const url = typeof src === 'string' ? src : src.url;
    if (!url) return { type: 'unknown', url: null };

    const type = getSourcePlaybackType(url);
    return { type, url };
  }, []);

  const handleServerSelect = React.useCallback(async (server) => {
    setSelectedServer(server);

    if (onServerChange) {
      onServerChange({
        ...server,
        url: server.url,
        type: getSourcePlaybackType(server.url),
      });
    }
  }, [onServerChange]);

  // Auto-select first available server on mount
  React.useEffect(() => {
    if (servers && servers.length > 0 && !selectedServer) {
      const first = servers[0];
      setSelectedServer(first);
      if (onServerChange) {
        onServerChange(first);
      }
    }
  }, [servers, selectedServer, onServerChange]);

  return {
    playbackType,
    selectedServer,
    analyzeSource,
    handleServerSelect,
    isEmbed: isBrowserPlayableEmbedSource(source),
  };
};

MediaSource.displayName = 'MediaSource';
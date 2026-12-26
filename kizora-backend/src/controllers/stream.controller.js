const { getAnimeInfoWithFallback } = require('../utils/metadata');
const { resolveStream, providerManager } = require('../services/provider.service');
const { isDeadEmbedHost } = require('../providers/ProviderManager');
const { getStreamSource } = require('../services/streamSources');

// Prevent Service Worker from caching stream responses (streams are ephemeral per episode/language)
const STREAM_NO_CACHE_HEADERS = {
  'Cache-Control': 'no-cache, no-store, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0'
};

/**
 * Controller: getLiveStreamSources
 * Resolves stream sources across the 5 providers using sequential per-episode fallback.
 * Falls back to HLS CDN streams when all providers fail.
 */
const getLiveStreamSources = async (req, res) => {
  let animeId = req.params.animeId;
  let episodeNum = req.params.episodeNumber ? parseInt(req.params.episodeNumber, 10) : null;

  const rawId = req.params.id || req.params.episodeId || '';
  if (!animeId && rawId) {
    const compoundMatch = rawId.match(/^(\d+)-ep-(\d+)$/);
    if (compoundMatch) {
      animeId = compoundMatch[1];
      episodeNum = parseInt(compoundMatch[2], 10);
    } else {
      animeId = rawId;
      episodeNum = 1;
    }
  }

  if (!animeId) {
    return res.set(STREAM_NO_CACHE_HEADERS).status(400).json({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Anime ID and episode number are required.'
      }
    });
  }

  if (!episodeNum || isNaN(episodeNum) || episodeNum < 1) {
    return res.set(STREAM_NO_CACHE_HEADERS).status(400).json({
      success: false,
      error: {
        code: 'INVALID_EPISODE_NUMBER',
        message: `Invalid episode number: ${req.params.episodeNumber}`
      }
    });
  }

  try {
    // 1. Resolve Anime Metadata
    let info = await getAnimeInfoWithFallback(animeId).catch(() => null);
    if (!info || !info.title) {
      info = { title: `Anime ${animeId}`, japaneseTitle: '', synonyms: [] };
    }

    const forceProvider = req.query.server || null;
    const language = req.query.language || 'sub';

    // 2. Resolve Stream sequentially across providers for this episode ONLY
    let streamResult = await resolveStream(animeId, episodeNum, info, language, 'default', forceProvider);

    // If primary URL is valid (not a dead embed host), use it
    if (streamResult && streamResult.success && streamResult.url && !isDeadEmbedHost(streamResult.url)) {
      const resolvedType = streamResult.type || (streamResult.url.includes('.m3u8') ? 'hls' : 'iframe');
      return res.set(STREAM_NO_CACHE_HEADERS).status(200).json({
        success: true,
        animeId: String(animeId),
        episodeNumber: episodeNum,
        provider: streamResult.provider,
        language: streamResult.language || language,
        url: streamResult.url,
        type: resolvedType,
        isIframe: resolvedType === 'hls' || resolvedType === 'mp4' ? false : streamResult.isIframe !== false,
        sources: streamResult.sources || (resolvedType === 'hls' ? [{ url: streamResult.url, isM3U8: true }] : []),
        servers: streamResult.servers || [],
        subtitles: streamResult.subtitles || {}
      });
    }

    // Primary URL is dead or missing — promote the first server from the array that isn't dead
    if (streamResult && streamResult.success && streamResult.servers && streamResult.servers.length > 0) {
      // Find first non-dead server
      const validServer = streamResult.servers.find(s => s && s.url && !isDeadEmbedHost(s.url));
      if (validServer) {
        const validType = validServer.type || (validServer.url.includes('.m3u8') ? 'hls' : 'iframe');
        return res.set(STREAM_NO_CACHE_HEADERS).status(200).json({
          success: true,
          animeId: String(animeId),
          episodeNumber: episodeNum,
          provider: streamResult.provider,
          language: streamResult.language || language,
          url: validServer.url,
          type: validType,
          isIframe: validType === 'hls' || validType === 'mp4' ? false : validServer.isIframe !== false,
          sources: streamResult.sources.filter(s => s && s.url && !isDeadEmbedHost(s.url)) || [],
          servers: streamResult.servers.filter(s => s && s.url && !isDeadEmbedHost(s.url)) || [],
          subtitles: streamResult.subtitles || {}
        });
      }
      // All servers in the array are dead, will fall through to HLS CDN
      console.log(`[FALLBACK] All servers from ${streamResult.provider} are dead embed hosts`);
    }

    // 3. Fallback to HLS CDN when all providers fail (playlist is
    // aliveness-probed inside getStreamSource; dead CDNs return success:false)
    console.log(`[FALLBACK] All providers failed, using HLS CDN fallback for anime ${animeId} ep ${episodeNum}`);
    const hlsSource = await getStreamSource(animeId, episodeNum, info);

    if (hlsSource && hlsSource.success) {
      const hlsType = hlsSource.type || 'hls';
      return res.set(STREAM_NO_CACHE_HEADERS).status(200).json({
        success: true,
        animeId: String(animeId),
        episodeNumber: episodeNum,
        provider: hlsSource.provider,
        language: hlsSource.language || language,
        url: hlsSource.url,
        type: hlsType,
        isIframe: hlsType === 'hls' || hlsType === 'mp4' ? false : hlsSource.isIframe !== false,
        sources: hlsSource.sources || [],
        servers: hlsSource.servers || [],
        subtitles: streamResult?.subtitles || hlsSource.subtitles || {}
      });
    }

    // All providers and HLS fallback failed
    return res.set(STREAM_NO_CACHE_HEADERS).status(404).json({
      success: false,
      error: {
        code: 'EPISODE_STREAM_UNAVAILABLE',
        message: `No playable stream available for Episode ${episodeNum} of "${info.title || animeId}".`,
        animeId: String(animeId),
        episodeNumber: episodeNum
      },
      attempted: [...(streamResult?.attemptedProviders || []), { provider: 'hls-cdn', status: 'fallback-attempted' }]
    });

  } catch (e) {
    console.error(`[STREAM CONTROLLER] Error: ${e.message}`);
    
    // Try HLS fallback on error
    try {
      const fallbackInfo = { title: `Anime ${animeId}` };
      const hlsSource = await getStreamSource(animeId, episodeNum || 1, fallbackInfo);

      if (hlsSource && hlsSource.success) {
        return res.set(STREAM_NO_CACHE_HEADERS).status(200).json({
          success: true,
          animeId: String(animeId),
          episodeNumber: episodeNum,
          provider: 'hls-cdn-fallback',
          language: hlsSource.language || 'sub',
          url: hlsSource.url,
          type: 'hls',
          isIframe: false,
          sources: hlsSource.sources || [],
          servers: hlsSource.servers || [],
          subtitles: hlsSource.subtitles || {},
          fallback: true
        });
      }
    } catch (fbErr) {
      console.error(`[FALLBACK] HLS fallback also failed: ${fbErr.message}`);
    }

    return res.set(STREAM_NO_CACHE_HEADERS).status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Internal server error',
        animeId: String(animeId),
        episodeNumber: episodeNum
      }
    });
  }
};

/**
 * Controller: invalidateStreamCache
 * Invalidates cached broken stream for an episode
 */
const invalidateStreamCache = (req, res) => {
  const { animeId, episodeNumber } = req.params;
  const language = req.query.language || 'sub';
  providerManager.invalidateStreamCache(animeId, episodeNumber, language);
  return res.set(STREAM_NO_CACHE_HEADERS).status(200).json({ success: true, message: `Cache invalidated for anime ${animeId} Ep ${episodeNumber} lang ${language}` });
};

/**
 * Controller: getAvailableServers
 * Runs a lightweight check or diagnostic to return available providers for an episode
 */
const getAvailableServers = async (req, res) => {
  const { animeId, episodeNumber } = req.params;
  const episodeNum = parseInt(episodeNumber, 10) || 1;

  const language = req.query.language || 'sub';

  try {
    let info = await getAnimeInfoWithFallback(animeId).catch(() => null);
    if (!info || !info.title) {
      info = { title: `Anime ${animeId}`, japaneseTitle: '', synonyms: [] };
    }

    // Use the diagnostic method to see which providers have the episode
    // (language-aware: dub/hindi availability differs per provider)
    const diagnostic = await providerManager.runDiagnostic(animeId, episodeNum, info, language);
    
    // Filter to only successful providers
    const servers = diagnostic.results
      .filter(d => d.success)
      .map(d => ({
        id: d.provider,
        name: d.provider.charAt(0).toUpperCase() + d.provider.slice(1),
        available: true,
        priority: d.priority
      }));

    return res.set(STREAM_NO_CACHE_HEADERS).status(200).json({
      success: true,
      animeId,
      episodeNumber: episodeNum,
      servers
    });
  } catch (e) {
    console.error(`[STREAM CONTROLLER] Error fetching servers:`, e);
    return res.set(STREAM_NO_CACHE_HEADERS).status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Internal server error' } });
  }
};

module.exports = { getLiveStreamSources, invalidateStreamCache, getAvailableServers };

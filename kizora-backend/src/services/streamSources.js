/**
 * Streaming Sources Fallback Configuration
 *
 * PHASE 5 FIX: This module no longer fabricates stream URLs.
 *
 * Previously it invented DramaHot/One Piece playlist URLs from an anime ID
 * and episode number ("known working patterns") and served them after a
 * single aliveness probe. Those patterns are guesses about a third-party
 * CDN's layout - when the guess is wrong the player spins forever on a
 * 404 HTML page or, worse, plays the wrong show. Hardcoded per-anime
 * special cases (One Piece) and sample videos (Big Buck Bunny) have been
 * removed entirely.
 *
 * The only supported fallback now is an EXPLICITLY configured playlist
 * template, set by an operator who knows the real URL scheme:
 *
 *   FALLBACK_HLS_TEMPLATE=https://cdn.example.com/anilist/{animeId}/{episode}.m3u8
 *
 * Even then, every resolved URL is aliveness-probed (HTTP 200 + m3u8
 * signature) before being served. With no template configured - the
 * default - getStreamSource reports unavailability honestly so the API
 * can return a proper 404 instead of a dead playlist.
 */

const axios = require('axios');

// Optional operator-configured fallback template. Must contain {animeId}
// and {episode} placeholders. Unset by default: no fallback is served.
const FALLBACK_HLS_TEMPLATE = process.env.FALLBACK_HLS_TEMPLATE || '';

// Probe cache so a dead playlist isn't re-requested on every failing stream
// resolution (all-provider paths are already slow).
const probeCache = new Map(); // url -> { alive, expiry }
const PROBE_TTL = 60 * 1000;
const PROBE_TIMEOUT = 5000;

/**
 * Verify an HLS playlist is actually live (HTTP 200 + m3u8 signature).
 * A 404 HTML page or an unreachable host both count as dead.
 */
const probeM3u8 = async (url) => {
  const cached = probeCache.get(url);
  if (cached && Date.now() < cached.expiry) return cached.alive;

  let alive = false;
  try {
    const res = await axios.get(url, {
      timeout: PROBE_TIMEOUT,
      maxRedirects: 2,
      validateStatus: () => true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': '*/*',
      },
    });
    const body = typeof res.data === 'string' ? res.data : '';
    const contentType = String(res.headers['content-type'] || '').toLowerCase();
    alive = res.status === 200 &&
      (contentType.includes('mpegurl') || body.trimStart().startsWith('#EXTM3U'));
  } catch {
    alive = false;
  }

  probeCache.set(url, { alive, expiry: Date.now() + PROBE_TTL });
  return alive;
};

/**
 * Get stream source for a specific anime episode.
 *
 * Returns { success: false } unless an operator-configured fallback
 * template exists AND the resolved playlist probes alive. Never returns
 * a URL that was not verified in this process's recent past (60s TTL).
 */
const getStreamSource = async (animeId, episode, metadata = {}) => {
  // No configured fallback: report unavailable instead of inventing a URL.
  if (!FALLBACK_HLS_TEMPLATE) {
    return { success: false, reason: 'no_fallback_source_configured' };
  }

  // Template must be usable for this request.
  if (!FALLBACK_HLS_TEMPLATE.includes('{animeId}') || !FALLBACK_HLS_TEMPLATE.includes('{episode}')) {
    console.warn('[streamSources] FALLBACK_HLS_TEMPLATE is missing {animeId}/{episode} placeholders');
    return { success: false, reason: 'invalid_fallback_template' };
  }

  const ep = parseInt(episode, 10) || 1;
  const id = animeId || metadata._id;
  if (!id) {
    return { success: false, reason: 'missing_anime_id' };
  }

  const url = FALLBACK_HLS_TEMPLATE
    .replace('{animeId}', encodeURIComponent(String(id)))
    .replace('{episode}', encodeURIComponent(String(ep)));

  // Never serve an unverified playlist - a dead URL only produces a
  // spinning player with no error to react to.
  if (!(await probeM3u8(url))) {
    console.log(`[streamSources] Fallback CDN playlist is dead: ${url}`);
    return { success: false, reason: 'fallback_playlist_dead' };
  }

  return {
    success: true,
    provider: 'fallback-cdn',
    type: 'hls',
    url,
    isIframe: false,
    language: 'sub',
    sources: [{ url, quality: 'default', format: 'm3u8' }],
    servers: [{ name: 'Fallback CDN', url, type: 'hls', priority: 1, audioLanguage: 'sub' }],
    subtitles: {}
  };
};

module.exports = {
  getStreamSource,
  probeM3u8
};

/**
 * watchEmbedFallback.js
 * Determines playback type and browser-playable embeds for fallback support.
 */

export const HLS_EXTENSIONS = ['.m3u8'];
export const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.avi', '.mov', '.mkv'];

export const BROWSER_PLAYABLE_EMBED_PATTERNS = [
  '/embed',
  'display=embed',
  'player.php',
  '/iframe/',
  'youtube.com/embed',
  'youtube.com/watch',
  'vimeo.com/video',
  'dailymotion.com/embed',
  'oload.web',
  'botscene.net',
  'dramanime.tv',
  'animepahe.com',
];

/**
 * getSourcePlaybackType - Determine if a URL is HLS, MP4, or embed
 */
export function getSourcePlaybackType(url) {
  if (!url || typeof url !== 'string') return 'unknown';

  const lowerUrl = url.toLowerCase();

  for (const ext of HLS_EXTENSIONS) {
    if (lowerUrl.endsWith(ext)) return 'hls';
  }

  for (const ext of VIDEO_EXTENSIONS) {
    if (lowerUrl.endsWith(ext)) return 'mp4';
  }

  if (BROWSER_PLAYABLE_EMBED_PATTERNS.some(p => lowerUrl.includes(p))) {
    return 'embed';
  }

  // Check for direct video MIME types
  if (lowerUrl.startsWith('data:video/')) {
    return 'mp4';
  }

  return 'unknown';
}

/**
 * isBrowserPlayableEmbedSource - Check if source is a browser-playable iframe embed
 */
export function isBrowserPlayableEmbedSource(source) {
  const url = typeof source === 'string' ? source : source?.url;
  if (!url) return false;

  const lowerUrl = url.toLowerCase();
  return BROWSER_PLAYABLE_EMBED_PATTERNS.some(pattern => lowerUrl.includes(pattern));
}

/**
 * chooseBrowserPlayableEmbed - Select a browser-playable embed as fallback
 */
export function chooseBrowserPlayableEmbed(candidates, prefer = 'iframe') {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }

  // Filter to browser-playable sources
  const playable = candidates.filter(c => isBrowserPlayableEmbedSource(c));

  if (playable.length === 0) {
    return null;
  }

  // Return based on preference
  if (prefer === 'iframe' && playable.some(p => isBrowserPlayableEmbedSource(p, 'iframe'))) {
    return playable.find(p => p.isIframe) || playable[0];
  }

  if (prefer === 'auto') {
    // Prefer iframe embeddings, then direct MP4/HLS
    const iframe = playable.find(p => isBrowserPlayableEmbedSource(p, 'iframe'));
    if (iframe) return iframe;
    return playable.find(p => getSourcePlaybackType(p.url) === 'mp4');
  }

  return playable[0];
}

/**
 * hasExpiredEmbeddedToken - Check if an iframe token has expired
 */
export function hasExpiredEmbeddedToken(embedUrl) {
  if (!embedUrl) return false;

  const tokenMatch = embedUrl.match(/[?&]token=([^&]+)/);
  if (!tokenMatch) return false;

  const token = atob(tokenMatch[1]);

  // Check for expiration field in JWT-like tokens
  const expMatch = token.match(/"exp":\s*(\d+)/);
  if (expMatch) {
    const exp = parseInt(expMatch[1], 10) * 1000;
    return Date.now() > exp;
  }

  return false;
}

/**
 * sanitizeEmbedUrl - Remove tracking parameters from embed URLs
 */
export function sanitizeEmbedUrl(url) {
  try {
    const urlObj = new URL(url);
    // Remove common tracking parameters
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'ref', 'referrer'];
    trackingParams.forEach(param => {
      urlObj.searchParams.delete(param);
    });
    return urlObj.toString();
  } catch {
    return url;
  }
}
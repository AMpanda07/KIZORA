/**
 * DirectCdnAdapter - DISABLED / UNSUPPORTED (Phase 1 repair)
 *
 * ============================================================
 * STATUS: UNSUPPORTED - DO NOT USE IN PRODUCTION RESOLUTION
 * ============================================================
 *
 * This adapter scrapes external anime sites (hianimez.org, aniwatchtv.ws)
 * to discover player hashes, then builds direct CDN URLs (cdn.anipixcdn.co).
 * It is DISABLED from normal production resolution because:
 *
 *   1. It depends on external site slug mapping that is unreliable and
 *      rate-limited - episode hashes are discovered by scraping external
 *      site JavaScript, not from verified metadata.
 *
 *   2. Hash patterns are speculative - multiple regex patterns are tried
 *      against unknown page structures; the first match is used without
 *      verifying it actually corresponds to the requested episode.
 *
 *   3. Unknown probe results are not definitively rejected as playback.
 *      A HEAD probe returning unknown status was previously accepted as
 *      verified playback - this must not happen.
 *
 *   4. Generated CDN URLs are treated as genuine stream sources without
 *      genuine episode mapping verification - there is no mechanism to
 *      confirm the hash maps to the correct anime/episode.
 *
 * Per Phase 1 requirements:
 *   - Do not generate anime or episode identifiers.
 *   - Do not invent CDN paths.
 *   - Do not accept an unknown probe result as verified playback.
 *   - Disable from normal production resolution until a legitimate source
 *     mapping exists.
 *
 * This file is PRESERVED for potential future development but must remain
 * excluded from the active adapter rotation in ProviderManager.js.
 *
 * If a legitimate integration is established in the future, this adapter
 * must be re-implemented to require genuine episode mapping and verified
 * stream metadata before returning any stream URL.
 */

const axios = require('axios');
const BaseAdapter = require('../BaseAdapter');
const { isDeadEmbedHost } = require('../embedBlocklist');

// ============================================================================
// PHASE 1 FIX: probeM3u8 now rejects 'unknown' status as invalid
// Previously, unknown probe results (403 bot-walls, network issues) were
// accepted as successful streams, which is incorrect.
// ============================================================================
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

const PROBE_TIMEOUT = 10000;
const HASH_CACHE_TTL = 30 * 60 * 1000; // 30 minutes

// Supported episode page templates for hash discovery
const SITE_CONFIGS = [
  {
    id: 'hianimez',
    baseUrl: 'https://hianimez.org',
    searchUrl: 'https://hianimez.org/search',
    episodePagePattern: (slug, ep) => `https://hianimez.org/watch/${slug}/${ep}`,
    hashPatterns: [
      // Standard AniPix player pattern
      /[a-zA-Z0-9_-]{6,}/,
    ],
  },
  {
    id: 'aniwatch',
    baseUrl: 'https://aniwatchtv.ws',
    searchUrl: 'https://aniwatchtv.ws/search',
    episodePagePattern: (slug, ep) => `https://aniwatchtv.ws/watch/${slug}-episode-${ep}`,
    hashPatterns: [
      /[a-zA-Z0-9_-]{6,}/,
    ],
  },
];

class DirectCdnAdapter extends BaseAdapter {
  constructor() {
    super('direct-cdn', 9); // Lowest priority, final fallback (DISABLED)
    this.capabilities = ['STREAM_PROVIDER']; // Theoretical - adapter is disabled
    this.client = axios.create({
      timeout: PROBE_TIMEOUT,
      headers: BROWSER_HEADERS,
      validateStatus: () => true,
    });

    this.hashCache = new Map();
    this.slugCache = new Map();
  }

  /**
   * Discover anime slug from external site search using title
   * This is the most expensive operation - cached for 6 hours
   */
  async searchAnime(title, japaneseTitle, synonyms = [], metadata = {}) {
    const searchQuery = title || japaneseTitle;
    if (!searchQuery) return null;

    const cacheKey = searchQuery.toLowerCase();
    const cached = this.slugCache.get(cacheKey);
    if (cached && Date.now() < cached.expiry) {
      return cached.result;
    }

    const normalizedQuery = searchQuery
      .toLowerCase()
      .replace(/[^a-z0-9\s\-]/g, ' ')
      .replace(/\s+/g, '-')
      .substring(0, 50);

    // Try searching each configured site
    for (const site of SITE_CONFIGS) {
      try {
        const searchRes = await this.client.get(site.searchUrl, {
          params: { qp: searchQuery },
          paramsSerializer: { encode: false },
          timeout: 8000
        });

        if (searchRes.status === 200 && searchRes.data) {
          const slug = this.extractSlugFromSearch(searchRes.data, normalizedQuery);
          if (slug) {
            this.slugCache.set(cacheKey, {
              result: `${site.id}:${slug}`,
              expiry: Date.now() + 6 * 60 * 60 * 1000
            });
            return `${site.id}:${slug}`;
          }
        }
      } catch (err) {
        // Continue to next site
      }
    }

    return null;
  }

  /**
   * Extract anime slug from search results page
   */
  extractSlugFromSearch(searchPageHtml, query) {
    if (typeof searchPageHtml !== 'string') return null;

    // Pattern: /watch/SLUG or href="/watch/slug"
    const slugMatch = searchPageHtml.match(/\/watch\/([a-z0-9]+-g[a-z0-9]{4,})\/?/i);
    if (slugMatch) return slugMatch[1];

    // Fallback: look for episode link with query pattern
    const altMatch = searchPageHtml.match(
      new RegExp(`"/watch/${query}[^"]*`, 'i')
    );
    if (altMatch) {
      const fullMatch = altMatch[0];
      const slugMatch2 = fullMatch.match(/\/watch\/([a-z0-9-]+-\w+)/);
      if (slugMatch2) return slugMatch2[1];
    }

    return null;
  }

  /**
   * Discover the player hash by scraping an episode page
   */
  async discoverHash(animeSlug, episodeNumber) {
    const cacheKey = `${animeSlug}:${episodeNumber}`;
    const cached = this.hashCache.get(cacheKey);
    if (cached && Date.now() < cached.expiry) {
      return cached.hash;
    }

    const ep = parseInt(episodeNumber, 10) || 1;

    for (const site of SITE_CONFIGS) {
      const pageUrl = site.episodePagePattern(animeSlug, ep);

      try {
        const res = await this.client.get(pageUrl);

        if (res.status !== 200) continue;

        const body = typeof res.data === 'string' ? res.data : '';

        // Look for AniPix CDN hash patterns
        // The hashes are typically 8-12 alphanumeric characters
        const hashPatterns = [
          /cdn\.anipixcdn\.co\/(?:hls|dub|hindi)\/([a-zA-Z0-9_-]{6,15})\//g,
          /"hls"\s*:\s*"https:\/\/cdn\.anipixcdn\.co\/(?:hls|dub|hindi)\/([a-zA-Z0-9_-]{6,15})/,
          /player[_-]?hls[^=]+=\s*"https:\/\/cdn\.anipixcdn\.co\/(?:hls|dub|hindi)\/([a-zA-Z0-9_-]{6,15})/,
        ];

        for (const pattern of hashPatterns) {
          const matches = [...body.matchAll(pattern)];
          for (const match of matches) {
            const hash = match[1];
            if (hash && hash.length >= 5) {
              this.hashCache.set(cacheKey, { hash, expiry: Date.now() + HASH_CACHE_TTL });
              return hash;
            }
          }
        }
      } catch (err) {
        // Continue to next site
      }
    }

    return null;
  }

  /**
   * Probe CDN M3U8 URL for availability
   *
   * PHASE 1 FIX: Per requirements, 'unknown' probe results (403 bot-walls,
   * network errors, timeouts) are NOT accepted as verified playback.
   * Only definite 'alive' responses are valid.
   *
   * @returns {object} { status: 'alive'|'dead', reason: string }
   */
  async probeM3u8(url) {
    try {
      const res = await this.client.head(url, { maxRedirects: 4 });
      if (res.status >= 500) return { status: 'dead', reason: `server_error_${res.status}` };
      if (res.status === 403) return { status: 'dead', reason: 'bot_wall_403' };
      if (res.status === 404) return { status: 'dead', reason: 'not_found_404' };
      if (res.status === 401) return { status: 'dead', reason: 'unauthorized_401' };

      // Check for valid M3U8 content-type or body signature
      const contentType = String(res.headers['content-type'] || '');
      const body = typeof res.data === 'string' ? res.data : '';

      if (contentType.includes('mpegurl') || body.trimStart().startsWith('#EXTM3U')) {
        return { status: 'alive', reason: 'valid_m3u8' };
      }

      // Response body doesn't look like valid M3U8
      return { status: 'dead', reason: 'invalid_content_type' };
    } catch (err) {
      // Network errors, timeouts, DNS failures are NOT valid playback indicators
      return { status: 'dead', reason: `network_error_${err.code || 'unknown'}` };
    }
  }

  /**
   * Build CDN URL for given hash and language
   */
  buildCdnUrl(hash, language = 'sub') {
    const prefix = language === 'dub' ? 'dub' : language === 'hindi' ? 'hindi' : 'hls';
    return `https://cdn.anipixcdn.co/${prefix}/${hash}/master.m3u8`;
  }

  /**
   * Get stream URL for an episode
   *
   * @param {string} providerAnimeId - Format: "siteId:animeSlug" or just slug
   * @param {number} episodeNumber - Episode number
   */
  async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata = {}, language = 'sub') {
    const ep = parseInt(episodeNumber, 10) || 1;

    // Parse the provider-specific ID
    let animeSlug = providerAnimeId;
    const parts = String(providerAnimeId).split(':');
    if (parts.length === 2) {
      animeSlug = parts[1]; // Extract slug from "site:slug" format
    }

    // Discover the player hash
    const hash = await this.discoverHash(animeSlug, ep);

    if (!hash) {
      console.warn(`[direct-cdn] Hash discovery failed for "${animeSlug}" ep ${ep}`);
      return null;
    }

    // Build CDN URL based on language
    let m3u8Url = this.buildCdnUrl(hash, language);

    // Try sub as fallback if dub/hindi not available
    if (language !== 'sub') {
      const subUrl = this.buildCdnUrl(hash, 'sub');
      const probeResult = await this.probeM3u8(subUrl);

      if (probeResult.status === 'alive') {
        language = 'sub';
        m3u8Url = subUrl;
      }
    }

    // Verify stream availability - CRITICAL: reject 'unknown' probe results
    const probeResult = await this.probeM3u8(m3u8Url);
    if (probeResult.status !== 'alive') {
      console.warn(`[direct-cdn] CD probe failed for ep ${ep}: ${probeResult.reason}`);
      return null;
    }

    return {
      provider: this.name,
      type: 'hls',
      url: m3u8Url,
      isIframe: false,
      sources: [{ url: m3u8Url, isM3U8: true }],
      servers: [{
        id: 'anipixcdn-direct',
        name: language === 'dub' ? 'AniPix CDN (Dub)' : language === 'hindi' ? 'AniPix CDN (Hindi)' : 'AniPix CDN',
        url: m3u8Url,
        type: 'hls',
        priority: 1,
        audioLanguage: language
      }],
      subtitles: {
        english: `https://cdn.anipixcdn.co/hls/${hash}/sub.vtt`,
        japanese: `https://cdn.anipixcdn.co/hls/${hash}/sub.vtt`
      }
    };
  }

  async healthCheck() {
    const base = await super.healthCheck();
    try {
      const res = await this.client.head('https://cdn.anipixcdn.co/hls/test/master.m3u8', {
        timeout: 5000
      });
      return { ...base, status: 'healthy', message: 'CDN accessible' };
    } catch (err) {
      return { ...base, status: 'degraded', message: `CDN probe failed: ${err.message}` };
    }
  }
}

module.exports = DirectCdnAdapter;

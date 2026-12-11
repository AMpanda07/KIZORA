const axios = require('axios');
const BaseAdapter = require('../BaseAdapter');

/**
 * EmbedAnimeAdapter - Priority 1 provider
 *
 * Uses embed-only providers that are purpose-built for third-party players.
 * These accept MAL IDs directly (KIZORA already resolves malId via AniList
 * metadata), so no scraping or extraction is needed - the embed pages render
 * inside the KIZORA player iframe exactly like the old Zephyr/ShortICU/Cloudy
 * servers did, except these hosts are actively maintained.
 *
 * Every server is probed for aliveness before being returned:
 *  - DNS failure / connection refused        -> dropped (host is dead)
 *  - maintenance / error stub in body        -> dropped
 *  - 5xx                                     -> dropped
 *  - 404 for this MAL id                     -> dropped (host lacks this anime)
 *  - alive (2xx/3xx/403 bot-wall) / timeout  -> kept (bot-walls often pass in browsers)
 */

const PROBE_TIMEOUT = 6000;
const PROBE_TTL = 15 * 60 * 1000; // 15 minutes

// Body markers of dead/error stub pages (from the rotted player host family)
const DEAD_BODY_MARKERS = [
  'system is under maintenance',
  'this deployment could not be found',
  'domain is for sale',
  'buy this domain',
];

// Episode-specific error patterns (404 pages that return 200 status)
const EPISODE_ERROR_MARKERS = [
  '404: this page could not be found',
  'next-error-h1',  // Next.js error template
  'not found</',    // Next.js notFound array
];

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

const EMBED_PROVIDERS = [
  {
    id: 'vidlink',
    name: 'Vidlink',
    buildUrl: (malId, ep) => `https://vidlink.pro/anime/${malId}/${ep}/sub`,
    probePath: (malId) => `https://vidlink.pro/anime/${malId}/1/sub`,
  },
  {
    id: '2embed',
    name: '2Embed',
    buildUrl: (malId, ep) => `https://www.2embed.cc/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://www.2embed.cc/embed/anime/${malId}/1`,
  },
  {
    id: 'vidsrc',
    name: 'VidSrc',
    buildUrl: (malId, ep) => `https://vidsrc.xyz/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.xyz/embed/anime/${malId}/1`,
  },
];

class EmbedAnimeAdapter extends BaseAdapter {
  constructor() {
    super('embeds', 1); // Priority 1 - live embed hosts, no scraping required
    this.client = axios.create({ timeout: PROBE_TIMEOUT, headers: BROWSER_HEADERS, validateStatus: () => true });
    // probe cache: `${providerId}:${malId}` -> { status, expiry }
    this.probeCache = new Map();
  }

  /**
   * Resolve MAL id for the requested anime. Prefers metadata.malId (already
   * resolved from AniList - zero network cost); falls back to Jikan title
   * search. ProviderManager passes metadata as the 4th argument.
   */
  async searchAnime(title, japaneseTitle, synonyms = [], metadata = {}) {
    if (metadata.malId) return String(metadata.malId);
    const queries = [title, japaneseTitle, ...(synonyms || [])].filter(Boolean);
    for (const query of queries) {
      try {
        const res = await this.client.get('https://api.jikan.moe/v4/anime', {
          params: { q: String(query).replace(/[^a-zA-Z0-9 :'()!.-]/g, ' ').trim(), limit: 1 },
        });
        const malId = res.data?.data?.[0]?.mal_id;
        if (malId) {
          this.recordSuccess();
          return String(malId);
        }
      } catch (err) {
        console.warn(`[embeds] Jikan search failed for "${query}": ${err.message}`);
      }
    }
    return null;
  }

  /**
   * Probe an embed host for aliveness for a specific MAL id.
   * Returns 'alive' | 'unknown' | 'dead'.
   */
  async probeProvider(provider, malId) {
    const cacheKey = `${provider.id}:${malId}`;
    const cached = this.probeCache.get(cacheKey);
    if (cached && Date.now() < cached.expiry) return cached.status;

    let status = 'unknown';
    try {
      const res = await this.client.get(provider.probePath(malId), { maxRedirects: 4 });
      if (res.status >= 500) {
        status = 'dead';
      } else if (res.status === 404 || res.status === 410) {
        // Host is up but does not carry this anime
        status = 'dead';
      } else {
        const body = typeof res.data === 'string' ? res.data.toLowerCase() : '';
        status = DEAD_BODY_MARKERS.some((m) => body.includes(m)) ? 'dead' : 'alive';
      }
    } catch (err) {
      const code = err.code || '';
      if (['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH'].includes(code)) {
        status = 'dead';
      } else {
        // Timeouts etc: inconclusive - keep the server, order it last
        status = 'unknown';
      }
    }

    this.probeCache.set(cacheKey, { status, expiry: Date.now() + PROBE_TTL });
    return status;
  }

  /**
   * Build iframe stream across live embed providers for a MAL id + episode.
   * Probes each provider for the SPECIFIC episode to catch 404s (e.g., vidlink
   * sometimes lacks high episode numbers for certain anime).
   */
  async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata = {}) {
    const malId = parseInt(metadata.malId, 10) || parseInt(providerAnimeId, 10);
    if (!malId || Number.isNaN(malId)) {
      throw new Error('No MAL id available for embed resolution');
    }
    const ep = parseInt(episodeNumber, 10) || 1;

    // Probe each provider for both anime-level (MAL id) and episode-level aliveness
    const probePromises = EMBED_PROVIDERS.map(async (provider) => {
      // First check if host is alive for this anime (episode 1 probe cache)
      const animeStatus = await this.probeProvider(provider, malId);
      if (animeStatus !== 'alive' && animeStatus !== 'unknown') {
        return { provider, status: animeStatus };
      }

      // Now probe the specific episode to catch 404s per-episode
      const episodeUrl = provider.buildUrl(malId, ep);
      let episodeStatus = 'alive';
      try {
        const res = await this.client.get(episodeUrl, { maxRedirects: 4 });
        if (res.status >= 500) {
          episodeStatus = 'dead';
        } else if (res.status === 404 || res.status === 410 || res.status === 403) {
          // 404 = episode doesn't exist on this host; 403 = region blocked
          episodeStatus = 'dead';
        } else {
          const body = typeof res.data === 'string' ? res.data.toLowerCase() : '';
          // Check for maintenance/error stubs OR episode-level 404 pages
          // vidlink/2embed can return HTTP 200 with a Next.js error template
          const isErrorPage = DEAD_BODY_MARKERS.some(m => body.includes(m)) ||
            EPISODE_ERROR_MARKERS.some(m => body.includes(m));
          if (isErrorPage) {
            episodeStatus = 'dead';
          }
        }
      } catch (err) {
        const code = err.code || '';
        if (['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH'].includes(code)) {
          episodeStatus = 'dead';
        }
      }

      return { provider, status: episodeStatus };
    });

    const results = await Promise.all(probePromises);
    const alive = results.filter(r => r.status === 'alive' || r.status === 'unknown');
    const dead = results.filter(r => r.status === 'dead');

    if (alive.length === 0) {
      throw new Error(`No live embed servers found for MAL ${malId} ep ${ep}. Dead providers: ${dead.map(d => d.provider.id).join(', ')}`);
    }

    const ordered = alive.map(r => r.provider);

    const servers = ordered.map((p, i) => ({
      id: p.id,
      name: p.name,
      url: p.buildUrl(malId, ep),
      type: 'iframe',
      isIframe: true,
      priority: i + 1,
    }));

    // Cache the episode probe results with shorter TTL for accuracy
    servers.forEach((s, i) => {
      this.probeCache.set(`${s.id}:${malId}:${ep}`, { 
        status: 'alive',
        expiry: Date.now() + PROBE_TTL 
      });
    });

    return {
      provider: this.name,
      type: 'iframe',
      isIframe: true,
      url: servers[0].url,
      sources: [],
      servers,
    };
  }

  async healthCheck() {
    const base = await super.healthCheck();
    try {
      await this.client.get('https://vidlink.pro/', { maxRedirects: 2 });
      return { ...base, status: 'healthy', message: 'Embed providers reachable' };
    } catch (err) {
      return { ...base, status: 'degraded', message: `Embed probe failed: ${err.message}` };
    }
  }
}

module.exports = EmbedAnimeAdapter;

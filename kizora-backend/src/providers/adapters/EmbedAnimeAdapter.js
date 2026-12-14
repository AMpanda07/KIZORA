const axios = require('axios');
const BaseAdapter = require('../BaseAdapter');
const { isDeadEmbedHost } = require('../embedBlocklist');

/**
 * EmbedAnimeAdapter - Priority 1 provider
 *
 * Four embed players are returned per episode (the user picks or the frontend
 * auto-hops when one fails to load):
 *  - vidsrc-tv : vidsrc.buzz TV embed keyed by TMDB/IMDb id (api.ani.zip
 *                mappings). Leads ONLY when its SSR probe verified real
 *                per-episode sources; bot-walls our datacenter IP (403).
 *  - vidlink   : MAL-keyed, anime-accurate, carries sub/dub/hindi tracks.
 *  - 2embed    : MAL-keyed; inner player is SSR-checked (broken
 *                vidsrc "movie/MAL+ep" pages get demoted).
 *  - vidsrc-su : MAL-keyed, same family as vidsrc-tv, reachable from our infra.
 *
 * Every server is probed for aliveness before being returned:
 *  - maintenance / error stub in body        -> dropped
 *  - 5xx                                     -> dropped
 *  - 404 for this MAL id                     -> dropped (host lacks this anime)
 *  - 2embed default inner player = "ssr":null vidsrc page -> dropped
 *  - vidsrc SSR metadata with server list    -> kept (real sources exist)
 *  - alive (2xx/3xx/403 bot-wall) / timeout  -> kept (bot-walls often pass in browsers)
 *  - network unreachable from our infra      -> kept as 'unknown' (client may reach it)
 */

const PROBE_TIMEOUT = 6000;
const PROBE_TTL = 15 * 60 * 1000; // 15 minutes

// ani.zip exposes anime-offline-database mappings (MAL/AniList -> TMDB/IMDb)
// plus per-episode TMDB season/episode numbers. TTL is short so episodes of
// ongoing shows appear in the mapping soon after they air.
const ANIZIP_URL = 'https://api.ani.zip/mappings';
const MAPPING_TTL = 30 * 60 * 1000; // 30 minutes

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
    // Last path segment selects the audio track: /sub (Japanese + subs),
    // /dub (English dub) or /hindi (Hindi dub when the title has one).
    buildUrl: (malId, ep, language = 'sub') => {
      const audio = language === 'dub' ? 'dub' : language === 'hindi' ? 'hindi' : 'sub';
      return `https://vidlink.pro/anime/${malId}/${ep}/${audio}`;
    },
    probePath: (malId) => `https://vidlink.pro/anime/${malId}/1/sub`,
  },
  {
    id: '2embed',
    name: '2Embed',
    buildUrl: (malId, ep) => `https://www.2embed.cc/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://www.2embed.cc/embed/anime/${malId}/1`,
  },
  {
    id: 'vidsrc-su',
    name: 'VidSrc SU',
    // Same family as vidsrc-tv but MAL-keyed: real per-episode sources
    // without needing ani.zip mappings, and reachable from our infra
    // (unlike vidsrc.to/.cc/.net which reset datacenter connections).
    buildUrl: (malId, ep) => `https://vidsrc.su/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.su/embed/anime/${malId}/1`,
  },
  // vidsrc.xyz removed: DNS dead from our infra and blocklisted in
  // embedBlocklist.DEAD_EMBED_HOSTS; replaced by the vidsrc-tv server above.
];

// Order for candidates with the same probe status. VidSrc TV leads only when
// its SSR probe verified real per-episode sources ('alive'); otherwise the
// anime-accurate vidlink (sub/dub/hindi) goes first, then the generic
// MAL-keyed embeds. 'unknown' candidates are demoted behind verified ones -
// the frontend auto-hops off an embed that never loads.
const SERVER_PREFERENCE = ['vidsrc-tv', 'vidlink', '2embed', 'vidsrc-su'];

// 2embed's default inner player for anime often points at a vidsrc family
// "movie/{MAL-id}{ep}" page. That movie does not exist (it's an id-concatenation
// artifact), so the player shows "No content available for this title" even
// though the outer 2embed page passes every status/marker probe.
const TWEMBED_BROKEN_INNER_HOSTS = /vidsrc\.buzz|videm\.buzz/;

class EmbedAnimeAdapter extends BaseAdapter {
  constructor() {
    super('embeds', 1); // Priority 1 - live embed hosts, no scraping required
    this.client = axios.create({ timeout: PROBE_TIMEOUT, headers: BROWSER_HEADERS, validateStatus: () => true });
    // probe cache: `${providerId}:${malId}` -> { status, expiry }
    this.probeCache = new Map();
    // ani.zip mapping cache: `${anilistId}` -> { mapping, expiry }
    this.mappingCache = new Map();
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
   * Fetch ani.zip mappings for an AniList id (falls back to MAL id). Returns
   * the mapping object ({ themoviedb_id, imdb_id, episodes: { "1": {...} } })
   * or null when unavailable. Cached for MAPPING_TTL.
   */
  async getAnizipMapping(anilistId, malId) {
    const ids = [];
    if (anilistId) ids.push({ anilist_id: anilistId });
    if (malId && malId !== anilistId) ids.push({ mal_id: malId });

    for (const params of ids) {
      const cacheKey = `anizip:${params.anilist_id || params.mal_id}`;
      const cached = this.mappingCache.get(cacheKey);
      if (cached && Date.now() < cached.expiry) return cached.mapping;

      try {
        const res = await this.client.get(ANIZIP_URL, { params, timeout: 8000 });
        const mapping = res.status === 200 && res.data && res.data.mappings ? res.data : null;
        this.mappingCache.set(cacheKey, { mapping, expiry: Date.now() + MAPPING_TTL });
        if (mapping) return mapping;
      } catch (err) {
        console.warn(`[embeds] ani.zip mapping lookup failed (${JSON.stringify(params)}): ${err.message}`);
      }
    }
    return null;
  }

  /**
   * Probe a vidsrc.buzz embed page. Working pages ship per-episode SSR
   * metadata (`"ssr":{"status":"ok","servers":[...]}`) with real server refs;
   * missing titles ship `"ssr":null` which is exactly the state that renders
   * "No content available for this title".
   * Returns 'alive' | 'unknown' | 'dead'.
   */
  async probeVidsrc(url) {
    try {
      const res = await this.client.get(url, { maxRedirects: 4 });
      if (res.status >= 500 || res.status === 404 || res.status === 410) return 'dead';
      if (res.status === 403) return 'unknown'; // bot-wall: often passes in browsers
      const body = typeof res.data === 'string' ? res.data : '';
      if (DEAD_BODY_MARKERS.some((m) => body.toLowerCase().includes(m))) return 'dead';
      const hasSsrOk = /"ssr":\{"status":"ok"/.test(body);
      const hasServers = /"servers":\[\{/.test(body);
      if (hasSsrOk && hasServers) return 'alive';
      if (/"ssr":null/.test(body)) return 'dead';
      return 'unknown';
    } catch (err) {
      const code = err.code || '';
      if (['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH'].includes(code)) {
        // Reachability varies by region/network; playback happens in the
        // user's browser, so our own network failure is inconclusive.
        return 'unknown';
      }
      return 'unknown';
    }
  }

  /**
   * Build + probe the vidsrc-tv candidate for an episode using ani.zip
   * mappings. Returns { id, name, url, status } or null when no mapping /
   * episode entry exists.
   */
  async buildVidsrcTvCandidate(anilistId, malId, ep) {
    if (!anilistId || Number.isNaN(anilistId)) return null;
    const mapping = await this.getAnizipMapping(anilistId, malId);
    if (!mapping) return null;
    // External ids live inside the nested `mappings` block (with a flat
    // fallback in case the API shape changes).
    const ext = mapping.mappings || {};
    const externalId = ext.themoviedb_id || ext.imdb_id || mapping.themoviedb_id || mapping.imdb_id;
    const epEntry = mapping.episodes ? mapping.episodes[String(ep)] : null;
    if (!externalId || !epEntry || !epEntry.seasonNumber || !epEntry.episodeNumber) return null;
    const url = `https://vidsrc.buzz/embed/tv/${externalId}/${epEntry.seasonNumber}/${epEntry.episodeNumber}`;
    const status = await this.probeVidsrc(url);
    return { id: 'vidsrc-tv', name: 'VidSrc TV', url, status };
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
      } else if (res.status === 404 || res.status === 410 || res.status === 403) {
        // 404 = episode doesn't exist on this host; 403 = region blocked
        // 403 is treated as 'unknown' since bot-walls often pass in browsers
        status = res.status === 403 ? 'unknown' : 'dead';
      } else {
        const body = typeof res.data === 'string' ? res.data.toLowerCase() : '';
        status = DEAD_BODY_MARKERS.some((m) => body.includes(m)) ? 'dead' : 'alive';
      }
    } catch (err) {
      // Reachability varies by region/network: several embed hosts reset
      // datacenter connections but serve real browsers. Playback happens in
      // the user's browser, so our own network failure is inconclusive -
      // keep the server, order it behind verified ones.
      status = 'unknown';
    }

    this.probeCache.set(cacheKey, { status, expiry: Date.now() + PROBE_TTL });
    return status;
  }

  /**
   * Build iframe stream across live embed providers for a MAL id + episode.
   * The vidsrc-tv candidate (TMDB/IMDb-keyed, real per-episode sources) is
   * preferred; MAL-keyed embeds (vidlink, 2embed) act as fallbacks. Each
   * candidate is probed for the SPECIFIC episode before being returned.
   */
  async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata = {}, language = 'sub') {
    const malId = parseInt(metadata.malId, 10) || parseInt(providerAnimeId, 10);
    if (!malId || Number.isNaN(malId)) {
      throw new Error('No MAL id available for embed resolution');
    }
    const ep = parseInt(episodeNumber, 10) || 1;
    const anilistId = parseInt(metadata.anilistId, 10) || parseInt(providerAnimeId, 10) || null;

    const candidates = await Promise.all([
      this.buildVidsrcTvCandidate(anilistId, malId, ep),
      ...EMBED_PROVIDERS.map((provider) => this.probeMalProvider(provider, malId, ep, language)),
    ]);

    const usable = candidates.filter(Boolean);

    // Hosts on the shared embed blocklist (vidsrc.buzz inner-CDN 502s,
    // 2embed.cc broken anime inner player, ...) must never be returned, not
    // even as the primary URL: ProviderManager validates stream.url against
    // the same blocklist and discards the WHOLE payload when it matches -
    // which would also kill the healthy servers in the array below.
    const live = [];
    for (const candidate of usable) {
      if (isDeadEmbedHost(candidate.url)) {
        console.log(`[embeds] Dropping blocklisted host: ${candidate.id} (${new URL(candidate.url).hostname})`);
        continue;
      }
      live.push(candidate);
    }

    const dead = live.filter((c) => c.status === 'dead');

    // Alive (probe-verified) candidates first in SERVER_PREFERENCE order, then
    // 'unknown' ones (bot-walled / unreachable from our infra - they may still
    // play in the user's browser). Dead candidates are dropped entirely.
    const nonDead = live.filter((c) => c.status !== 'dead');
    const byPreference = (a, b) =>
      SERVER_PREFERENCE.indexOf(a.id) - SERVER_PREFERENCE.indexOf(b.id);
    const alive = nonDead.filter((c) => c.status === 'alive').sort(byPreference);
    const unknown = nonDead.filter((c) => c.status === 'unknown').sort(byPreference);

    const ordered = [...alive, ...unknown];

    if (ordered.length === 0) {
      throw new Error(`No live embed servers found for MAL ${malId} ep ${ep}. Dead providers: ${dead.map((d) => d.id).join(', ')}`);
    }

    const servers = ordered.map((c, i) => ({
      id: c.id,
      name:
        c.id === 'vidlink' && language === 'dub'
          ? 'Vidlink (Dub)'
          : c.id === 'vidlink' && language === 'hindi'
            ? 'Vidlink (Hindi)'
            : c.name,
      url: c.url,
      type: 'iframe',
      isIframe: true,
      priority: i + 1,
    }));

    return {
      provider: this.name,
      type: 'iframe',
      isIframe: true,
      url: servers[0].url,
      sources: [],
      servers,
      subtitles: {}, // Embed players carry their own caption menus
    };
  }

  /**
   * Probe a MAL-keyed embed provider (vidlink, 2embed) for a specific
   * episode. Returns { id, name, url, status }.
   */
  async probeMalProvider(provider, malId, ep, language = 'sub') {
    // First check if host is alive for this anime (episode 1 probe cache)
    const animeStatus = await this.probeProvider(provider, malId);
    if (animeStatus !== 'alive' && animeStatus !== 'unknown') {
      return { id: provider.id, name: provider.name, url: provider.buildUrl(malId, ep, language), status: animeStatus };
    }

    // Now probe the specific episode to catch 404s per-episode
    const episodeUrl = provider.buildUrl(malId, ep, language);
    let episodeStatus = 'alive';
    let rawBody = '';
    try {
      const res = await this.client.get(episodeUrl, { maxRedirects: 4 });
      if (res.status >= 500) {
        episodeStatus = 'dead';
      } else if (res.status === 404 || res.status === 410) {
        // 404 = episode doesn't exist on this host; 403 = region blocked
        episodeStatus = 'dead';
      } else if (res.status === 403) {
        // 403 = region blocked or bot-wall; inconclusive - let browser decide
        episodeStatus = 'unknown';
      } else {
        rawBody = typeof res.data === 'string' ? res.data : '';
        const body = rawBody.toLowerCase();
        // Check for maintenance/error stubs OR episode-level 404 pages
        // vidlink/2embed can return HTTP 200 with a Next.js error template
        const isErrorPage = DEAD_BODY_MARKERS.some(m => body.includes(m)) ||
          EPISODE_ERROR_MARKERS.some(m => body.includes(m));
        if (isErrorPage) {
          episodeStatus = 'dead';
        }
      }
    } catch (err) {
      // Same rationale as probeProvider: network-level failures from our
      // infra are inconclusive, the user's browser may still reach the host.
      episodeStatus = 'unknown';
    }

    // Hindi dub not available on this title/host — gracefully degrade to the
    // English dub player (which carries the Hindi audio track in its menu
    // when the title has one) instead of returning a dead page.
    if (episodeStatus === 'dead' && language === 'hindi' && provider.id === 'vidlink') {
      const dubUrl = provider.buildUrl(malId, ep, 'dub');
      return { id: provider.id, name: 'Vidlink (Hindi → Dub)', url: dubUrl, status: 'unknown' };
    }

    // 2embed passes every outer-page probe, but its DEFAULT inner player for
    // anime frequently points at a vidsrc "movie/MAL+ep" page that doesn't
    // exist - the user then sees "No content available for this title" even
    // though /stream returned success. Probe that inner page's SSR state.
    if (episodeStatus === 'alive' && provider.id === '2embed' && rawBody) {
      const match = rawBody.match(/data-src="([^"]+)"/);
      const innerUrl = match && match[1];
      if (innerUrl && TWEMBED_BROKEN_INNER_HOSTS.test(innerUrl)) {
        const innerStatus = await this.probeVidsrc(innerUrl);
        if (innerStatus !== 'alive') {
          episodeStatus = innerStatus === 'dead' ? 'dead' : 'unknown';
        }
      }
    }

    return { id: provider.id, name: provider.name, url: episodeUrl, status: episodeStatus };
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
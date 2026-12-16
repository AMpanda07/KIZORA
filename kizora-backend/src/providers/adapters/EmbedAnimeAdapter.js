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
 *  - vidlink   : MAL-keyed, the only language-aware host - the URL suffix
 *                selects the track (/sub JP, /dub EN, /hindi HI). Its player
 *                page is currently provider-broken (client fetches
 *                http://localhost:8080, fails in any browser); the probe
 *                keeps it as 'unknown' and the frontend hops off it.
 *                The other hosts carry NO language info - their players are
 *                plain Japanese/sub in every request, so for dub/hindi
 *                requests only vidlink is language-compatible (see
 *                audioLanguage tagging in getStream).
 *  - 2embed    : TMDB-keyed via ani.zip mappings (embedtv route, s/e per
 *                episode). The old /embed/anime/{mal}/{ep} route is DEAD:
 *                it now serves a "movie/{mal}{ep}" id-concatenation page
 *                (verified 2026-12: anime/21/1 -> vidsrc.buzz movie 211
 *                "Berlin is in Germany"), so MAL-keyed URLs are never built.
 *  - vidsrc-su : MAL-keyed, same family as vidsrc-tv, reachable from our infra.
 *
 * Every server is probed for aliveness before being returned:
 *  - maintenance / error stub in body                      -> dropped
 *  - 5xx / 404 / 410                                       -> dropped
 *  - 2embed embedtv page keyed to the wrong title, or carrying
 *    a movie/{digits} inner player (the rot signature)     -> dropped
 *  - vidsrc SSR metadata with server list                  -> kept (real sources exist)
 *  - alive (2xx/3xx/403 bot-wall) / timeout                -> kept (bot-walls often pass in browsers)
 *  - network unreachable from our infra                    -> kept as 'unknown' (client may reach it)
 */

const PROBE_TIMEOUT = 6000;
const PROBE_TTL = 15 * 60 * 1000; // 15 minutes

// ani.zip exposes anime-offline-database mappings (MAL/AniList -> TMDB/IMDb)
// plus per-episode TMDB season/episode numbers. TTL is short so episodes of
// ongoing shows appear in the mapping soon after they air.
const ANIZIP_URL = 'https://api.ani.zip/mappings';
const MAPPING_TTL = 30 * 60 * 1000; // 30 minutes
// Failed/empty mapping lookups are cached only briefly: a title ani.zip does
// not know YET (or a transient ani.zip hiccup) must start resolving as soon
// as the mapping appears, instead of being locked out for the full TTL.
const MAPPING_MISS_TTL = 60 * 1000; // 1 minute

// Body markers of dead/error stub pages (from the rotted player host family)
const DEAD_BODY_MARKERS = [
  'system is under maintenance',
  'this deployment could not be found',
  'domain is for sale',
  'buy this domain',
];

// Episode-specific error patterns (404 pages that return 200 status)
// NOTE: vidlink.pro ships the Next.js error template (incl. 'next-error-h1'
// CSS and '404: this page could not be found') inside *every* page shell -
// valid episode IDs and bogus IDs return byte-for-byte identical HTML, so
// these markers cannot distinguish a real 404. They are removed here to stop
// falsely killing vidlink (and every other Next.js embed host). vidlink's
// own player pipeline is provider-side broken (fetches http://localhost:8080
// which fails in any real browser); it stays in the list as 'unknown' so the
// frontend watchdog can hop off it if it never loads.
const EPISODE_ERROR_MARKERS = [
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
    id: 'vidsrc-su',
    name: 'VidSrc SU',
    // Same family as vidsrc-tv but MAL-keyed: real per-episode sources
    // without needing ani.zip mappings, and reachable from our infra
    // (unlike vidsrc.to/.cc/.net which reset datacenter connections).
    buildUrl: (malId, ep) => `https://vidsrc.su/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.su/embed/anime/${malId}/1`,
  },
  {
    id: 'vidsrc-vn',
    name: 'VidSrc VN',
    // Vietnamese mirror of vidsrc family - MAL-keyed, often reachable when others fail
    buildUrl: (malId, ep) => `https://vidsrc.vn/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.vn/embed/anime/${malId}/1`,
  },
  {
    id: 'vidsrc-to',
    name: 'VidSrc TO',
    // Alternative vidsrc domain - MAL-keyed
    buildUrl: (malId, ep) => `https://vidsrc.to/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.to/embed/anime/${malId}/1`,
  },
  {
    id: 'vidsrc-cc',
    name: 'VidSrc CC',
    // Another vidsrc mirror - MAL-keyed
    buildUrl: (malId, ep) => `https://vidsrc.cc/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.cc/embed/anime/${malId}/1`,
  },
  {
    id: 'vidsrc-net',
    name: 'VidSrc NET',
    // Another vidsrc mirror - MAL-keyed
    buildUrl: (malId, ep) => `https://vidsrc.net/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.net/embed/anime/${malId}/1`,
  },
  {
    id: 'vidsrc-xyz-alt',
    name: 'VidSrc XYZ',
    // Another vidsrc domain variant - MAL-keyed (different from dead vidsrc.xyz)
    buildUrl: (malId, ep) => `https://vidsrc.xyz/embed/anime/${malId}/${ep}`,
    probePath: (malId) => `https://vidsrc.xyz/embed/anime/${malId}/1`,
  },
  {
    id: 'gogoanime-direct',
    name: 'GogoAnime Direct',
    // Direct embed from gogoanime domain - sometimes provides clean embeds
    buildUrl: (malId, ep) => `https://gogotoon.net/anime/watch/${malId}/episode-${ep}`,
    probePath: (malId) => `https://gogotoon.net/anime/watch/${malId}/episode-1`,
  },
  {
    id: 'gogoanime-vip',
    name: 'GogoAnime VIP',
    // Alternative gogoanime domain
    buildUrl: (malId, ep) => `https://gogoanime.vip/anime/${malId}-episode-${ep}`,
    probePath: (malId) => `https://gogoanime.vip/anime/${malId}-episode-1`,
  },
  {
    id: 'kissanime-rp',
    name: 'KissAnime RP',
    // kissanime.ru mirrors - MAL-keyed format
    buildUrl: (malId, ep) => `https://kissanime-rp.com/ani/${malId}-${ep}`,
    probePath: (malId) => `https://kissanime-rp.com/ani/${malId}-1`,
  },
  // 2embed removed from the MAL-keyed list (2026-12): its /embed/anime/
  // route no longer maps MAL ids to anime - it concatenates mal+ep digits
  // into a TMDB MOVIE id and serves that (anime/21/1 -> movie 211 "Berlin
  // is in Germany", anime/1/1 -> movie 11 "Star Wars"). The live route is
  // the TMDB-keyed /embedtv/{tmdbId}&s={s}&e={e}, built per-episode from
  // the ani.zip mappings in build2embedCandidate() below.
  // vidsrc.xyz removed: DNS dead from our infra and blocklisted in
  // embedBlocklist.DEAD_EMBED_HOSTS; replaced by the vidsrc-tv server above.
];

// Order for candidates with the same probe status. VidSrc TV leads only when
// its SSR probe verified real per-episode sources ('alive'); otherwise the
// anime-accurate vidlink (sub/dub/hindi) goes first, then 2embed's
// TMDB-keyed embedtv player and the MAL-keyed vidsrc-su. 'unknown'
// candidates are demoted behind verified ones - the frontend auto-hops off
// an embed that never loads.
//
// IMPORTANT: vidlink is the ONLY language-aware host (supports /sub, /dub, /hindi).
// All other providers are sub-only. When language='dub' or 'hindi', vidlink servers
// (language-matched) are included FIRST, then sub-only servers as FALLBACK
// (since vidlink's player may be broken). The frontend displays the actual
// server's audioLanguage so the user knows what they're getting.
const SERVER_PREFERENCE = [
  'vidlink',   // Language-aware: serves sub/dub/hindi based on URL suffix
  'vidsrc-tv', // Sub-only (TMDB-keyed)
  '2embed',    // Sub-only (TMDB-keyed)
  'vidsrc-su', // Sub-only (MAL-keyed)
  'vidsrc-vn', // Sub-only (MAL-keyed)
  'vidsrc-to', // Sub-only (MAL-keyed)
  'vidsrc-cc', // Sub-only (MAL-keyed)
  'vidsrc-net',// Sub-only (MAL-keyed)
  'vidsrc-xyz-alt', // Sub-only (MAL-keyed)
  'gogoanime-direct', // Sub-only (MAL-keyed)
  'gogoanime-vip',    // Sub-only (MAL-keyed)
  'kissanime-rp',     // Sub-only (MAL-keyed)
];

// 2embed's OLD /embed/anime/ route served a vidsrc-family "movie/{mal}{ep}"
// page (an id-concatenation artifact). That route is no longer used at all:
// 2embed candidates are TMDB-keyed via build2embedCandidate().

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
      if (cached) {
        // Verified hit: return it. A cached MISS (null) must NOT short-circuit
        // the remaining id fallbacks - ani.zip may not know the AniList id but
        // still map the MAL id, so a miss only skips THIS id, and it expires
        // quickly so newly mapped titles recover instead of being locked out
        // for the full TTL.
        if (cached.mapping && Date.now() < cached.expiry) return cached.mapping;
        if (!cached.mapping && Date.now() < cached.missExpiry) continue;
      }

      try {
        const res = await this.client.get(ANIZIP_URL, { params, timeout: 8000 });
        const mapping = res.status === 200 && res.data && res.data.mappings ? res.data : null;
        // Hits get the full MAPPING_TTL; misses only MAPPING_MISS_TTL.
        // Network errors are never cached - the next request retries ani.zip.
        this.mappingCache.set(cacheKey, mapping
          ? { mapping, expiry: Date.now() + MAPPING_TTL }
          : { mapping: null, missExpiry: Date.now() + MAPPING_MISS_TTL });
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
    // anilistId may be null when metadata carried only a MAL id -
    // getAnizipMapping falls back to the MAL-id lookup.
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
    return { id: 'vidsrc-tv', name: 'VidSrc TV', url, status, audioLanguage: 'sub' };
  }

  /**
   * Build + probe the 2embed candidate for an episode using ani.zip
   * mappings (same source as vidsrc-tv, so no extra request when cached).
   *
   * 2embed's anime is only reachable through its TMDB-keyed TV route:
   *   https://www.2embed.cc/embedtv/{tmdbId}&s={season}&e={episode}
   * The old MAL-keyed /embed/anime/{mal}/{ep} route concatenates mal+ep
   * digits into a TMDB movie id and serves the wrong title (verified
   * 2026-12), so MAL-keyed URLs are never constructed.
   *
   * The probe verifies the page is keyed to THIS tmdb id/season/episode:
   * the raw HTML must reference `embed/tv/{tmdb}/{s}/{e}` or
   * `tmdb={tmdbId}` (2embed's own server dropdown), and must NOT carry a
   * `movie/{digits}` inner player (the concatenation-artifact signature).
   * Returns { id, name, url, status } or null when no usable mapping.
   */
  async build2embedCandidate(anilistId, malId, ep) {
    const mapping = await this.getAnizipMapping(anilistId, malId);
    if (!mapping) return null;
    const ext = mapping.mappings || {};
    const tmdbId = ext.themoviedb_id || mapping.themoviedb_id;
    const epEntry = mapping.episodes ? mapping.episodes[String(ep)] : null;
    if (!tmdbId || !epEntry || !epEntry.seasonNumber || !epEntry.episodeNumber) return null;

    const url = `https://www.2embed.cc/embedtv/${tmdbId}&s=${epEntry.seasonNumber}&e=${epEntry.episodeNumber}`;
    const status = await this.probe2embed(url, tmdbId, epEntry.seasonNumber, epEntry.episodeNumber);
    return { id: '2embed', name: '2Embed', url, status, audioLanguage: 'sub' };
  }

  /**
   * Probe a 2embed embedtv page. Returns 'alive' | 'unknown' | 'dead'.
   * - 5xx/404/410 or error/maintenance markers            -> 'dead'
   * - 403                                                  -> 'unknown' (bot-wall)
   * - 200 but inner player is a movie/{digits} page        -> 'dead' (verified artifact)
   * - 200 keyed to the requested tmdb/s/e                  -> 'alive'
   * - 200 with unrecognizable keying                       -> 'unknown' (let browser decide)
   */
  async probe2embed(url, tmdbId, season, episode) {
    const cacheKey = `2embed:${tmdbId}:${season}:${episode}`;
    const cached = this.probeCache.get(cacheKey);
    if (cached && Date.now() < cached.expiry) return cached.status;

    let status = 'unknown';
    try {
      const res = await this.client.get(url, { maxRedirects: 4 });
      if (res.status >= 500 || res.status === 404 || res.status === 410) {
        status = 'dead';
      } else if (res.status === 403) {
        status = 'unknown'; // bot-wall: often passes in browsers
      } else {
        const body = typeof res.data === 'string' ? res.data : '';
        const lower = body.toLowerCase();
        if (DEAD_BODY_MARKERS.some((m) => lower.includes(m))) {
          status = 'dead';
        } else if (/data-src="[^"]*\/embed\/movie\/\d+/.test(lower)) {
          // Concatenation-artifact signature: inner player is a MOVIE page.
          status = 'dead';
        } else {
          const keyed = body.includes(`embed/tv/${tmdbId}/${season}/${episode}`) ||
            body.includes(`tmdb=${tmdbId}`);
          status = keyed ? 'alive' : 'unknown';
        }
      }
    } catch (err) {
      // Network-level failures from our infra are inconclusive; playback
      // happens in the user's browser (same rationale as probeProvider).
      status = 'unknown';
    }

    this.probeCache.set(cacheKey, { status, expiry: Date.now() + PROBE_TTL });
    return status;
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
   * preferred; the 2embed embedtv candidate (TMDB-keyed) and MAL-keyed
   * embeds (vidlink, vidsrc-su) act as fallbacks. Each candidate is probed
   * for the SPECIFIC episode before being returned.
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
      this.build2embedCandidate(anilistId, malId, ep),
      ...EMBED_PROVIDERS.map((provider) => this.probeMalProvider(provider, malId, ep, language)),
    ]);

    const usable = candidates.filter(Boolean);

    // Hosts on the shared embed blocklist (vidsrc.xyz, zephyrflick.top, ...)
    // must never be returned, not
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

    // LANGUAGE HANDLING: vidlink is the ONLY language-aware host (supports /sub, /dub, /hindi).
    // All other providers are sub-only (Japanese audio). Behavior:
    // - For 'sub' language: include all servers (sub-only ones don't need filtering)
    // - For 'dub'/'hindi': include vidlink servers (language-matched) PLUS sub-only servers as fallback
    //   (since vidlink's player may be broken, we need working sub servers as backup)
    // The frontend displays the actual server's audioLanguage so user knows what they're getting.
    const isDubOrHindi = language !== 'sub';
    
    if (isDubOrHindi) {
      // Separate vidlink servers by their actual audio track
      const vidlinkDub = live.filter(c =>
        c.id === 'vidlink' && c.audioLanguage === 'dub'
      );
      const vidlinkHindi = live.filter(c =>
        c.id === 'vidlink' && c.audioLanguage === 'hindi'
      );
      const vidlinkSub = live.filter(c =>
        c.id === 'vidlink' && c.audioLanguage === 'sub'
      );
      
      // For dub requests: try dub first, then sub (which has Japanese audio)
      // For hindi requests: try hindi first, then sub (which has Japanese audio)
      const primaryVidlink = language === 'dub' ? vidlinkDub : vidlinkHindi;
      
      // Include all vidlink servers in preference order
      const orderedVidlink = [...primaryVidlink, ...vidlinkSub]
        .filter(c => c.status !== 'dead')
        .sort((a, b) => SERVER_PREFERENCE.indexOf(a.id) - SERVER_PREFERENCE.indexOf(b.id));
      
      // Get all sub-only servers (non-vidlink, or vidlink with 'sub' audioLanguage - already included above)
      const subOnlyServers = live.filter(c =>
        c.id !== 'vidlink' && c.status !== 'dead'
      ).sort((a, b) => SERVER_PREFERENCE.indexOf(a.id) - SERVER_PREFERENCE.indexOf(b.id));
      
      // Order: vidlink (language-matched or sub fallback) first, then other sub servers
      const ordered = [...orderedVidlink, ...subOnlyServers];
      
      if (ordered.length === 0) {
        const langLabel = language === 'dub' ? 'English dub' : 'Hindi dub';
        throw new Error(`No ${langLabel} or Japanese sub stream available for MAL ${malId} ep ${ep}.`);
      }

      const servers = ordered.map((c, i) => ({
        id: c.id,
        name: c.id === 'vidlink' && language === 'dub' && c.audioLanguage === 'dub'
          ? 'Vidlink (Dub)'
          : c.id === 'vidlink' && language === 'hindi' && c.audioLanguage === 'hindi'
          ? 'Vidlink (Hindi)'
          : c.audioLanguage === 'sub'
          ? c.name
          : c.name,
        url: c.url,
        type: 'iframe',
        isIframe: true,
        priority: i + 1,
        audioLanguage: c.audioLanguage || 'sub',
      }));

      return {
        provider: this.name,
        type: 'iframe',
        isIframe: true,
        url: servers[0].url,
        sources: [],
        servers,
        subtitles: {},
      };
    }

    // For 'sub' language: include all servers (sub-only ones don't need filtering)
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
      name: c.name,
      url: c.url,
      type: 'iframe',
      isIframe: true,
      priority: i + 1,
      // Actual audio language of this source ('sub' | 'dub' | 'hindi').
      // Vidlink encodes it in the URL; the TMDB-keyed hosts have none ('sub').
      // The frontend uses this to avoid hopping across languages.
      audioLanguage: c.audioLanguage || 'sub',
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
   * Probe a MAL-keyed embed provider (vidlink, vidsrc-su) for a specific
   * episode. Returns { id, name, url, status, audioLanguage }.
   */
  async probeMalProvider(provider, malId, ep, language = 'sub') {
    // First check if host is alive for this anime (episode 1 probe cache)
    const animeStatus = await this.probeProvider(provider, malId);
    if (animeStatus !== 'alive' && animeStatus !== 'unknown') {
      return { id: provider.id, name: provider.name, url: provider.buildUrl(malId, ep, language), status: animeStatus, audioLanguage: provider.id === 'vidlink' ? language : 'sub' };
    }

    // Now probe the specific episode to catch 404s per-episode
    const episodeUrl = provider.buildUrl(malId, ep, language);
    let episodeStatus = 'alive';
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
        const body = typeof res.data === 'string' ? res.data.toLowerCase() : '';
        // Check for maintenance/error stubs OR episode-level 404 pages
        // vidlink can return HTTP 200 with a Next.js error template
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

    // NOTE: a previous version silently swapped a dead /hindi URL for the
    // /dub URL and labeled it "Hindi". Removed - never substitute a different
    // language's source for the selected one. Hindi is served only by
    // vidlink's /hindi route; if that probe fails, no Hindi server is listed
    // and the frontend shows a clear unavailable-language message.

    // Attach the actual audio language this candidate serves so the frontend
    // can gate auto-hop: vidlink is the only language-aware host (URL suffix);
    // its name is language-specific. The TMDB-keyed hosts (vidsrc-tv, 2embed)
    // and vidsrc-su carry no language param - they are plain Japanese/sub
    // players in every request, so they only match 'sub' requests.
    const audioLanguage = provider.id === 'vidlink'
      ? (language === 'dub' ? 'dub' : language === 'hindi' ? 'hindi' : 'sub')
      : 'sub';

    return { id: provider.id, name: provider.name, url: episodeUrl, status: episodeStatus, audioLanguage };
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
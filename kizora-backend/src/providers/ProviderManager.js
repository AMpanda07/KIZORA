const AniwixiAdapter = require('./adapters/AniwixiAdapter');
const FetchStreamAdapter = require('./adapters/FetchStreamAdapter');
const NekosiaAdapter = require('./adapters/NekosiaAdapter');
const AnimeWorldAdapter = require('./adapters/AnimeWorldAdapter');
const EmbedAnimeAdapter = require('./adapters/EmbedAnimeAdapter');
const AnimeVerseAdapter = require('./adapters/AnimeVerseAdapter');

// DirectCdnAdapter is DISABLED from normal production resolution
// It depends on scraping external anime sites (hianimez.org, aniwatchtv.ws)
// for episode hashes, which is unreliable and speculative. It must not be
// used for stream resolution until a legitimate, verified source mapping exists.
// Preserve the module import for potential future use when a proper integration
// is established, but do not include it in the active adapter rotation.
const DirectCdnAdapter = require('./adapters/DirectCdnAdapter');

// AnimeStreamingBoostAdapter and AnimeWorldIndiaAdapter are REMOVED from rotation
// AnimeStreamingBoost: quarantined (untrusted backend)
// AnimeWorldIndia: not configured (no API URL)

const { isDeadEmbedHost } = require('./embedBlocklist');

class ProviderManager {
  constructor() {
    this.adapters = [
      // VERIFIED - Primary stream provider (all languages)
      new EmbedAnimeAdapter(),      // Priority 1 - vidlink.pro (SUB+DUB+HINDI), 2embed.cc (SUB), vidsrc.buzz (SUB)
      // PARTIALLY VERIFIED - probe-gated fallbacks (handled inside EmbedAnimeAdapter)
      // UNVERIFIED - Demoted to P6+, not in active stream resolution
      new AnimeWorldAdapter(),      // Priority 6 - upstream embed finder (host dead: zephyrflick.top)
      new AniwixiAdapter(),         // Priority 7 - WordPress API (catalog gap)
      new FetchStreamAdapter(),     // Priority 8 - AnimeSalt/ToonStream aggregator (catalog gap)
      new AnimeVerseAdapter(),      // Priority 9 - TMDb metadata overlay (catalog gap)
      // DEPRECATED - Metadata only, not a stream provider
      new NekosiaAdapter(),         // Priority 10 - image/asset API only
      // DirectCdnAdapter intentionally omitted (unverified hash discovery)
      // AnimeStreamingBoostAdapter removed (quarantined)
      // AnimeWorldIndiaAdapter removed (not configured)
    ];

    // Bounded concurrency semaphore (MAX_CONCURRENT=3)
    this.MAX_CONCURRENT = 3;
    this._semaphoreActive = 0;
    this._semaphoreQueue = [];

    // In-flight promise deduplication
    this.pendingRequests = new Map();

    // In-memory cache for provider mapping and episodes (15 min TTL)
    this.cache = new Map();
    this.cacheTtlMs = 15 * 60 * 1000;
  }

  /**
   * Acquire a semaphore slot for bounded provider concurrency
   */
  async _acquireSemaphore() {
    if (this._semaphoreActive < this.MAX_CONCURRENT) {
      this._semaphoreActive++;
      return;
    }
    await new Promise(resolve => this._semaphoreQueue.push(resolve));
    this._semaphoreActive++;
  }

  /**
   * Release a semaphore slot
   */
  _releaseSemaphore() {
    const next = this._semaphoreQueue.shift();
    if (next) {
      next(); // transfer slot directly to next waiter
    } else {
      this._semaphoreActive--;
    }
  }

  /**
   * Provider-specific timeouts (ms)
   * Override per-adapter by setting adapter.timeouts = { search, stream }
   */
  _getProviderTimeouts(adapter) {
    const name = typeof adapter === 'string' ? adapter : adapter.name;
    const defaults = { search: 8000, stream: 15000 };
    const overrides = {
      embeds: { search: 10000, stream: 20000 },
      animeworld: { search: 6000, stream: 8000 },
      aniwixi: { search: 6000, stream: 8000 },
      'fetch-stream': { search: 6000, stream: 8000 },
      animeverse: { search: 5000, stream: 8000 },
      nekosia: { search: 5000, stream: 8000 }
    };
    const merged = { ...defaults, ...(overrides[name] || {}) };
    if (typeof adapter === 'object' && adapter.timeouts) {
      Object.assign(merged, adapter.timeouts);
    }
    return merged;
  }

  /**
   * Race a promise against a timeout
   */
  async _withTimeout(promise, ms, label) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    });
    try {
      return await Promise.race([promise, timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Get concurrency configuration
   */
  getConcurrencyConfig() {
    return {
      maxConcurrent: this.MAX_CONCURRENT,
      active: this._semaphoreActive,
      queued: this._semaphoreQueue.length
    };
  }

  /**
   * Get health/cooldown configuration
   */
  getHealthConfig() {
    return {
      cooldownMs: this.adapters[0]?.cooldownMs || 2 * 60 * 1000,
      degradedThreshold: 3
    };
  }

  /**
   * Get all providers sorted by priority and active health
   * Active stream providers: vidlink (P1), 2embed (P2), vidsrc (P3) via EmbedAnimeAdapter
   * Demoted: AnimeWorld (P6), Aniwixi (P7), FetchStream (P8), AnimeVerse (P9)
   * Metadata only: Nekosia (P10)
   */
  getSortedProviders() {
    return [...this.adapters].sort((a, b) => {
      // If one is in cooldown and the other is not, deprioritize the degraded one
      const aCooldown = a.isInCooldown() ? 1 : 0;
      const bCooldown = b.isInCooldown() ? 1 : 0;
      if (aCooldown !== bCooldown) return aCooldown - bCooldown;

      // Otherwise sort by default priority
      return a.priority - b.priority;
    });
  }

  /**
   * Deduplicate concurrent async operations
   */
  async deduplicate(key, fn) {
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key);
    }

    const promise = (async () => {
      try {
        return await fn();
      } finally {
        this.pendingRequests.delete(key);
      }
    })();

    this.pendingRequests.set(key, promise);
    return promise;
  }

  /**
   * Cache helper
   */
  getFromCache(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }
    return entry.value;
  }

  setCache(key, value, ttlMs = this.cacheTtlMs) {
    this.cache.set(key, { value, expiry: Date.now() + ttlMs });
  }

  /**
   * Helper: Get cached provider anime identifier mapping
   */
  getProviderAnimeId(canonicalAnimeId, providerName) {
    const mapping = this.getFromCache(`animeMapping:${canonicalAnimeId}`);
    return mapping ? mapping[providerName] : null;
  }

  /**
   * Helper: Save cached provider anime identifier mapping (24 hr TTL)
   */
  setProviderAnimeId(canonicalAnimeId, providerName, providerAnimeId) {
    const key = `animeMapping:${canonicalAnimeId}`;
    let mapping = this.getFromCache(key) || {};
    mapping[providerName] = providerAnimeId;
    this.setCache(key, mapping, 24 * 60 * 60 * 1000);
  }

  /**
   * Validate stream result from provider adapter
   *
   * PHASE 2 FIX: Enhanced validation based on stream type:
   * - HLS: validates HTTP status, content-type (#EXTM3U), rejects HTML error pages
   * - iframe: validates format but does not assume HTTP 200 proves playback
   *
   * IMPORTANT: Server-side URL validation CANNOT guarantee actual playback.
   * The frontend must retain its startup timeout and server-switch mechanism.
   */
  async validateStreamSource(stream, language = 'sub') {
    if (!stream || !stream.url || typeof stream.url !== 'string') return false;
    const url = stream.url.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) return false;
    if (url.includes('127.0.0.1') || url.includes('localhost')) return false;
    // Check for common error pages
    if (url.endsWith('/404') || url.endsWith('/error')) return false;
    // Reject known-dead embed host families (DNS dead / maintenance stubs)
    if (isDeadEmbedHost(url)) return false;

    // Determine stream type for targeted validation
    const isHls = url.includes('.m3u8') || stream.type === 'hls';
    const isIframe = stream.type === 'iframe' || !isHls && !stream.sources?.length;

    if (isHls) {
      // PHASE 2: HLS-specific validation
      return await this._validateHlsStream(url);
    }

    if (isIframe) {
      // PHASE 2: Iframe validation - check for valid URL format,
      // but do NOT assume HTTP 200 proves playback.
      // Iframe probes cannot guarantee actual playback; the frontend
      // retains its startup timeout and server-switch mechanism.
      return await this._validateIframeSource(url);
    }

    // Default: accept other stream types (mp4, etc.)
    return true;
  }

  /**
   * PHASE 2: Validate HLS stream URL
   * - HTTP response status check
   * - Content-type or #EXTM3U signature validation
   * - Rejects HTML error pages
   * - Bounded timeouts
   * - Distinguishes 403, 404, 5xx and network errors
   */
  async _validateHlsStream(url) {
    try {
      const axios = require('axios');
      const res = await axios.head(url, {
        timeout: 8000,
        maxRedirects: 3,
        validateStatus: () => true,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': '*/*',
        }
      });

      // Distinguish error types
      if (res.status >= 500) {
        console.warn(`[validateHls] Server error ${res.status} for ${url}`);
        return false;
      }
      if (res.status === 403) {
        console.warn(`[validateHls] Bot wall / forbidden 403 for ${url}`);
        return false;
      }
      if (res.status === 404) {
        console.warn(`[validateHls] Not found 404 for ${url}`);
        return false;
      }
      if (res.status === 401) {
        console.warn(`[validateHls] Unauthorized 401 for ${url}`);
        return false;
      }

      // Check for HTML error pages (common when HLS is dead)
      const contentType = String(res.headers['content-type'] || '');
      if (contentType.includes('text/html')) {
        console.warn(`[validateHls] HTML response instead of M3U8 for ${url}`);
        return false;
      }

      // Check for #EXTM3U signature with GET (HEAD may not return a body).
      // A 2xx GET whose body is not a playlist is a hard reject; other GET
      // statuses (e.g. 405/416 on range-limited endpoints) defer to the HEAD.
      try {
        const getRes = await axios.get(url, {
          timeout: 8000,
          maxRedirects: 3,
          validateStatus: () => true,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            'Range': 'bytes=0-1000' // Only fetch first 1KB
          }
        });
        if (getRes.status >= 200 && getRes.status < 300) {
          const respBody = typeof getRes.data === 'string' ? getRes.data : '';
          if (respBody && !respBody.trimStart().startsWith('#EXTM3U')) {
            console.warn(`[validateHls] No #EXTM3U signature for ${url}`);
            return false;
          }
        }
      } catch (e) {
        // Network error during GET is acceptable if HEAD succeeded
      }

      return true;
    } catch (err) {
      console.warn(`[validateHls] Network error validating ${url}: ${err.message}`);
      return false;
    }
  }

  /**
   * PHASE 2: Validate iframe source
   * - Does NOT assume HTTP 200 proves playback
   * - Distinguishes known error pages and dead hosts
   * - Treats inaccessible or ambiguous probes as unknown (not rejected)
   * - Does not reject a browser-accessible embed merely because server-side probing is blocked
   */
  async _validateIframeSource(url) {
    try {
      const axios = require('axios');
      const res = await axios.get(url, {
        timeout: 6000,
        maxRedirects: 4,
        validateStatus: () => true,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        }
      });

      // Check for dead host indicators
      if (res.status >= 500 || res.status === 404 || res.status === 410) {
        return false;
      }

      // Bot wall (403) - ambiguous, keep in list (frontend may reach it)
      if (res.status === 403) {
        return true; // Return true; frontend will handle
      }

      // Check for error/maintenance content in HTML response
      if (typeof res.data === 'string') {
        const lowerBody = res.data.toLowerCase();
        const errorMarkers = [
          'system is under maintenance',
          'this deployment could not be found',
          'site is for sale',
          'domain for sale',
          'not found',
          'error 404',
          '502 bad gateway',
          '503 service unavailable',
        ];

        for (const marker of errorMarkers) {
          if (lowerBody.includes(marker)) {
            console.warn(`[validateIframe] Error marker "${marker}" found in response`);
            return false;
          }
        }
      }

      // Valid iframe response (could be playable in browser)
      return true;
    } catch (err) {
      // Network errors from server-side are inconclusive
      // Playback happens in user's browser, so keep the candidate
      return true;
    }
  }

  /**
   * Filter dead embed servers out of a stream payload.
   * PHASE 2: validation is async (network probes), so this is async too.
   */
  async filterServers(servers) {
    if (!Array.isArray(servers)) return [];
    const checked = await Promise.all(servers.map(async (s) => {
      if (!s || typeof s.url !== 'string') return null;
      try {
        return (await this.validateStreamSource(s)) ? s : null;
      } catch (err) {
        console.warn(`[filterServers] Validation threw for ${s.url}: ${err.message}`);
        return null;
      }
    }));
    return checked.filter(Boolean);
  }

  /**
   * Invalidate cached stream for an episode (e.g. upon playback error)
   */
  invalidateStreamCache(animeId, episodeNumber, language = 'sub', quality = 'default') {
    const epNum = Math.max(1, parseInt(episodeNumber, 10)) || 1;
    const key = `stream:${animeId}:${epNum}:${language}:${quality}`;
    this.cache.delete(key);
    console.log(`[CACHE INVALIDATED] ${key}`);
  }

  /**
   * Invalidate all caches for an anime (mapping, episodes, all streams)
   */
  invalidateAnimeCache(animeId) {
    const prefixes = [
      `stream:${animeId}:`,
      `animeMapping:${animeId}`,
      `episodes:${animeId}`
    ];
    let removed = 0;
    for (const [key] of this.cache) {
      for (const prefix of prefixes) {
        if (key.startsWith(prefix)) {
          this.cache.delete(key);
          removed++;
          break;
        }
      }
    }
    console.log(`[CACHE INVALIDATED ANIME] ${animeId} (${removed} entries)`);
  }

  /**
   * Resolve Episode List for an anime from canonical metadata (Lazy UI)
   * Does NOT scrape full catalogs across the 5 providers to avoid rate limits
   */
  async resolveEpisodes(animeId, metadata) {
    const cacheKey = `episodes:${animeId}`;
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    const total = metadata.totalEpisodes || 12;
    const fallbackThumbnail = metadata.bannerImage || metadata.coverImage || '';

    const normalizedEpisodes = Array.from({ length: total }, (_, i) => ({
      _id: `${animeId}-ep-${i + 1}`,
      anilistId: metadata.anilistId || animeId,
      providerEpisodeId: `${i + 1}`,
      episodeNumber: i + 1,
      title: `Episode ${i + 1}`,
      duration: null,
      thumbnail: fallbackThumbnail,
      sourceProvider: 'metadata'
    }));

    this.setCache(cacheKey, normalizedEpisodes, 3600 * 1000);
    return normalizedEpisodes;
  }

  /**
   * Lazy Resolve Stream Source across stream-capable providers for Episode N only
   * Fallback is strictly per-episode:
   * Provider 1 (Ep N) -> fail -> Provider 2 (Ep N) -> fail -> Provider 3 (Ep N)...
   * Stops on first success. Never cycles back.
   * 
   * SIMPLIFIED LANGUAGE HANDLING: No language-based provider filtering.
   * All STREAM_PROVIDER adapters are attempted regardless of requested language.
   * Providers honestly report audioLanguage ('sub', 'dub', 'hindi', 'unknown').
   * Frontend groups servers by audioLanguage; user chooses.
   */
  async resolveStream(animeId, episodeNumber, metadata, language = 'sub', quality = 'default', forceProvider = null) {
    const epNum = Math.max(1, parseInt(episodeNumber, 10)) || 1;
    const streamCacheKey = forceProvider
      ? `stream:${animeId}:${epNum}:${language}:${quality}:${forceProvider}`
      : `stream:${animeId}:${epNum}:${language}:${quality}`;

    // 1. Check Stream Cache (10 min TTL)
    const cachedStream = this.getFromCache(streamCacheKey);
    if (cachedStream) {
      console.log(`[WATCH] Anime: ${animeId}`);
      console.log(`[WATCH] Episode: ${epNum}`);
      console.log(`[STREAM] ${cachedStream.provider} (from cache)`);
      return cachedStream;
    }

    // 2. In-flight Promise Deduplication: episode:animeId:epNum:lang:qual
    const dedupKey = forceProvider
      ? `episode:${animeId}:${epNum}:${language}:${quality}:${forceProvider}`
      : `episode:${animeId}:${epNum}:${language}:${quality}`;

    return this.deduplicate(dedupKey, async () => {
      // Re-check cache in case another request resolved it while waiting
      const rechecked = this.getFromCache(streamCacheKey);
      if (rechecked) return rechecked;

      console.log(`[WATCH] Anime: ${animeId} (${metadata.title})`);
      console.log(`[WATCH] Episode: ${epNum}`);

      let providers = this.getSortedProviders();
      // Filter to only stream-capable providers (provider role classification)
      providers = providers.filter(p => p.hasCapability('STREAM_PROVIDER'));
      if (forceProvider) {
        providers = providers.filter(p => p.name === forceProvider);
        if (providers.length === 0) {
          return { success: false, error: { message: `Provider ${forceProvider} not found or not stream-capable` } };
        }
      }

      const attempted = [];
      let attemptsCount = 0;
      const MAX_PROVIDER_ATTEMPTS = providers.length;

      for (const adapter of providers) {
        if (attemptsCount >= MAX_PROVIDER_ATTEMPTS) break;
        attemptsCount++;

        console.log(`[${adapter.name}] Resolving Episode ${epNum}...`);

        // Acquire semaphore for bounded provider concurrency
        await this._acquireSemaphore();
        try {
          const timeouts = this._getProviderTimeouts(adapter);

          // A. Resolve provider-specific anime ID (with provider-specific search timeout)
          let providerAnimeId = this.getProviderAnimeId(animeId, adapter.name);

          if (!providerAnimeId) {
            const searchPromise = (adapter.name === 'aniwixi')
              ? adapter.searchAnime(metadata.title, metadata.japaneseTitle, metadata.synonyms, metadata)
              : adapter.searchAnime(metadata.title, metadata.japaneseTitle, metadata.synonyms, metadata);
            const searchResult = await this._withTimeout(searchPromise, timeouts.search, `${adapter.name} search`);
            providerAnimeId = searchResult || metadata.anilistId;
            if (providerAnimeId) {
              this.setProviderAnimeId(animeId, adapter.name, providerAnimeId);
            }
          }

          if (!providerAnimeId) {
            attempted.push({ provider: adapter.name, status: 'anime_not_found' });
            continue;
          }

          // B. Fetch single episode stream with transient retry (with provider-specific stream timeout)
          const streamPromise = adapter.executeWithTransientRetry(
            () => adapter.getStream(providerAnimeId, epNum, `${epNum}`, metadata, language),
            1 // max 1 retry for transient errors
          );
          const stream = await this._withTimeout(streamPromise, timeouts.stream, `${adapter.name} stream`);

          // C. Validate stream URL before accepting (PHASE 2: async, network-backed)
          if (stream && await this.validateStreamSource(stream, language)) {
            adapter.recordSuccess();
            console.log(`[STREAM SUCCESS] Provider: ${adapter.name} | Ep: ${epNum}`);

            const resolvedType = stream.type || (stream.url.includes('.m3u8') ? 'hls' : (/\.(mp4|webm)(\?|$)/i.test(stream.url) ? 'mp4' : 'iframe'));
            const payload = {
              success: true,
              animeId: String(animeId),
              episodeNumber: epNum,
              provider: adapter.name,
              language,
              url: stream.url,
              type: resolvedType,
              isIframe: resolvedType === 'hls' || resolvedType === 'mp4' ? false : stream.isIframe !== false,
              sources: stream.sources || (resolvedType === 'hls' ? [{ url: stream.url, isM3U8: true }] : []),
              servers: (await this.filterServers(stream.servers)).map(s => ({
                ...s,
                // SIMPLIFIED LANGUAGE: Never fabricate audioLanguage.
                // Provider sets 'sub'|'dub'|'hindi' when known; default 'unknown'.
                audioLanguage: s.audioLanguage || 'unknown'
              })),
              subtitles: stream.subtitles || {},
              attemptedProviders: attempted
            };

            // Cache successful stream (10 minutes)
            this.setCache(streamCacheKey, payload, 10 * 60 * 1000);
            return payload;
          } else {
            console.warn(`[${adapter.name}] Stream validation failed for Episode ${epNum}`);
            attempted.push({ provider: adapter.name, status: 'invalid_stream_returned' });
          }
        } catch (err) {
          adapter.recordFailure(err);
          console.warn(`[${adapter.name}] Episode ${epNum} failed: ${err.message}`);
          attempted.push({ provider: adapter.name, status: 'error' });
        } finally {
          this._releaseSemaphore();
        }
      }

      // All stream-capable providers failed for this episode
      console.log(`[STREAM FAILED] All providers failed for anime ${animeId} Ep ${epNum}`);
      return {
        success: false,
        error: {
          code: 'ALL_PROVIDERS_FAILED',
          message: `Unable to resolve playable stream for Episode ${epNum}.`,
          animeId: String(animeId),
          episode: epNum
        },
        attemptedProviders: attempted
      };
    });
  }

  /**
   * Run health checks on all registered providers
   */
  async getHealth() {
    const results = await Promise.all(this.adapters.map(a => a.healthCheck()));
    const sortedOrder = this.getSortedProviders().map(a => a.name);

    return {
      status: results.some(r => r.status === 'healthy') ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      activeFallbackOrder: sortedOrder,
      providers: results
    };
  }

  /**
   * Run diagnostic test for a specific anime episode across all providers.
   *
   * PHASE 3 FIX:
   * - Accepts `language` and threads it through search + stream calls.
   * - Passes full `metadata` to searchAnime and getStream (previously dropped).
   * - Passes episodeNumber as an int and providerEpisodeId consistently.
   * - Validates every candidate through validateStreamSource instead of
   *   trusting any returned URL.
   * - Reports distinct status codes: ok | anime_not_found | no_stream |
   *   invalid_stream | error (with the provider's own message).
   */
  async runDiagnostic(animeId, episodeNumber, metadata, language = 'sub') {
    const epNum = Math.max(1, parseInt(episodeNumber, 10)) || 1;
    const diagnostic = [];
    let workingProviders = 0;

    for (const adapter of this.adapters) {
      const start = Date.now();
      const entry = {
        provider: adapter.name,
        priority: adapter.priority,
        latencyMs: 0,
        success: false,
        status: 'error',
        language,
        streamUrl: null,
        type: null,
        error: null
      };

      try {
        // A. Resolve provider-specific anime ID (full metadata passed)
        const searchId = await adapter.searchAnime(
          metadata.title,
          metadata.japaneseTitle,
          metadata.synonyms || [],
          metadata
        );

        if (!searchId) {
          entry.latencyMs = Date.now() - start;
          entry.status = 'anime_not_found';
          entry.error = 'Provider could not map this anime';
          diagnostic.push(entry);
          continue;
        }

        // B. Fetch the episode stream with correct arguments
        const stream = await adapter.getStream(searchId, epNum, `${epNum}`, metadata, language);
        entry.latencyMs = Date.now() - start;

        if (!stream || !stream.url) {
          entry.status = 'no_stream';
          entry.error = 'Provider returned no stream for this episode';
          diagnostic.push(entry);
          continue;
        }

        // C. Validate the candidate before reporting it as usable
        const valid = await this.validateStreamSource(stream, language);
        entry.streamUrl = stream.url;
        entry.type = stream.type || null;

        if (!valid) {
          entry.status = 'invalid_stream';
          entry.error = 'Stream candidate failed validation';
          diagnostic.push(entry);
          continue;
        }

        entry.success = true;
        entry.status = 'ok';
        workingProviders++;
        diagnostic.push(entry);
      } catch (err) {
        entry.latencyMs = Date.now() - start;
        entry.status = 'error';
        entry.error = err.message || 'Provider error';
        diagnostic.push(entry);
      }
    }

    return {
      animeId,
      episodeNumber: epNum,
      title: metadata.title,
      language,
      workingProviders,
      allFailed: workingProviders === 0,
      results: diagnostic
    };
  }
}

// Singleton instance
const providerManager = new ProviderManager();

module.exports = providerManager;
module.exports.isDeadEmbedHost = isDeadEmbedHost;

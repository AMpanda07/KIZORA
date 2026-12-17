const axios = require('axios');
const BaseAdapter = require('../BaseAdapter');
const { isDeadEmbedHost } = require('../embedBlocklist');

/**
 * AnimeVerse Adapter - Index/Layering Provider
 * 
 * AnimeVerse (animeverse-web.github.io) is a STATIC GITHUB PAGES SITE
 * that uses TMDb API for metadata and links to third-party sources.
 * This adapter extracts episode information and stream URLs from its pages.
 * 
 * Key Technical Details:
 * - Uses TMDb API for anime metadata
 * - Builds URLs to third-party embed sites
 * - NOT an actual streaming source - acts as an overlay/index
 * - Language support: sub only (no dub/hindi in embed pages)
 */

const BASE_URL = 'https://animeverse-web.github.io';
const TMDB_API_URL = 'https://api.themoviedb.org/3';

class AnimeVerseAdapter extends BaseAdapter {
  constructor() {
    super('animeverse', 9); // Priority 9 (demoted - unverified, catalog gaps, TMDb metadata provider)
    this.capabilities = ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER', 'METADATA_PROVIDER'];
    this.client = axios.create({
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });
    const tmdbKey = process.env.TMDB_API_KEY;
    if (!tmdbKey) {
      console.warn('[AnimeVerse] TMDB_API_KEY not configured - TMDb-dependent operations will fail gracefully');
    }
    this.tmdbClient = axios.create({
      timeout: 8000,
      params: tmdbKey ? { api_key: tmdbKey } : {}
    });
    this.tmdbAvailable = Boolean(tmdbKey);
  }

  /**
   * Search anime using TMDb API
   * Returns provider anime identifier (TMDb ID)
   */
  async searchAnime(title, japaneseTitle, synonyms = [], metadata = {}) {
    if (!this.tmdbAvailable) {
      console.warn('[AnimeVerse] TMDB_API_KEY not set - search unavailable');
      return null;
    }

    // Try to get MAL/AniList ID from metadata
    const malId = metadata.malId;
    const anilistId = metadata.anilistId;

    if (malId) {
      // Find anime by MAL ID
      try {
        const tmdbId = await this.findTmdbIdFromExternalId('mal', malId);
        if (tmdbId) return String(tmdbId);
      } catch (e) { /* continue */ }
    }

    // Fallback: search by title using TMDb
    try {
      const query = title || japaneseTitle;
      if (!query) return null;

      const response = await this.tmdbClient.get('/search/multi', {
        params: { query, language: 'en-US', include_adult: false, page: 1 }
      });

      const results = response.data?.results || [];
      const animeResult = results.find(r =>
        r.title?.toLowerCase().includes(query.toLowerCase()) ||
        r.name?.toLowerCase().includes(query.toLowerCase())
      );

      return animeResult ? String(animeResult.id) : null;
    } catch (e) {
      console.warn(`[AnimeVerse] Search failed: ${e.message}`);
      return null;
    }
  }

  /**
   * Find TMDb ID from external ID (MAL or AniList)
   */
  async findTmdbIdFromExternalId(type, externalId) {
    if (!this.tmdbAvailable) return null;
    try {
      const response = await this.tmdbClient.get('/external_ids', {
        params: { external_id: `${type}_${externalId}`, language: 'en-US' }
      });

      const externalIds = response.data?.results || [];
      const tmdbId = externalIds.find(id => id.id_type === 0)?.id; // TMDb ID type

      return tmdbId || null;
    } catch (e) {
      // TMDb might require specific endpoint for external_ids
      // Try alternative approach
      return null;
    }
  }

  /**
   * Get anime info from TMDb
   */
  async getAnimeInfo(providerAnimeId, canonicalId = null) {
    if (!providerAnimeId || !this.tmdbAvailable) return null;

    try {
      const response = await this.tmdbClient.get(`/tv/${providerAnimeId}`, {
        params: { language: 'en-US', append_to_response: 'videos,images' }
      });

      const data = response.data;
      return {
        id: String(data.id),
        title: data.name || data.title,
        japaneseTitle: data.original_name || data.original_title,
        synopsis: data.overview,
        coverImage: data.poster_path
          ? `https://image.tmdb.org/t/p/w300${data.poster_path}`
          : 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800&auto=format&fit=crop',
        bannerImage: data.backdrop_path
          ? `https://image.tmdb.org/t/p/w780${data.backdrop_path}`
          : null,
        totalEpisodes: data.number_of_episodes || 0,
        season: data.number_of_seasons || 1,
        status: data.status || 'airing',
        score: data.vote_average || 0
      };
    } catch (e) {
      console.warn(`[AnimeVerse] Get anime info failed: ${e.message}`);
      return null;
    }
  }

  /**
   * Get episode list for anime
   */
  async getEpisodes(providerAnimeId, canonicalId) {
    if (!providerAnimeId || !this.tmdbAvailable) return [];

    try {
      const response = await this.tmdbClient.get(`/tv/${providerAnimeId}/episodes`, {
        params: { language: 'en-US' }
      });

      const episodes = response.data || [];
      return episodes.map(ep => ({
        providerEpisodeId: String(ep.id),
        episodeNumber: ep.episode_number,
        title: ep.name || `Episode ${ep.episode_number}`,
        description: ep.overview,
        thumbnail: ep.still_path
          ? `https://image.tmdb.org/t/p/w300${ep.still_path}`
          : null,
        airDate: ep.air_date
      }));
    } catch (e) {
      console.warn(`[AnimeVerse] Get episodes failed: ${e.message}`);
      return [];
    }
  }

  /**
   * Build embed URL for AnimeVerse player
   * AnimeVerse links to third-party embed sites
   */
  buildEmbedUrl(providerAnimeId, episodeNumber, language = 'sub') {
    // AnimeVerse's embed system points to various third-party services
    // Based on the static page analysis, it uses a generic player structure
    
    // Common pattern: build URL to a third-party embed service
    // Since AnimeVerse is just an index, we need to find actual stream sources
    
    // Try vidsrc.su as a working embed (from our analysis)
    return `https://vidsrc.su/embed/anime/${providerAnimeId}/${episodeNumber}`;
  }

  /**
   * Get stream source for episode
   * AnimeVerse acts as an index/linker to third-party embed services
   */
  async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata = {}, language = 'sub') {
    if (!this.tmdbAvailable) {
      console.warn('[AnimeVerse] TMDB_API_KEY not set - stream resolution unavailable');
      return null;
    }

    const ep = parseInt(episodeNumber, 10) || 1;
    const tmdbId = providerAnimeId;

    if (!tmdbId) {
      throw new Error('No TMDb ID available for AnimeVerse stream resolution');
    }

    // First, verify the episode exists on TMDb
    try {
      await this.tmdbClient.get(`/tv/${tmdbId}/episodes/${ep}`);
    } catch (e) {
      if (e.response?.status === 404) {
        throw new Error(`Episode ${ep} not found for this anime`);
      }
      console.warn(`[AnimeVerse] Episode verification failed: ${e.message}`);
    }

    // Build embed URL using third-party embed service
    const embedUrl = this.buildEmbedUrl(tmdbId, ep, language);
    
    // Probe the embed URL to verify it's alive
    const probeStatus = await this.probeEmbed(embedUrl);
    
    if (probeStatus === 'dead') {
      throw new Error(`Embed provider unavailable for episode ${ep}`);
    }

    // Return the embed iframe URL
    return {
      provider: this.name,
      type: 'iframe',
      url: embedUrl,
      isIframe: true,
      sources: [],
      servers: [{
        id: 'animeverse',
        name: 'AnimeVerse (VidSrc)',
        url: embedUrl,
        type: 'iframe',
        isIframe: true,
        priority: 1,
        audioLanguage: 'sub' // AnimeVerse embed pages are sub-only
      }],
      subtitles: {} // Embed players have their own subtitle controls
    };
  }

  /**
   * Probe an embed page for aliveness
   */
  async probeEmbed(url) {
    try {
      const response = await this.client.get(url, { 
        maxRedirects: 3,
        validateStatus: () => true 
      });
      
      if (response.status >= 500) return 'dead';
      if (response.status === 404 || response.status === 410) return 'dead';
      if (response.status === 403) return 'unknown'; // bot-wall
      
      const body = typeof response.data === 'string' ? response.data.toLowerCase() : '';
      
      // Check for dead page markers
      const deadMarkers = [
        'system is under maintenance',
        'this deployment could not be found',
        'domain is for sale',
        'content not found',
        'page not found',
        '404: this page could not be found'
      ];
      
      if (deadMarkers.some(m => body.includes(m))) return 'dead';
      
      return 'alive';
    } catch (e) {
      return 'unknown';
    }
  }

  /**
   * Health check
   */
  async healthCheck() {
    const base = await super.healthCheck();

    if (!this.tmdbAvailable) {
      return {
        ...base,
        status: 'degraded',
        message: 'TMDB_API_KEY not configured - TMDb-dependent operations unavailable',
        tmdbApi: 'unconfigured',
        embedProviders: 'unknown'
      };
    }

    try {
      // Check if TMDb API is reachable
      await this.tmdbClient.get('/movie/popular', { params: { page: 1 } });

      // Check if default embed URL works
      const embedCheck = await this.probeEmbed('https://vidsrc.su/embed/anime/1/1');

      return {
        ...base,
        status: embedCheck === 'alive' ? 'healthy' : 'degraded',
        message: embedCheck === 'alive'
          ? 'TMDb API and embed providers reachable'
          : 'TMDb working but embed providers degraded',
        tmdbApi: 'reachable',
        embedProviders: embedCheck
      };
    } catch (err) {
      return {
        ...base,
        status: 'degraded',
        message: `Health check failed: ${err.message}`
      };
    }
  }
}

module.exports = AnimeVerseAdapter;
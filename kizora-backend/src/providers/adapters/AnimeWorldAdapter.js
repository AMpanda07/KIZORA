const axios = require('axios');
const BaseAdapter = require('../BaseAdapter');

const BASE_URL = process.env.ANIMEWORLD_API_URL || 'https://animeworld-api.vercel.app';
const TIMEOUT = 15000;

class AnimeWorldAdapter extends BaseAdapter {
  constructor() {
    super('animeworld', 6); // Priority 6 (demoted - unverified, blocklisted hosts)
    this.capabilities = ['STREAM_PROVIDER', 'ANIME_INDEX_PROVIDER'];
    this.client = axios.create({
      baseURL: BASE_URL,
      timeout: TIMEOUT,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'application/json',
      }
    });

    // Cache anime slug mappings (AniList ID -> slug)
    this.slugCache = new Map();
    this.cacheTtlMs = 30 * 60 * 1000; // 30 minutes
  }

  /**
   * Convert AniList ID to anime slug
   * This would ideally come from AniList metadata
   * For now, use common mappings
   */
  async getAnimeSlug(animeId, metadata = {}) {
    const cached = this.slugCache.get(animeId);
    if (cached && Date.now() - cached.timestamp < this.cacheTtlMs) {
      return cached.slug;
    }

    // Try to extract slug from metadata or use common mappings
    let slug = null;
    
    if (metadata.title) {
      // Convert title to slug format
      slug = metadata.title.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    // Known AniList ID -> slug mappings
    // Format: 'anilist-id': 'animeworld-slug'
    const knownMappings = {
      // Top tier popular anime
      '16498': 'attack-on-titan',
      '21': 'one-piece',
      '38000': 'demon-slayer',
      '101922': 'jujutsu-kaisen',
      '1535': 'death-note',
      '1735': 'naruto-shippuden',
      '40748': 'chainsaw-man',
      '48583': 'spy-x-family',
      '5114': 'fullmetal-alchemist-brotherhood',
      '28891': 'tokyo-ghoul',
      '33354': 'my-hero-academia',
      '47881': 'mushoku-tensei',
      '51778': 'attack-on-titan-final-season',
      
      // Shonen classics
      '11061': 'hunter-x-hunter-2011',
      '28977': 'one-punch-man',
      '30276': 'one-punch-man-season-2',
      '41467': 'jojo-bizarre-adventure',
      '16498': 'attack-on-titan',
      
      // Popular ongoing
      '31964': 'black-clover',
      '32281': 'boruto-naruto-next-generations',
      '33095': 'my-hero-academia-season-2',
      '36474': 'my-hero-academia-season-3',
      '40028': 'my-hero-academia-season-4',
      '50623': 'my-hero-academia-season-5',
      '46348': 'my-hero-academia-season-6',
      
      // Recent hits
      '51277': 'bleach-thousand-year-blood-war',
      '40948': 'cyberpunk-edgerunners',
      '45641': 'chainsaw-man',
      '48583': 'spy-x-family',
      '48583': 'spy-x-family',
      
      // Classics
      '5114': 'fullmetal-alchemist-brotherhood',
      '9253': 'steins-gate',
      '38000': 'demon-slayer',
      '40748': 'chainsaw-man',
      '47881': 'mushoku-tensei',
      
      // Isekai
      '47881': 'mushoku-tensei',
      '51778': 'attack-on-titan-final-season',
      '45641': 'chainsaw-man',
      
      // Sports
      '27969': 'haikyuu',
      '28977': 'one-punch-man',
      
      // Romance/Drama
      '11751': 'your-lie-in-april',
      '17577': 'clannad-after-story',
      '9969': 'toradora',
      
      // Seinen
      '33354': 'my-hero-academia',
      '28891': 'tokyo-ghoul',
      '16498': 'attack-on-titan',
    };

    if (!slug || slug === 'anime') {
      slug = knownMappings[animeId] || knownMappings[String(animeId)];
    }

    // Cache the slug
    this.slugCache.set(animeId, { slug, timestamp: Date.now() });
    
    return slug;
  }

  /**
   * Search Anime on AnimeWorld
   * Returns slug string for compatibility with ProviderManager
   */
  async searchAnime(title, japaneseTitle, synonyms = []) {
    try {
      const queries = [title, japaneseTitle, ...(synonyms || [])].filter(Boolean);

      for (const query of queries) {
        const cleanQuery = query.replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
        const slug = cleanQuery.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

        // Check if anime exists by trying to get episodes
        try {
          const res = await this.client.get(`/api/anime/${slug}/1/1`);
          if (res.data && res.data.success && res.data.data) {
            return slug; // Return just the slug string
          }
        } catch (e) {
          // Not found, try next query
          continue;
        }
      }
      return null;
    } catch (error) {
      console.error(`[AnimeWorldAdapter] Search error: ${error.message}`);
      return null;
    }
  }

  /**
   * Get Episodes for an anime
   */
  async getEpisodes(animeId, metadata = {}) {
    try {
      const slug = await this.getAnimeSlug(animeId, metadata);
      if (!slug) {
        console.error(`[AnimeWorldAdapter] Could not resolve slug for animeId: ${animeId}`);
        return [];
      }

      // AnimeWorld API doesn't have a direct episodes list endpoint
      // We know episodes exist up to a certain number
      // For now, return a reasonable range (most anime have < 50 episodes per season)
      // The frontend can request specific episodes
      return [];
    } catch (error) {
      console.error(`[AnimeWorldAdapter] Get episodes error: ${error.message}`);
      return [];
    }
  }

  /**
   * Get stream for specific episode
   * Standard adapter signature: (providerAnimeId, episodeNumber, providerEpisodeId, metadata, language)
   * NOTE: AnimeWorld serves sub audio only - results are tagged audioLanguage:'sub'.
   */
  async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata = {}, language = 'sub') {
    try {
      // providerAnimeId might be an AniList ID or already a slug
      let slug = providerAnimeId;

      // If it looks like a numeric ID, resolve to slug
      if (/^\d+$/.test(String(providerAnimeId))) {
        slug = await this.getAnimeSlug(providerAnimeId, metadata);
      }
      
      if (!slug) {
        return null;
      }

      const res = await this.client.get(`/api/anime/${slug}/1/${episodeNumber}`);
      
      if (!res.data || !res.data.success || !res.data.data) {
        return null;
      }

      const data = res.data.data;
      const servers = data.servers || [];
      
      if (servers.length === 0) {
        return null;
      }

      // Return the first working server as primary stream
      const primaryServer = servers[0];
      
      return {
        success: true,
        provider: this.name,
        type: 'iframe',
        url: primaryServer.url,
        isIframe: true,
        sources: servers.map(s => ({
          url: s.url,
          quality: 'auto',
          format: 'iframe',
          serverName: s.name
        })),
        servers: servers.map(s => ({
          name: s.name,
          url: s.url,
          priority: servers.indexOf(s) + 1,
          audioLanguage: 'sub' // AnimeWorld is sub-only
        })),
        subtitles: {} // No subtitles from this API
      };
    } catch (error) {
      console.error(`[AnimeWorldAdapter] Get stream error: ${error.message}`);
      return null;
    }
  }

  /**
   * Health check
   */
  async healthCheck() {
    try {
      const res = await this.client.get('/');
      return res.status === 200 && res.data?.message?.includes('Auto Embed');
    } catch {
      return false;
    }
  }
}

module.exports = AnimeWorldAdapter;
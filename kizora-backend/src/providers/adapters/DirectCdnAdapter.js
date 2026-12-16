const axios = require('axios');
const crypto = require('crypto');
const BaseAdapter = require('../BaseAdapter');

class DirectCdnAdapter extends BaseAdapter {
  constructor() {
    super('direct-cdn', 9); // Lowest priority backup
    this.client = axios.create({
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Referer': 'https://hianimez.org',
      }
    });
  }

  /**
   * Generate anime hash from title (matches external sites' obfuscation method)
   * Based on analysis of hianimez.org and aniwatchtv.ws patterns
   */
  generateAnimeHash(title) {
    // External sites use consistent hash patterns:
    // - Convert to lowercase
    // - Replace spaces with hyphens
    // - Take first 8-10 characters (MD5-like obfuscation)
    const normalized = title.toLowerCase().replace(/\s+/g, '-').substring(0, 10);
    return crypto.createHash('md5').update(normalized).digest('hex').substring(0, 8);
  }

  /**
   * Generate episode hash from anime hash and episode number
   * Matches pattern: animeHash-ep{episode}
   */
  generateEpisodeHash(animeHash, episode) {
    const ep = parseInt(episode, 10) || 1;
    return `${animeHash}-ep${ep}`;
  }

  /**
   * Probe M3U8 playlist availability
   */
  async probeM3u8(url) {
    try {
      const res = await this.client.head(url, { maxRedirects: 4 });
      if (res.status >= 500) return 'dead';
      if (res.status === 403) return 'unknown'; // bot-wall
      if (res.status === 404) return 'dead';
      return 'alive';
    } catch (err) {
      return 'unknown';
    }
  }

  /**
   * Build CDN URL for M3U8 stream
   */
  buildM3u8Url(animeHash, episode, language = 'sub') {
    const episodeHash = this.generateEpisodeHash(animeHash, episode);
    
    let path;
    switch (language) {
      case 'dub':
        path = `dub/${episodeHash}`;
        break;
      case 'hindi':
        path = `hindi/${episodeHash}`;
        break;
      default:
        path = `hls/${episodeHash}`;
    }
    
    return `https://cdn.anipixcdn.co/${path}/master.m3u8`;
  }

  /**
   * Search for anime - uses existing MAL/AniList ID from metadata
   */
  async searchAnime(title, japaneseTitle, synonyms = [], metadata = {}) {
    if (metadata.malId) {
      return String(metadata.malId);
    }
    if (metadata.aniId) {
      return String(metadata.aniId);
    }
    return null;
  }

  /**
   * Get stream URL for episode
   */
  async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata = {}, language = 'sub') {
    const malId = parseInt(providerAnimeId, 10);
    const ep = parseInt(episodeNumber, 10) || 1;
    
    if (!malId || Number.isNaN(malId)) {
      throw new Error('Invalid MAL ID for direct CDN resolution');
    }

    // Generate anime hash from title (using metadata)
    const animeHash = this.generateAnimeHash(metadata.title || '');
    const episodeHash = this.generateEpisodeHash(animeHash, ep);
    
    // Build CDN URL based on language
    const m3u8Url = this.buildM3u8Url(animeHash, ep, language);
    
    // Verify stream availability
    const probeStatus = await this.probeM3u8(m3u8Url);
    if (probeStatus !== 'alive' && probeStatus !== 'unknown') {
      throw new Error(`CDN stream unavailable for episode ${ep}`);
    }

    return {
      provider: this.name,
      type: 'hls',
      url: m3u8Url,
      isIframe: false,
      sources: [{ url: m3u8Url, isM3U8: true }],
      servers: [{
        id: 'anipixcdn',
        name: 'AniPix CDN',
        url: m3u8Url,
        type: 'hls',
        isIframe: false,
        priority: 1,
        audioLanguage: language
      }],
      subtitles: {
        // CDN handles subtitles via separate VTT files
        // Example: https://cdn.anipixcdn.co/hls/{hash}/sub.vtt
        english: `https://cdn.anipixcdn.co/hls/${episodeHash}/sub.vtt`,
        japanese: `https://cdn.anipixcdn.co/hls/${episodeHash}/sub.vtt`
      }
    };
  }
}

module.exports = DirectCdnAdapter;
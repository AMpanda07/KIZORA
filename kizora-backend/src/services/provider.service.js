const providerManager = require('../providers/ProviderManager');

/**
 * Provider Service
 * Delegates to ProviderManager which orchestrates the 7 anime providers:
 * Priority order (lower = higher priority):
 *  1. EmbedAnime (vidlink, 2embed, vidsrc-tv) - Priority 1
 *  2. AnimeWorld - Priority 2  
 *  3. Aniwixi - Priority 3
 *  4. FetchStream - Priority 4
 *  5. AnimeWorldIndia - Priority 5
 *  6. Nekosia - Priority 6
 *  7. AnimeStreamingBoost - Priority 7
 */

const resolveEpisodes = async (animeId, metadata) => {
  return providerManager.resolveEpisodes(animeId, metadata);
};

const resolveStream = async (animeId, episodeNumber, metadata, language = 'sub', quality = 'default', forceProvider = null) => {
  return providerManager.resolveStream(animeId, episodeNumber, metadata, language, quality, forceProvider);
};

const getProviderHealth = async () => {
  return providerManager.getHealth();
};

const runProviderDiagnostic = async (animeId, episodeNumber, metadata, language = 'sub') => {
  return providerManager.runDiagnostic(animeId, episodeNumber, metadata, language);
};

module.exports = {
  providerManager,
  resolveEpisodes,
  resolveStream,
  getProviderHealth,
  runProviderDiagnostic
};
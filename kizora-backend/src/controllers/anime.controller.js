const jikan = require('../services/jikan.service');

/**
 * Controller: Get Anime Catalog
 */
const getAnimeCatalog = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const data = await jikan.getTopAnime({ page, limit });
    return res.status(200).json(data.results || []);
  } catch (error) {
    console.error(`[ANIME] getAnimeCatalog error: ${error.message}`);
    return res.status(200).json([]);
  }
};

/**
 * Controller: Get Single Anime Details
 */
const getAnimeDetails = async (req, res) => {
  try {
    const { animeId } = req.params;
    const anime = await jikan.getAnimeDetails(animeId);
    if (!anime) {
      return res.status(404).json({ message: 'Anime not found' });
    }
    return res.status(200).json(anime);
  } catch (error) {
    console.error(`[ANIME] getAnimeDetails error: ${error.message}`);
    return res.status(502).json({ message: 'Failed to fetch anime details' });
  }
};

/**
 * Controller: Get Anime Episodes (metadata only, streaming removed)
 */
const getAnimeEpisodes = async (req, res) => {
  try {
    const { animeId } = req.params;
    const anime = await jikan.getAnimeDetails(animeId);
    const total = parseInt(anime?.episodes, 10) || 0;
    const episodes = Array.from({ length: total }, (_, i) => ({
      id: `${animeId}-ep-${i + 1}`,
      animeId: String(animeId),
      episodeNumber: i + 1,
      title: `Episode ${i + 1}`,
    }));
    return res.status(200).json(episodes);
  } catch (error) {
    console.error(`[ANIME] getAnimeEpisodes error: ${error.message}`);
    return res.status(502).json({ message: 'Failed to fetch episodes' });
  }
};

module.exports = {
  getAnimeCatalog,
  getAnimeDetails,
  getAnimeEpisodes,
};

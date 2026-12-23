const axios = require('axios');
const { getAnimeInfoWithFallback } = require('../utils/metadata');
const { enrichWithTmdb } = require('../services/tmdb.service');

const JIKAN_BASE_URL = 'https://api.jikan.moe/fire?';


// Normalize Jikan anime to KIZORA format
const normalizeAnime = (item) => {
  if (!item) return null;
  return {
    _id: item.mal_id ? item.mal_id.toString() : '0',
    malId: item.mal_id,
    title: item.title_english || item.title || 'Untitled Anime',
    synopsis: item.synopsis || 'No synopsis available.',
    coverImage: item.images?.jpg?.large_image_url || '',
    bannerImage: item.trailer?.images?.maximum_image_url || item.images?.jpg?.large_image_url || '',
    genres: item.genres ? item.genres.map(g => g.name) : ['Action'],
    totalEpisodes: item.episodes || null,
    status: item.status === 'Currently Airing' ? 'Ongoing' : (item.status === 'Finished Airing' ? 'Completed' : 'Upcoming'),
    releaseYear: item.year || (item.aired?.from ? new Date(item.aired.from).getFullYear() : 2024),
    score: item.score || null
  };
};

/**
 * Controller: Get Anime Catalog (API Only, MongoDB removed)
 */
const getAnimeCatalog = async (req, res) => {
  try {
    const apiRes = await axios.get(`${JIKAN_BASE_URL}/top/anime?filter=bypopularity&limit=20`, { timeout: 8000 });
    const rawData = apiRes.data?.data || [];
    const catalog = rawData.map(normalizeAnime);
    return res.status(200).json(catalog);
  } catch (error) {
    console.error(`Error in getAnimeCatalog: ${error.message}`);
    return res.status(200).json([]); // Return empty array instead of 500 to keep UI stable
  }
};

/**
 * Controller: Get Single Anime Details (API Only)
 * Now enriched with TMDb data: trailers, cast, ratings, watch providers
 */
const getAnimeDetails = async (req, res) => {
  try {
    const { animeId } = req.params;
    const normalized = await getAnimeInfoWithFallback(animeId);
    
    // Enrich with TMDb data (trailers, cast, watch providers, ratings)
    const enriched = await enrichWithTmdb(normalized);
    
    return res.status(200).json(enriched);
  } catch (error) {
    console.error(`Error in getAnimeDetails: ${error.message}`);
    return res.status(500).json({ message: 'Server error while fetching anime details' });
  }
};

/**
 * Controller: Get Anime Episodes (API Only)
 */
const getAnimeEpisodes = async (req, res) => {
  try {
    const { animeId } = req.params;
    
    // Use provider service to resolve episodes dynamically
    const { resolveEpisodes } = require('../services/provider.service');
    
    let info = await getAnimeInfoWithFallback(animeId).catch(() => null);
    if (!info || !info.title) {
      info = { title: `Anime ${animeId}`, totalEpisodes: 24 };
    }

    const episodes = await resolveEpisodes(animeId, info);
    
    // Map to the format expected by the frontend
    const docs = episodes.map(ep => ({
      _id: `${animeId}-ep-${ep.number}`,
      animeId: animeId,
      episodeNumber: ep.number,
      title: ep.title || `Episode ${ep.number}`,
      videoUrl: `/api/provider/stream/${animeId}/${ep.number}`
    }));

    return res.status(200).json(docs);
  } catch (error) {
    console.error(`Error in getAnimeEpisodes: ${error.message}`);
    return res.status(500).json({ message: 'Server error while fetching episodes' });
  }
};

module.exports = {
  getAnimeCatalog,
  getAnimeDetails,
  getAnimeEpisodes
};
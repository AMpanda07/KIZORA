const express = require('express');
const {
  getAnimeCatalog,
  getAnimeDetails,
  getAnimeEpisodes
} = require('../controllers/anime.controller');
const { cacheMiddleware } = require('../middleware/cache');

const router = express.Router();

/**
 * @route   GET /api/anime
 * @desc    Fetch anime catalog (MongoDB first, on-demand sync)
 */
router.get('/', cacheMiddleware(600), getAnimeCatalog);

/**
 * @route   GET /api/anime/:animeId
 * @desc    Fetch single anime details (MongoDB first, on-demand sync)
 */
router.get('/:animeId', cacheMiddleware(1800), getAnimeDetails);

/**
 * @route   GET /api/anime/:animeId/episodes
 * @desc    Fetch episodes for anime (MongoDB first, on-demand sync)
 * @note    Episode data preserved for reference, streaming removed
 */
router.get('/:animeId/episodes', cacheMiddleware(1800), getAnimeEpisodes);

module.exports = router;

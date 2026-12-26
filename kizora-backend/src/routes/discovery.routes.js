const express = require('express');
const router = express.Router();
const discoveryController = require('../controllers/discovery.controller');

router.get('/home', discoveryController.getHomeDiscovery);
router.get('/search', discoveryController.unifiedSearch);

router.get('/anime', discoveryController.discoverAnime);
router.get('/anime/genres', discoveryController.getAnimeGenres);
router.get('/anime/:id', discoveryController.getAnimeById);

router.get('/movies', discoveryController.discoverMovies);
router.get('/movies/genres', discoveryController.getMovieGenres);
router.get('/movies/:id', discoveryController.getMovieById);

module.exports = router;

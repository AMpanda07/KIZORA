const jikan = require('../services/jikan.service');
const tmdb = require('../services/tmdb.service');
const Review = require('../models/Review');
const { isDBConnected } = require('../config/db');
const { getCommunityRatingSummary } = require('./review.controller');

exports.getHomeDiscovery = async (req, res) => {
  try {
    const [topAnimeRes, seasonalRes, upcomingAnimeRes, trendingMoviesRes, upcomingMoviesRes, latestReviews] =
      await Promise.allSettled([
        jikan.getTopAnime({ page: 1, limit: 12 }),
        jikan.getSeasonalAnime({ page: 1, limit: 12 }),
        jikan.getUpcomingAnime({ page: 1, limit: 10 }),
        tmdb.isTmdbConfigured() ? tmdb.getTrendingMovies({ page: 1 }) : Promise.resolve({ configured: false, results: [] }),
        tmdb.isTmdbConfigured() ? tmdb.getUpcomingMovies({ page: 1 }) : Promise.resolve({ configured: false, results: [] }),
        isDBConnected() ? Review.find().sort({ createdAt: -1 }).limit(6).lean() : Promise.resolve([]),
      ]);

    const trendingAnime = topAnimeRes.status === 'fulfilled' ? topAnimeRes.value.results : [];
    const seasonalAnime = seasonalRes.status === 'fulfilled' ? seasonalRes.value.results : [];
    const upcomingAnime = upcomingAnimeRes.status === 'fulfilled' ? upcomingAnimeRes.value.results : [];
    const trendingMovies = trendingMoviesRes.status === 'fulfilled' ? trendingMoviesRes.value.results.slice(0, 12) : [];
    const upcomingMovies = upcomingMoviesRes.status === 'fulfilled' ? upcomingMoviesRes.value.results.slice(0, 10) : [];

    return res.status(200).json({
      success: true,
      tmdbConfigured: tmdb.isTmdbConfigured(),
      spotlight: trendingAnime[0] || seasonalAnime[0] || trendingMovies[0] || null,
      trendingAnime,
      seasonalAnime,
      upcomingAnime,
      trendingMovies,
      upcomingMovies,
      latestReviews: latestReviews.status === 'fulfilled' ? latestReviews.value : [],
    });
  } catch (error) {
    console.error('[DISCOVERY] getHomeDiscovery error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load discovery feed.' });
  }
};

exports.discoverAnime = async (req, res) => {
  try {
    const { q, genre, season, year, format, status, min_rating, sort = 'popularity', page = 1, limit = 18 } = req.query;

    // Seasonal endpoint when season + year are explicitly requested without text search
    if (season && year && !q && !genre && !format && !status && !min_rating) {
      const data = await jikan.getSeasonalAnime({ year, season, page, limit });
      return res.status(200).json({ success: true, ...data });
    }

    const start_date = year ? `${year}-01-01` : undefined;
    const end_date = year ? `${year}-12-31` : undefined;
    const orderMap = {
      popularity: { order_by: 'popularity', sort: 'asc' },
      rating: { order_by: 'score', sort: 'desc' },
      newest: { order_by: 'start_date', sort: 'desc' },
    };
    const sortCfg = orderMap[sort] || orderMap.popularity;

    const data = await jikan.searchAnime({
      q,
      genres: genre,
      status,
      type: format,
      min_score: min_rating,
      start_date,
      end_date,
      order_by: sortCfg.order_by,
      sort: sortCfg.sort,
      page,
      limit,
    });

    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    console.error('[DISCOVERY] discoverAnime error:', error.message);
    return res.status(502).json({ success: false, message: 'Anime metadata provider unavailable.' });
  }
};

exports.getAnimeGenres = async (req, res) => {
  try {
    const genres = await jikan.getAnimeGenres();
    return res.status(200).json({ success: true, genres });
  } catch (error) {
    console.error('[DISCOVERY] getAnimeGenres error:', error.message);
    return res.status(502).json({ success: false, message: 'Failed to load anime genres.' });
  }
};

exports.getAnimeById = async (req, res) => {
  try {
    const { id } = req.params;
    const [anime, communityRating] = await Promise.all([
      jikan.getAnimeDetails(id),
      getCommunityRatingSummary('anime', id),
    ]);
    if (!anime) {
      return res.status(404).json({ success: false, message: 'Anime not found.' });
    }
    return res.status(200).json({
      success: true,
      anime: {
        ...anime,
        communityRating,
      },
    });
  } catch (error) {
    console.error('[DISCOVERY] getAnimeById error:', error.message);
    return res.status(502).json({ success: false, message: 'Failed to fetch anime details.' });
  }
};

exports.discoverMovies = async (req, res) => {
  try {
    if (!tmdb.isTmdbConfigured()) {
      return res.status(200).json({
        success: true,
        configured: false,
        message: 'TMDB_API_KEY is not configured on the server.',
        results: [],
        pagination: { current_page: 1, total_pages: 1, has_next_page: false },
      });
    }

    const { q, genre, year, language, min_rating, min_runtime, max_runtime, sort = 'popularity.desc', page = 1 } = req.query;
    const sortMap = {
      popularity: 'popularity.desc',
      rating: 'vote_average.desc',
      newest: 'primary_release_date.desc',
      'popularity.desc': 'popularity.desc',
    };

    const data = await tmdb.discoverMovies({
      q,
      genre,
      year,
      language,
      min_rating,
      min_runtime,
      max_runtime,
      sort_by: sortMap[sort] || 'popularity.desc',
      page,
    });

    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    console.error('[DISCOVERY] discoverMovies error:', error.message);
    return res.status(502).json({ success: false, message: 'Movie metadata provider unavailable.' });
  }
};

exports.getMovieGenres = async (req, res) => {
  try {
    if (!tmdb.isTmdbConfigured()) {
      return res.status(200).json({ success: true, configured: false, genres: [] });
    }
    const genres = await tmdb.getMovieGenres();
    return res.status(200).json({ success: true, configured: true, genres });
  } catch (error) {
    console.error('[DISCOVERY] getMovieGenres error:', error.message);
    return res.status(502).json({ success: false, message: 'Failed to load movie genres.' });
  }
};

exports.getMovieById = async (req, res) => {
  try {
    if (!tmdb.isTmdbConfigured()) {
      return res.status(503).json({ success: false, message: 'TMDB_API_KEY is not configured on the server.' });
    }
    const { id } = req.params;
    const [movie, communityRating] = await Promise.all([
      tmdb.getMovieDetails(id),
      getCommunityRatingSummary('movie', id),
    ]);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Movie not found.' });
    }
    return res.status(200).json({
      success: true,
      movie: {
        ...movie,
        communityRating,
      },
    });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ success: false, message: 'Movie not found.' });
    }
    console.error('[DISCOVERY] getMovieById error:', error.message);
    return res.status(502).json({ success: false, message: 'Failed to fetch movie details.' });
  }
};

exports.unifiedSearch = async (req, res) => {
  try {
    const { q = '', type = 'all', page = 1 } = req.query;
    const trimmed = String(q).trim();
    if (!trimmed) {
      return res.status(200).json({
        success: true,
        tmdbConfigured: tmdb.isTmdbConfigured(),
        anime: [],
        movies: [],
      });
    }

    const wantAnime = type === 'all' || type === 'anime';
    const wantMovies = (type === 'all' || type === 'movie') && tmdb.isTmdbConfigured();

    const [animeRes, moviesRes] = await Promise.allSettled([
      wantAnime ? jikan.searchAnime({ q: trimmed, page, limit: 12 }) : Promise.resolve({ results: [] }),
      wantMovies ? tmdb.searchMovies({ q: trimmed, page }) : Promise.resolve({ results: [] }),
    ]);

    return res.status(200).json({
      success: true,
      tmdbConfigured: tmdb.isTmdbConfigured(),
      anime: animeRes.status === 'fulfilled' ? animeRes.value.results : [],
      movies: moviesRes.status === 'fulfilled' ? moviesRes.value.results.slice(0, 12) : [],
    });
  } catch (error) {
    console.error('[DISCOVERY] unifiedSearch error:', error.message);
    return res.status(502).json({ success: false, message: 'Search failed.' });
  }
};

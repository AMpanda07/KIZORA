const express = require('express');
const axios = require('axios');
const { cacheMiddleware } = require('../middleware/cache');
const { getAnimeInfoWithFallback } = require('../utils/metadata');
const { getLiveStreamSources, invalidateStreamCache, getAvailableServers } = require('../controllers/stream.controller');
const { anilistPost, USER_AGENT } = require('../utils/anilistClient');
const providerService = require('../services/provider.service');
const { enrichWithTmdb } = require('../services/tmdb.service');

const router = express.Router();

// Normalize AniList media to KIZORA anime format
const normalizeAnime = (item) => {
  if (!item) return null;
  return {
    _id: String(item.id || '1'),
    malId: item.idMal || item.id,
    title: item.title?.english || item.title?.romaji || 'Untitled Anime',
    japaneseTitle: item.title?.native || item.title?.romaji || '',
    synopsis: item.description?.replace(/<[^>]*>?/gm, '')?.substring(0, 500) || 'No synopsis available.',
    coverImage: item.coverImage?.extraLarge || item.coverImage?.large || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800&auto=format&fit=crop',
    bannerImage: item.bannerImage || item.coverImage?.extraLarge || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1600&auto=format&fit=crop',
    genres: item.genres || ['Action'],
    totalEpisodes: item.episodes || null,
    status: item.status === 'RELEASING' ? 'Ongoing' : (item.status === 'FINISHED' ? 'Completed' : 'Upcoming'),
    releaseYear: item.seasonYear || new Date().getFullYear(),
    score: item.averageScore ? (item.averageScore / 10).toFixed(1) : null,
    type: item.type || 'TV',
    format: item.format || 'TV',
    relations: (item.relations?.edges || [])
      .filter(edge => edge.node.type === 'ANIME')
      .map(edge => ({
        id: String(edge.node.id),
        malId: edge.node.idMal,
        title: edge.node.title?.english || edge.node.title?.romaji || 'Untitled',
        relationType: edge.relationType,
        format: edge.node.format,
        status: edge.node.status,
        episodes: edge.node.episodes,
        coverImage: edge.node.coverImage?.large
      }))
  };
};

// AniList GraphQL helper - primary API (no rate limits for public queries)
const fetchAniListCatalog = async (sort = 'POPULARITY_DESC', perPage = 12, search = null) => {
  const query = `
    query ($sort: [MediaSort], $perPage: Int, $search: String) {
      Page(page: 1, perPage: $perPage) {
        media(type: ANIME, sort: $sort, search: $search) {
          id
          idMal
          title { romaji english native }
          description
          coverImage { extraLarge large }
          bannerImage
          genres
          episodes
          status
          seasonYear
          averageScore
          format
          relations {
            edges {
              relationType
              node {
                id
                idMal
                title { romaji english native }
                type
                format
                status
                episodes
                coverImage { large }
              }
            }
          }
        }
      }
    }
  `;
  const vars = { perPage, sort: [sort], search: search || null };

  const res = await anilistPost(query, vars);

  return (res.data?.data?.Page?.media || []).map(normalizeAnime);
};

/**
 * @route   GET /api/provider/spotlight
 * @desc    Fetch spotlight anime for the hero carousel (Cached 1 hr)
 */
router.get('/spotlight', cacheMiddleware(3600), async (req, res) => {
  try {
    const catalog = await fetchAniListCatalog('POPULARITY_DESC', 6);
    return res.status(200).json(catalog);
  } catch (error) {
    console.warn(`[API] Spotlight fetch failed: ${error.message}`);
    return res.status(500).json({ error: 'Spotlight catalog temporarily unavailable' });
  }
});

/**
 * @route   GET /api/provider/trending
 * @desc    Fetch currently airing trending anime (Cached 30 min)
 */
router.get('/trending', cacheMiddleware(1800), async (req, res) => {
  try {
    const catalog = await fetchAniListCatalog('TRENDING_DESC', 12);
    return res.status(200).json(catalog);
  } catch (error) {
    console.warn(`[API] Trending fetch failed: ${error.message}`);
    return res.status(500).json({ error: 'Trending catalog temporarily unavailable' });
  }
});

/**
 * @route   GET /api/provider/recent
 * @desc    Fetch recent seasonal anime (Cached 15 min)
 */
router.get('/recent', cacheMiddleware(900), async (req, res) => {
  try {
    const catalog = await fetchAniListCatalog('START_DATE_DESC', 12);
    return res.status(200).json(catalog);
  } catch (error) {
    console.warn(`[API] Recent fetch failed: ${error.message}`);
    return res.status(500).json({ error: 'Recent releases catalog temporarily unavailable' });
  }
});

/**
 * @route   GET /api/provider/popular
 * @desc    Fetch all-time popular anime (Cached 1 hr)
 */
router.get('/popular', cacheMiddleware(3600), async (req, res) => {
  try {
    const catalog = await fetchAniListCatalog('POPULARITY_DESC', 12);
    return res.status(200).json(catalog);
  } catch (error) {
    console.warn(`[API] Popular fetch failed: ${error.message}`);
    return res.status(500).json({ error: 'Popular catalog temporarily unavailable' });
  }
});

/**
 * @route   GET /api/provider/recommendations
 * @desc    Fetch recommended anime based on an anime ID
 */
router.get('/recommendations', cacheMiddleware(1800), async (req, res) => {
  const { basedOn } = req.query;
  if (!basedOn) {
    return res.redirect('/api/provider/trending');
  }
  try {
    // Use SCORE_DESC as recommendation fallback
    const catalog = await fetchAniListCatalog('SCORE_DESC', 12);
    return res.status(200).json(catalog);
  } catch (error) {
    console.warn(`[API] Recommendations fetch failed: ${error.message}`);
    return res.status(500).json({ error: 'Recommendations unavailable' });
  }
});

const { getWeeklySchedule } = require('../controllers/schedule.controller');

/**
 * @route   GET /api/provider/schedule
 * @desc    Fetch real weekly anime release schedule
 */
router.get('/schedule', (req, res) => {
  return getWeeklySchedule(req, res);
});

/**
 * @route   GET /api/provider/genres
 * @desc    Fetch genre list (Cached 24 hrs)
 */
router.get('/genres', cacheMiddleware(86400), async (req, res) => {
  try {
    const response = await axios.get('https://api.jikan.moe/v4/genres/anime', { timeout: 5000 });
    const genres = (response.data.data || []).map(g => ({
      id: g.mal_id,
      name: g.name,
      count: g.count
    }));
    return res.status(200).json(genres);
  } catch (error) {
    console.warn(`[API] Genres fetch failed: ${error.message}`);
    const defaultGenres = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'];
    return res.status(200).json(defaultGenres.map((g, idx) => ({ id: idx + 1, name: g, count: 100 })));
  }
});

/**
 * @route   GET /api/provider/search
 * @desc    Search anime by query
 */
router.get('/search', cacheMiddleware(300), async (req, res) => {
  const { q, limit } = req.query;
  if (!q) {
    return res.status(200).json([]);
  }
  try {
    const results = await fetchAniListCatalog('SEARCH_MATCH', limit || 24, q);
    return res.status(200).json(results);
  } catch (error) {
    console.warn(`[API] Search failed for "${q}": ${error.message}`);
    return res.status(500).json({ message: 'Error searching anime' });
  }
});

/**
 * @route   GET /api/provider/info/:animeId
 * @desc    Fetch anime details by ID (using AniList GraphQL), enriched with TMDb data
 */
router.get('/info/:animeId', cacheMiddleware(1800), async (req, res) => {
  try {
    const { animeId } = req.params;
    const normalized = await getAnimeInfoWithFallback(animeId);
    // Enrich with TMDb: trailers, cast, watch providers, ratings
    const enriched = await enrichWithTmdb(normalized);
    return res.status(200).json(enriched);
  } catch (error) {
    console.error(`[ERROR] Anime Info API error: ${error.message}`);
    return res.status(500).json({ error: 'Unable to load anime information' });
  }
});

/**
 * @route   GET /api/provider/health
 * @desc    Provider health check
 */
router.get('/health', async (req, res) => {
  return res.status(200).json({ status: 'ok', api: 'anilist', message: 'AniList GraphQL API primary' });
});

/**
 * @route   GET /api/provider/test/:animeId/:episodeNumber
 * @desc    Development route: run full provider diagnostic (language-aware)
 *          Only available when NODE_ENV !== 'production'
 */
router.get('/test/:animeId/:episodeNumber', async (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Not found' });
  }

  const { animeId, episodeNumber } = req.params;
  const epNum = parseInt(episodeNumber, 10) || 1;
  const language = req.query.language || 'sub';

  let info = await getAnimeInfoWithFallback(animeId).catch(() => null);
  if (!info || !info.title) {
    info = { title: `Anime ${animeId}`, japaneseTitle: '', synonyms: [] };
  }

  const diagnostic = await providerService.runProviderDiagnostic(animeId, epNum, info, language);
  return res.status(200).json(diagnostic);
});

/**
 * @route   GET /api/provider/episodes/:animeId
 * @desc    Fetch episode list dynamically resolved across providers
 */
router.get('/episodes/:animeId', cacheMiddleware(1800), async (req, res) => {
  try {
    const { animeId } = req.params;
    let info = await getAnimeInfoWithFallback(animeId).catch(() => null);
    if (!info || !info.title) {
      info = { title: `Anime ${animeId}`, japaneseTitle: '', synonyms: [], totalEpisodes: 24 };
    }
    const { resolveEpisodes } = require('../services/provider.service');
    const episodes = await resolveEpisodes(animeId, info);
    return res.status(200).json(episodes);
  } catch (error) {
    console.error(`[ERROR] Episode list fetch failed: ${error.message}`);
    // Generate mock episodes for testing
    const mockEpisodes = Array.from({ length: 12 }, (_, i) => ({
      number: i + 1,
      title: `Episode ${i + 1}`,
      streamingSources: []
    }));
    return res.status(200).json(mockEpisodes);
  }
});

/**
 * @route   GET /api/provider/stream/:animeId/:episodeNumber
 * @desc    Lazy single-episode stream resolution
 */
router.get('/stream/:animeId/:episodeNumber', (req, res) => {
  return getLiveStreamSources(req, res);
});

/**
 * @route   GET /api/provider/servers/:animeId/:episodeNumber
 * @desc    Get all available servers for a specific episode
 */
router.get('/servers/:animeId/:episodeNumber', (req, res) => {
  return getAvailableServers(req, res);
});

/**
 * @route   GET /api/provider/episode/:animeId/:episodeNumber
 * @desc    Alias for stream resolution
 */
router.get('/episode/:animeId/:episodeNumber', (req, res) => {
  return getLiveStreamSources(req, res);
});

/**
 * @route   DELETE /api/provider/stream/:animeId/:episodeNumber
 * @desc    Invalidate stream cache
 */
router.delete('/stream/:animeId/:episodeNumber', (req, res) => {
  return invalidateStreamCache(req, res);
});

module.exports = router;
const axios = require('axios');

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

// Cache TTL: 1 hour
const TMDB_CACHE_TTL = 60 * 60 * 1000;
const tmdbCache = new Map();

const getCached = (key) => {
  const entry = tmdbCache.get(key);
  if (entry && Date.now() < entry.expires) return entry.data;
  if (entry) tmdbCache.delete(key);
  return null;
};

const setCached = (key, data) => {
  tmdbCache.set(key, { data, expires: Date.now() + TMDB_CACHE_TTL });
};

const tmdbRequest = async (endpoint, params = {}) => {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey || apiKey === 'your-tmdb-api-key') {
    throw new Error('TMDB_API_KEY not configured');
  }

  const cacheKey = `tmdb:${endpoint}:${JSON.stringify(params)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const response = await axios.get(`${TMDB_BASE_URL}${endpoint}`, {
      params: {
        api_key: apiKey,
        language: 'en-US',
        ...params
      },
      timeout: 10000
    });

    setCached(cacheKey, response.data);
    return response.data;
  } catch (error) {
    console.warn(`[TMDB] Request failed for ${endpoint}:`, error.message);
    throw error;
  }
};

/**
 * Search TMDb for anime by title
 * Returns TMDb ID and basic info for matching anime
 */
const searchAnimeOnTmdb = async (title, year = null) => {
  const query = year ? `${title} ${year}` : title;
  const data = await tmdbRequest('/search/tv', {
    query: encodeURIComponent(query),
    include_adult: false
  });

  // Filter for animation/anime content
  const animeResults = (data.results || [])
    .filter(item =>
      item.origin_country?.includes('JP') ||
      item.genre_ids?.includes(16) || // Animation genre
      item.original_language === 'ja'
    )
    .slice(0, 5);

  return animeResults;
};

/**
 * Get TMDb TV series details by TMDb ID
 */
const getTmdbTvDetails = async (tmdbId) => {
  return tmdbRequest(`/tv/${tmdbId}`, {
    append_to_response: 'credits,videos,watch/providers,external_ids,aggregate_ratings'
  });
};

/**
 * Get TMDb TV series credits (cast)
 */
const getTmdbTvCredits = async (tmdbId) => {
  const data = await tmdbRequest(`/tv/${tmdbId}/credits`);
  return data.cast?.slice(0, 10) || []; // Top 10 cast members
};

/**
 * Get TMDb TV series videos (trailers, teasers)
 */
const getTmdbTvVideos = async (tmdbId) => {
  const data = await tmdbRequest(`/tv/${tmdbId}/videos`);
  const videos = data.results || [];

  // Prioritize: Trailers > Teasers > Featurettes > Clips
  const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube');
  const teaser = videos.find(v => v.type === 'Teaser' && v.site === 'YouTube');
  const featurette = videos.find(v => v.type === 'Featurette' && v.site === 'YouTube');

  return {
    trailer: trailer || teaser || featurette || videos[0],
    all: videos.filter(v => v.site === 'YouTube').slice(0, 5)
  };
};

/**
 * Get watch providers (streaming availability)
 */
const getTmdbWatchProviders = async (tmdbId) => {
  const data = await tmdbRequest(`/tv/${tmdbId}/watch/providers`);
  return data.results || {};
};

/**
 * Map AniList ID to TMDb ID using external_ids
 */
const getTmdbIdFromAniList = async (anilistId) => {
  // Try to get from AniList external IDs first
  try {
    const { anilistPost } = require('../utils/anilistClient');
    const query = `
      query ($id: Int) {
        Media (id: $id, type: ANIME) {
          externalLinks {
            site
            url
          }
        }
      }
    `;
    const response = await anilistPost(query, { id: parseInt(anilistId) });
    const links = response.data?.data?.Media?.externalLinks || [];

    // Look for TheMovieDB link
    const tmdbLink = links.find(l => l.site === 'TheMovieDB' || l.site === 'TMDb');
    if (tmdbLink) {
      const match = tmdbLink.url.match(/\/tv\/(\d+)/);
      if (match) return match[1];
    }
  } catch (err) {
    console.warn('[TMDB] Could not get TMDb ID from AniList:', err.message);
  }

  return null;
};

/**
 * Enrich anime data with TMDb information
 */
const enrichWithTmdb = async (anime) => {
  const anilistId = anime.anilistId || anime.malId || anime._id;
  const title = anime.title;
  const year = anime.releaseYear;

  let tmdbId = await getTmdbIdFromAniList(anilistId);

  // If no direct mapping, search by title
  if (!tmdbId) {
    let searchResults = [];
    try {
      searchResults = await searchAnimeOnTmdb(title, year);
    } catch (searchErr) {
      console.warn(`[TMDB] Search failed for "${title}":`, searchErr.message);
    }
    
    if (searchResults.length > 0) {
      // Prefer exact title match
      const exactMatch = searchResults.find(r =>
        r.name.toLowerCase() === title.toLowerCase() ||
        r.original_name?.toLowerCase() === title.toLowerCase()
      );
      tmdbId = exactMatch?.id || searchResults[0].id;
    }
  }

  if (!tmdbId) {
    console.log(`[TMDB] No TMDb match found for ${title}`);
    return { ...anime, tmdbId: null };
  }

  try {
    const [details, videos, watchProviders] = await Promise.allSettled([
      getTmdbTvDetails(tmdbId),
      getTmdbTvVideos(tmdbId),
      getTmdbWatchProviders(tmdbId)
    ]);

    const tmdbData = details.status === 'fulfilled' ? details.value : null;
    const videoData = videos.status === 'fulfilled' ? videos.value : { trailer: null, all: [] };
    const providerData = watchProviders.status === 'fulfilled' ? watchProviders.value : {};

    // Extract US watch providers (or first available region)
    const regionProviders = providerData.US || providerData.GB || providerData.CA ||
                           Object.values(providerData)[0] || {};

    const flatrate = regionProviders.flatrate || []; // Subscription
    const rent = regionProviders.rent || []; // Rent
    const buy = regionProviders.buy || []; // Buy
    const ads = regionProviders.ads || []; // Free with ads

    return {
      ...anime,
      tmdbId,
      tmdb: {
        // Rating
        vote_average: tmdbData?.vote_average,
        vote_count: tmdbData?.vote_count,

        // Trailer
        trailer: videoData.trailer ? {
          key: videoData.trailer.key,
          name: videoData.trailer.name,
          site: videoData.trailer.site,
          type: videoData.trailer.type,
          url: `https://www.youtube.com/watch?v=${videoData.trailer.key}`,
          embedUrl: `https://www.youtube.com/embed/${videoData.trailer.key}`
        } : null,
        allVideos: videoData.all.map(v => ({
          key: v.key,
          name: v.name,
          type: v.type,
          url: `https://www.youtube.com/watch?v=${v.key}`,
          embedUrl: `https://www.youtube.com/embed/${v.key}`
        })),

        // Cast (top 10)
        cast: tmdbData?.credits?.cast?.slice(0, 10).map(c => ({
          id: c.id,
          name: c.name,
          character: c.character,
          profile_path: c.profile_path ? `${TMDB_IMAGE_BASE}/w185${c.profile_path}` : null
        })) || [],

        // Crew (directors, writers)
        crew: tmdbData?.credits?.crew
          ?.filter(c => ['Director', 'Writer', 'Screenplay', 'Series Composition'].includes(c.job))
          ?.slice(0, 5)
          ?.map(c => ({
            id: c.id,
            name: c.name,
            job: c.job,
            profile_path: c.profile_path ? `${TMDB_IMAGE_BASE}/w185${c.profile_path}` : null
          })) || [],

        // Watch providers
        watchProviders: {
          flatrate: flatrate.map(p => ({
            provider_id: p.provider_id,
            provider_name: p.provider_name,
            logo_path: p.logo_path ? `${TMDB_IMAGE_BASE}/w92${p.logo_path}` : null,
            display_priority: p.display_priority
          })),
          rent: rent.map(p => ({
            provider_id: p.provider_id,
            provider_name: p.provider_name,
            logo_path: p.logo_path ? `${TMDB_IMAGE_BASE}/w92${p.logo_path}` : null
          })),
          buy: buy.map(p => ({
            provider_id: p.provider_id,
            provider_name: p.provider_name,
            logo_path: p.logo_path ? `${TMDB_IMAGE_BASE}/w92${p.logo_path}` : null
          })),
          ads: ads.map(p => ({
            provider_id: p.provider_id,
            provider_name: p.provider_name,
            logo_path: p.logo_path ? `${TMDB_IMAGE_BASE}/w92${p.logo_path}` : null
          }))
        },

        // Additional metadata
        number_of_seasons: tmdbData?.number_of_seasons,
        number_of_episodes: tmdbData?.number_of_episodes,
        episode_run_time: tmdbData?.episode_run_time,
        networks: tmdbData?.networks,
        production_companies: tmdbData?.production_companies,
        created_by: tmdbData?.created_by,
        last_air_date: tmdbData?.last_air_date,
        next_episode_to_air: tmdbData?.next_episode_to_air
      }
    };
  } catch (error) {
    console.warn(`[TMDB] Failed to enrich ${title}:`, error.message);
    return { ...anime, tmdbId };
  }
};

module.exports = {
  searchAnimeOnTmdb,
  getTmdbTvDetails,
  getTmdbTvCredits,
  getTmdbTvVideos,
  getTmdbWatchProviders,
  getTmdbIdFromAniList,
  enrichWithTmdb,
  TMDB_IMAGE_BASE
};
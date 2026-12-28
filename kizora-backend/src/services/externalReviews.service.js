const axios = require('axios');
const { getTrendingMovies, isTmdbConfigured } = require('./tmdb.service');

const JIKAN_BASE_URL = 'https://api.jikan.moe/v4';
const ANILIST_URL = 'https://graphql.anilist.co';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const CACHE_TTL = 15 * 60 * 1000;

const reviewCache = new Map();
const reviewByIdCache = new Map();

const getCached = (key) => {
  const entry = reviewCache.get(key);
  if (entry && Date.now() < entry.expires) return entry.data;
  if (entry) reviewCache.delete(key);
  return null;
};

const setCached = (key, data) => {
  reviewCache.set(key, { data, expires: Date.now() + CACHE_TTL });
  if (Array.isArray(data)) {
    for (const item of data) {
      if (item && item._id) {
        reviewByIdCache.set(String(item._id), { data: item, expires: Date.now() + CACHE_TTL });
      }
    }
  }
};

const getExternalReviewById = (id) => {
  const entry = reviewByIdCache.get(String(id));
  if (entry && Date.now() < entry.expires) return entry.data;
  if (entry) reviewByIdCache.delete(String(id));
  return null;
};

const toHalfStepRating = (raw, scale = 10) => {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 7.5;
  const scaled = scale === 100 ? num / 10 : num;
  return Math.min(10, Math.max(0.5, Math.round(scaled * 2) / 2));
};

const getTmdbCredentials = () => {
  const apiKey = (process.env.TMDB_API_KEY || process.env.TMDB_API || '').trim();
  const readToken = (process.env.TMDB_READ_ACCESS_TOKEN || process.env.API_read_access_token || '').trim();
  return {
    apiKey: apiKey && apiKey !== 'your-tmdb-api-key' && apiKey.length > 5 ? apiKey : '',
    readToken,
  };
};

const fetchJikanAnimeReviews = async (malId, mediaTitle = '') => {
  const cacheKey = `jikan:reviews:${malId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const res = await axios.get(`${JIKAN_BASE_URL}/anime/${malId}/reviews`, { timeout: 8000 });
    const rows = Array.isArray(res.data?.data) ? res.data.data : [];
    const normalized = rows.slice(0, 10).map((r) => ({
      _id: `mal-${r.mal_id}`,
      mediaId: String(malId),
      mediaType: 'anime',
      mediaTitle: mediaTitle || `Anime #${malId}`,
      mediaPoster: '',
      authorName: r.user?.username || 'MAL Reviewer',
      authorAvatar: r.user?.images?.jpg?.image_url || '',
      rating: toHalfStepRating(r.score, 10),
      headline: Array.isArray(r.tags) && r.tags.length ? r.tags.join(' • ') : 'MyAnimeList Review',
      content: (r.review || '').trim(),
      containsSpoilers: Boolean(r.is_spoiler),
      likesCount: Number(r.reactions?.overall) || 0,
      helpfulCount: Number(r.reactions?.nice) || 0,
      createdAt: r.date || new Date().toISOString(),
      source: 'MyAnimeList',
      externalUrl: r.url || `https://myanimelist.net/anime/${malId}/reviews`,
      isExternal: true,
    }));
    setCached(cacheKey, normalized);
    return normalized;
  } catch {
    return [];
  }
};

const fetchAniListMediaReviews = async ({ malId, anilistId, mediaType = 'anime', rawMediaId, mediaTitle = '' }) => {
  const cacheKey = `anilist:reviews:${mediaType}:${rawMediaId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const query = malId
    ? `
      query ($idMal: Int) {
        Media(idMal: $idMal, type: ANIME) {
          id
          title { english romaji }
          coverImage { large }
          reviews(page: 1, perPage: 8, sort: [RATING_DESC]) {
            nodes {
              id
              summary
              body
              rating
              score
              siteUrl
              createdAt
              user { name avatar { large } }
            }
          }
        }
      }
    `
    : `
      query ($id: Int) {
        Media(id: $id, type: ANIME) {
          id
          title { english romaji }
          coverImage { large }
          reviews(page: 1, perPage: 8, sort: [RATING_DESC]) {
            nodes {
              id
              summary
              body
              rating
              score
              siteUrl
              createdAt
              user { name avatar { large } }
            }
          }
        }
      }
    `;

  try {
    const res = await axios.post(
      ANILIST_URL,
      {
        query,
        variables: malId ? { idMal: Number(malId) } : { id: Number(anilistId) },
      },
      { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: 8000 }
    );
    const media = res.data?.data?.Media;
    const nodes = media?.reviews?.nodes || [];
    const title = mediaTitle || media?.title?.english || media?.title?.romaji || 'Untitled';
    const normalized = nodes.map((r) => ({
      _id: `anilist-${r.id}`,
      mediaId: String(rawMediaId),
      mediaType,
      mediaTitle: title,
      mediaPoster: media?.coverImage?.large || '',
      authorName: r.user?.name || 'AniList Reviewer',
      authorAvatar: r.user?.avatar?.large || '',
      rating: toHalfStepRating(r.score, 100),
      headline: (r.summary || 'AniList Review').slice(0, 140),
      content: (r.body || r.summary || '').replace(/~!|!~/g, '').trim(),
      containsSpoilers: /~!.+!~/s.test(r.body || ''),
      likesCount: Number(r.rating) || 0,
      helpfulCount: Number(r.rating) || 0,
      createdAt: r.createdAt ? new Date(r.createdAt * 1000).toISOString() : new Date().toISOString(),
      source: 'AniList',
      externalUrl: r.siteUrl || `https://anilist.co/review/${r.id}`,
      isExternal: true,
    }));
    setCached(cacheKey, normalized);
    return normalized;
  } catch {
    return [];
  }
};

const fetchTmdbMovieReviews = async (tmdbId, mediaTitle = '', mediaPoster = '') => {
  if (!isTmdbConfigured() || !/^\d+$/.test(String(tmdbId))) return [];
  const cacheKey = `tmdb:reviews:${tmdbId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { apiKey, readToken } = getTmdbCredentials();
  try {
    const res = await axios.get(`${TMDB_BASE_URL}/movie/${tmdbId}/reviews`, {
      params: { ...(apiKey ? { api_key: apiKey } : {}), language: 'en-US', page: 1 },
      headers: readToken && !apiKey ? { Authorization: `Bearer ${readToken}` } : undefined,
      timeout: 8000,
    });
    const rows = Array.isArray(res.data?.results) ? res.data.results : [];
    const normalized = rows.slice(0, 10).map((r) => ({
      _id: `tmdb-${r.id}`,
      mediaId: String(tmdbId),
      mediaType: 'movie',
      mediaTitle: mediaTitle || `Movie #${tmdbId}`,
      mediaPoster,
      authorName: r.author || r.author_details?.username || 'TMDB Reviewer',
      authorAvatar: r.author_details?.avatar_path
        ? r.author_details.avatar_path.startsWith('/http')
          ? r.author_details.avatar_path.slice(1)
          : `https://image.tmdb.org/t/p/w185${r.author_details.avatar_path}`
        : '',
      rating: toHalfStepRating(r.author_details?.rating, 10),
      headline: 'TMDB Community Review',
      content: (r.content || '').trim(),
      containsSpoilers: false,
      likesCount: 0,
      helpfulCount: 0,
      createdAt: r.created_at || new Date().toISOString(),
      source: 'TMDB',
      externalUrl: r.url || `https://www.themoviedb.org/movie/${tmdbId}/reviews`,
      isExternal: true,
    }));
    setCached(cacheKey, normalized);
    return normalized;
  } catch {
    return [];
  }
};

const fetchExternalReviewsForMedia = async (mediaType, mediaId) => {
  const idStr = String(mediaId || '');
  if (mediaType === 'anime') {
    const numericId = Number(idStr);
    if (!Number.isFinite(numericId) || numericId <= 0) return [];
    const [malReviews, aniListReviews] = await Promise.all([
      fetchJikanAnimeReviews(numericId),
      fetchAniListMediaReviews({ malId: numericId, mediaType: 'anime', rawMediaId: idStr }),
    ]);
    return [...malReviews, ...aniListReviews];
  }

  if (mediaType === 'movie') {
    if (idStr.startsWith('almovie-')) {
      const alId = Number(idStr.replace(/^almovie-/, ''));
      if (!Number.isFinite(alId) || alId <= 0) return [];
      return fetchAniListMediaReviews({ anilistId: alId, mediaType: 'movie', rawMediaId: idStr });
    }
    return fetchTmdbMovieReviews(idStr);
  }

  return [];
};

const fetchLatestExternalReviews = async ({ mediaType = '' } = {}) => {
  const cacheKey = `external:latest:${mediaType || 'all'}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const tasks = [];

  if (!mediaType || mediaType === 'anime') {
    tasks.push(
      axios
        .get(`${JIKAN_BASE_URL}/reviews/anime`, { params: { preliminary: false }, timeout: 8000 })
        .then((res) =>
          (res.data?.data || []).slice(0, 10).map((r) => ({
            _id: `mal-${r.mal_id}`,
            mediaId: String(r.entry?.mal_id || ''),
            mediaType: 'anime',
            mediaTitle: r.entry?.title || 'Anime',
            mediaPoster: r.entry?.images?.jpg?.large_image_url || r.entry?.images?.jpg?.image_url || '',
            authorName: r.user?.username || 'MAL Reviewer',
            authorAvatar: r.user?.images?.jpg?.image_url || '',
            rating: toHalfStepRating(r.score, 10),
            headline: Array.isArray(r.tags) && r.tags.length ? r.tags.join(' • ') : 'MyAnimeList Review',
            content: (r.review || '').trim(),
            containsSpoilers: Boolean(r.is_spoiler),
            likesCount: Number(r.reactions?.overall) || 0,
            helpfulCount: Number(r.reactions?.nice) || 0,
            createdAt: r.date || new Date().toISOString(),
            source: 'MyAnimeList',
            externalUrl: r.url || 'https://myanimelist.net/reviews.php?t=anime',
            isExternal: true,
          }))
        )
        .catch(() => [])
    );

    tasks.push(
      axios
        .post(
          ANILIST_URL,
          {
            query: `
              query {
                Page(page: 1, perPage: 8) {
                  reviews(sort: [CREATED_AT_DESC]) {
                    id
                    summary
                    body
                    rating
                    score
                    siteUrl
                    createdAt
                    user { name avatar { large } }
                    media { id idMal type title { english romaji } coverImage { large } }
                  }
                }
              }
            `,
          },
          { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: 8000 }
        )
        .then((res) =>
          (res.data?.data?.Page?.reviews || [])
            .filter((r) => r.media?.type === 'ANIME' && r.media?.idMal)
            .map((r) => ({
              _id: `anilist-${r.id}`,
              mediaId: String(r.media.idMal),
              mediaType: 'anime',
              mediaTitle: r.media.title?.english || r.media.title?.romaji || 'Anime',
              mediaPoster: r.media.coverImage?.large || '',
              authorName: r.user?.name || 'AniList Reviewer',
              authorAvatar: r.user?.avatar?.large || '',
              rating: toHalfStepRating(r.score, 100),
              headline: (r.summary || 'AniList Review').slice(0, 140),
              content: (r.body || r.summary || '').replace(/~!|!~/g, '').trim(),
              containsSpoilers: /~!.+!~/s.test(r.body || ''),
              likesCount: Number(r.rating) || 0,
              helpfulCount: Number(r.rating) || 0,
              createdAt: r.createdAt ? new Date(r.createdAt * 1000).toISOString() : new Date().toISOString(),
              source: 'AniList',
              externalUrl: r.siteUrl || `https://anilist.co/review/${r.id}`,
              isExternal: true,
            }))
        )
        .catch(() => [])
    );
  }

  if ((!mediaType || mediaType === 'movie') && isTmdbConfigured()) {
    tasks.push(
      getTrendingMovies({ page: 1 })
        .then(async (trending) => {
          const top = (trending?.results || []).slice(0, 3);
          const nested = await Promise.all(
            top.map((m) => fetchTmdbMovieReviews(m.id, m.title, m.poster))
          );
          return nested.flat();
        })
        .catch(() => [])
    );
  }

  const settled = await Promise.all(tasks);
  const combined = settled.flat().filter((r) => r && r.mediaId && r.content);
  setCached(cacheKey, combined);
  return combined;
};

module.exports = {
  fetchExternalReviewsForMedia,
  fetchLatestExternalReviews,
  getExternalReviewById,
};

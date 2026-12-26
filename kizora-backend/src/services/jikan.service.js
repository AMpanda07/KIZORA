const axios = require('axios');
const { anilistPost } = require('../utils/anilistClient');

const JIKAN_BASE = 'https://api.jikan.moe/v4';
const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = new Map();

const getCached = (key) => {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() < entry.expires) return entry.data;
  cache.delete(key);
  return null;
};

const setCached = (key, data, ttl = CACHE_TTL_MS) => {
  cache.set(key, { data, expires: Date.now() + ttl });
};

const jikanRequest = async (path, params = {}, attempt = 0) => {
  const cleanParams = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') cleanParams[k] = v;
  }
  const cacheKey = `jikan:${path}:${JSON.stringify(cleanParams)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const res = await axios.get(`${JIKAN_BASE}${path}`, {
      params: cleanParams,
      timeout: 8000,
      headers: { Accept: 'application/json' },
    });
    setCached(cacheKey, res.data);
    return res.data;
  } catch (err) {
    if (err.response?.status === 429 && attempt < 1) {
      await new Promise((r) => setTimeout(r, 700));
      return jikanRequest(path, params, attempt + 1);
    }
    throw err;
  }
};

const normalizeAniListMedia = (item) => {
  if (!item) return null;
  return {
    id: String(item.idMal || item.id),
    malId: item.idMal || item.id,
    anilistId: item.id,
    mediaType: 'anime',
    title: item.title?.english || item.title?.romaji || 'Untitled Anime',
    originalTitle: item.title?.native || item.title?.romaji || '',
    synopsis: (item.description || '').replace(/<[^>]*>/g, ''),
    poster: item.coverImage?.extraLarge || item.coverImage?.large || '',
    posterFallback: item.coverImage?.large || '',
    banner: item.bannerImage || item.coverImage?.extraLarge || '',
    format: item.format || 'TV',
    status: item.status === 'RELEASING' ? 'Currently Airing' : item.status === 'FINISHED' ? 'Finished Airing' : 'Not yet aired',
    episodes: item.episodes || null,
    duration: item.duration ? `${item.duration} min` : '',
    season: item.season ? item.season.toLowerCase() : '',
    year: item.seasonYear || null,
    externalScore: item.averageScore ? Number((item.averageScore / 10).toFixed(1)) : null,
    externalScoreCount: item.popularity || 0,
    rank: null,
    popularity: item.popularity || null,
    genres: (item.genres || []).map((name, idx) => ({ id: idx + 1, name })),
    studios: (item.studios?.nodes || []).map((s) => ({ id: s.id, name: s.name })),
    airedString: '',
    broadcast: '',
    trailerUrl: item.trailer?.site === 'youtube' ? `https://www.youtube.com/embed/${item.trailer.id}` : null,
  };
};

async function fetchAniListFallback({ sort = 'POPULARITY_DESC', status, season, seasonYear, search, page = 1, perPage = 18 } = {}) {
  const query = `
    query ($page: Int, $perPage: Int, $sort: [MediaSort], $status: MediaStatus, $season: MediaSeason, $seasonYear: Int, $search: String) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { currentPage hasNextPage }
        media(type: ANIME, isAdult: false, sort: $sort, status: $status, season: $season, seasonYear: $seasonYear, search: $search) {
          id
          idMal
          title { romaji english native }
          description
          coverImage { extraLarge large }
          bannerImage
          format
          status
          episodes
          duration
          season
          seasonYear
          averageScore
          popularity
          genres
          studios(isMain: true) { nodes { id name } }
          trailer { id site }
        }
      }
    }
  `;
  const res = await anilistPost(query, {
    page: Number(page) || 1,
    perPage: Number(perPage) || 18,
    sort: [sort],
    status: status || undefined,
    season: season ? season.toUpperCase() : undefined,
    seasonYear: seasonYear ? Number(seasonYear) : undefined,
    search: search || undefined,
  });
  const p = res.data?.data?.Page;
  return {
    results: (p?.media || []).map(normalizeAniListMedia).filter(Boolean),
    pagination: {
      current_page: p?.pageInfo?.currentPage || Number(page),
      has_next_page: Boolean(p?.pageInfo?.hasNextPage),
    },
  };
}

const normalizeJikanAnime = (item) => {
  if (!item) return null;
  return {
    id: String(item.mal_id),
    malId: item.mal_id,
    mediaType: 'anime',
    title: item.title_english || item.title || 'Untitled Anime',
    originalTitle: item.title_japanese || item.title || '',
    synopsis: item.synopsis || '',
    poster: item.images?.jpg?.large_image_url || item.images?.webp?.large_image_url || item.images?.jpg?.image_url || '',
    posterFallback: item.images?.jpg?.image_url || item.images?.webp?.image_url || '',
    banner: item.trailer?.images?.maximum_image_url || item.images?.jpg?.large_image_url || '',
    format: item.type || 'TV',
    status: item.status || 'Unknown',
    episodes: item.episodes || null,
    duration: item.duration || '',
    season: item.season || '',
    year: item.year || item.aired?.prop?.from?.year || null,
    externalScore: item.score || null,
    externalScoreCount: item.scored_by || 0,
    rank: item.rank || null,
    popularity: item.popularity || null,
    genres: (item.genres || []).map((g) => ({ id: g.mal_id, name: g.name })),
    studios: (item.studios || []).map((s) => ({ id: s.mal_id, name: s.name })),
    airedString: item.aired?.string || '',
    broadcast: item.broadcast?.string || '',
    trailerUrl: item.trailer?.embed_url || item.trailer?.url || null,
  };
};

const getTopAnime = async ({ page = 1, limit = 18, filter = '' } = {}) => {
  try {
    const data = await jikanRequest('/top/anime', { page, limit, filter: filter || undefined });
    return {
      results: (data.data || []).map(normalizeJikanAnime).filter(Boolean),
      pagination: data.pagination || { current_page: Number(page), has_next_page: false },
    };
  } catch {
    return fetchAniListFallback({ sort: 'TRENDING_DESC', page, perPage: limit });
  }
};

const getSeasonalAnime = async ({ year, season, page = 1, limit = 18 } = {}) => {
  try {
    const path = year && season ? `/seasons/${year}/${season}` : '/seasons/now';
    const data = await jikanRequest(path, { page, limit });
    return {
      results: (data.data || []).map(normalizeJikanAnime).filter(Boolean),
      pagination: data.pagination || { current_page: Number(page), has_next_page: false },
    };
  } catch {
    return fetchAniListFallback({ sort: 'POPULARITY_DESC', status: 'RELEASING', season, seasonYear: year, page, perPage: limit });
  }
};

const getUpcomingAnime = async ({ page = 1, limit = 18 } = {}) => {
  try {
    const data = await jikanRequest('/seasons/upcoming', { page, limit });
    return {
      results: (data.data || []).map(normalizeJikanAnime).filter(Boolean),
      pagination: data.pagination || { current_page: Number(page), has_next_page: false },
    };
  } catch {
    return fetchAniListFallback({ sort: 'POPULARITY_DESC', status: 'NOT_YET_RELEASED', page, perPage: limit });
  }
};

const searchAnime = async ({ q, genres, status, type, min_score, order_by = 'popularity', sort = 'asc', start_date, end_date, page = 1, limit = 18 } = {}) => {
  try {
    const data = await jikanRequest('/anime', {
      q: q || undefined,
      genres: genres || undefined,
      status: status || undefined,
      type: type || undefined,
      min_score: min_score || undefined,
      order_by: q ? undefined : order_by,
      sort: q ? undefined : sort,
      start_date: start_date || undefined,
      end_date: end_date || undefined,
      sfw: true,
      page,
      limit,
    });
    return {
      results: (data.data || []).map(normalizeJikanAnime).filter(Boolean),
      pagination: data.pagination || { current_page: Number(page), has_next_page: false },
    };
  } catch {
    const alStatus = status === 'airing' ? 'RELEASING' : status === 'complete' ? 'FINISHED' : status === 'upcoming' ? 'NOT_YET_RELEASED' : undefined;
    const alSort = order_by === 'score' ? 'SCORE_DESC' : order_by === 'start_date' ? 'START_DATE_DESC' : 'POPULARITY_DESC';
    return fetchAniListFallback({ search: q, status: alStatus, sort: alSort, page, perPage: limit });
  }
};

const getAnimeDetails = async (id) => {
  try {
    const [detailRes, recRes] = await Promise.allSettled([
      jikanRequest(`/anime/${id}/full`),
      jikanRequest(`/anime/${id}/recommendations`),
    ]);

    if (detailRes.status === 'fulfilled' && detailRes.value?.data) {
      const normalized = normalizeJikanAnime(detailRes.value.data);
      const recommendations =
        recRes.status === 'fulfilled'
          ? (recRes.value?.data || []).slice(0, 8).map((r) => ({
              id: String(r.entry?.mal_id),
              mediaType: 'anime',
              title: r.entry?.title || 'Untitled',
              poster: r.entry?.images?.jpg?.large_image_url || r.entry?.images?.jpg?.image_url || '',
            }))
          : [];

      return {
        ...normalized,
        relations: (detailRes.value.data.relations || []).flatMap((rel) =>
          (rel.entry || [])
            .filter((e) => e.type === 'anime')
            .map((e) => ({
              id: String(e.mal_id),
              mediaType: 'anime',
              relation: rel.relation,
              title: e.name,
            }))
        ),
        recommendations,
      };
    }
  } catch {
    /* fall through to AniList */
  }

  // AniList fallback by idMal or id
  const query = `
    query ($id: Int) {
      Media(idMal: $id, type: ANIME) {
        id idMal title { romaji english native } description
        coverImage { extraLarge large } bannerImage format status episodes duration
        season seasonYear averageScore popularity genres
        studios(isMain: true) { nodes { id name } }
        trailer { id site }
        recommendations(perPage: 8) {
          nodes { mediaRecommendation { id idMal title { romaji english } coverImage { large } } }
        }
      }
    }
  `;
  const res = await anilistPost(query, { id: parseInt(id, 10) });
  const media = res.data?.data?.Media;
  if (!media) return null;
  const base = normalizeAniListMedia(media);
  const recommendations = (media.recommendations?.nodes || [])
    .map((n) => n.mediaRecommendation)
    .filter(Boolean)
    .map((m) => ({
      id: String(m.idMal || m.id),
      mediaType: 'anime',
      title: m.title?.english || m.title?.romaji || 'Untitled',
      poster: m.coverImage?.large || '',
    }));
  return { ...base, relations: [], recommendations };
};

const getAnimeGenres = async () => {
  try {
    const data = await jikanRequest('/genres/anime');
    return (data.data || []).map((g) => ({ id: g.mal_id, name: g.name, count: g.count }));
  } catch {
    return [
      { id: 1, name: 'Action' },
      { id: 2, name: 'Adventure' },
      { id: 4, name: 'Comedy' },
      { id: 8, name: 'Drama' },
      { id: 10, name: 'Fantasy' },
      { id: 14, name: 'Horror' },
      { id: 7, name: 'Mystery' },
      { id: 22, name: 'Romance' },
      { id: 24, name: 'Sci-Fi' },
      { id: 36, name: 'Slice of Life' },
      { id: 30, name: 'Sports' },
      { id: 37, name: 'Supernatural' },
    ];
  }
};

module.exports = {
  getTopAnime,
  getSeasonalAnime,
  getUpcomingAnime,
  searchAnime,
  getAnimeDetails,
  getAnimeGenres,
  normalizeJikanAnime,
};

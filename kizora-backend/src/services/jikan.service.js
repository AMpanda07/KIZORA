const axios = require('axios');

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
      timeout: 15000,
      headers: { Accept: 'application/json' },
    });
    setCached(cacheKey, res.data);
    return res.data;
  } catch (err) {
    if (err.response?.status === 429 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      return jikanRequest(path, params, attempt + 1);
    }
    throw err;
  }
};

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
  const data = await jikanRequest('/top/anime', { page, limit, filter: filter || undefined });
  return {
    results: (data.data || []).map(normalizeJikanAnime).filter(Boolean),
    pagination: data.pagination || { current_page: Number(page), has_next_page: false },
  };
};

const getSeasonalAnime = async ({ year, season, page = 1, limit = 18 } = {}) => {
  const path = year && season ? `/seasons/${year}/${season}` : '/seasons/now';
  const data = await jikanRequest(path, { page, limit });
  return {
    results: (data.data || []).map(normalizeJikanAnime).filter(Boolean),
    pagination: data.pagination || { current_page: Number(page), has_next_page: false },
  };
};

const getUpcomingAnime = async ({ page = 1, limit = 18 } = {}) => {
  const data = await jikanRequest('/seasons/upcoming', { page, limit });
  return {
    results: (data.data || []).map(normalizeJikanAnime).filter(Boolean),
    pagination: data.pagination || { current_page: Number(page), has_next_page: false },
  };
};

const searchAnime = async ({ q, genres, status, type, min_score, order_by = 'popularity', sort = 'asc', start_date, end_date, page = 1, limit = 18 } = {}) => {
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
};

const getAnimeDetails = async (id) => {
  const [detailRes, recRes] = await Promise.allSettled([
    jikanRequest(`/anime/${id}/full`),
    jikanRequest(`/anime/${id}/recommendations`),
  ]);

  if (detailRes.status !== 'fulfilled' || !detailRes.value?.data) {
    return null;
  }

  const normalized = normalizeJikanAnime(detailRes.value.data);
  const recommendations =
    recRes.status === 'fulfilled'
      ? (recRes.value?.data || []).slice(0, 8).map((r) => ({
          id: String(r.entry?.mal_id),
          mediaType: 'anime',
          title: r.entry?.title || 'Untitled',
          poster: r.entry?.images?.webp?.large_image_url || r.entry?.images?.jpg?.image_url || '',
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
};

const getAnimeGenres = async () => {
  const data = await jikanRequest('/genres/anime');
  return (data.data || []).map((g) => ({ id: g.mal_id, name: g.name, count: g.count }));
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

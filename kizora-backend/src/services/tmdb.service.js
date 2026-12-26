const axios = require('axios');

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const TMDB_CACHE_TTL = 60 * 60 * 1000;
const tmdbCache = new Map();

const isTmdbConfigured = () => {
  const key = process.env.TMDB_API_KEY;
  return Boolean(key && key !== 'your-tmdb-api-key' && key.trim().length > 5);
};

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
  if (!isTmdbConfigured()) {
    const err = new Error('TMDB_API_KEY not configured');
    err.code = 'TMDB_NOT_CONFIGURED';
    throw err;
  }

  const cleanParams = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') cleanParams[k] = v;
  }

  const cacheKey = `tmdb:${endpoint}:${JSON.stringify(cleanParams)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const response = await axios.get(`${TMDB_BASE_URL}${endpoint}`, {
    params: {
      api_key: process.env.TMDB_API_KEY.trim(),
      language: 'en-US',
      ...cleanParams,
    },
    timeout: 10000,
  });

  setCached(cacheKey, response.data);
  return response.data;
};

const normalizeTmdbMovie = (m) => {
  if (!m) return null;
  const year = m.release_date ? Number(m.release_date.slice(0, 4)) : null;
  return {
    id: String(m.id),
    tmdbId: m.id,
    mediaType: 'movie',
    title: m.title || m.original_title || 'Untitled Movie',
    originalTitle: m.original_title || '',
    synopsis: m.overview || '',
    poster: m.poster_path ? `${TMDB_IMAGE_BASE}/w500${m.poster_path}` : '',
    banner: m.backdrop_path ? `${TMDB_IMAGE_BASE}/w1280${m.backdrop_path}` : '',
    releaseDate: m.release_date || '',
    year,
    runtime: m.runtime || null,
    language: m.original_language || '',
    externalScore: m.vote_average ? Number(m.vote_average.toFixed(1)) : null,
    externalScoreCount: m.vote_count || 0,
    popularity: m.popularity || 0,
    genres: (m.genres || []).map((g) => ({ id: g.id, name: g.name })),
    genreIds: m.genre_ids || [],
    tagline: m.tagline || '',
    status: m.status || '',
  };
};

const getTrendingMovies = async ({ page = 1 } = {}) => {
  const data = await tmdbRequest('/trending/movie/week', { page });
  return {
    configured: true,
    results: (data.results || []).map(normalizeTmdbMovie).filter(Boolean),
    pagination: {
      current_page: data.page || 1,
      total_pages: data.total_pages || 1,
      has_next_page: (data.page || 1) < (data.total_pages || 1),
    },
  };
};

const getPopularMovies = async ({ page = 1 } = {}) => {
  const data = await tmdbRequest('/movie/popular', { page });
  return {
    configured: true,
    results: (data.results || []).map(normalizeTmdbMovie).filter(Boolean),
    pagination: {
      current_page: data.page || 1,
      total_pages: data.total_pages || 1,
      has_next_page: (data.page || 1) < (data.total_pages || 1),
    },
  };
};

const getUpcomingMovies = async ({ page = 1 } = {}) => {
  const data = await tmdbRequest('/movie/upcoming', { page });
  return {
    configured: true,
    results: (data.results || []).map(normalizeTmdbMovie).filter(Boolean),
    pagination: {
      current_page: data.page || 1,
      total_pages: data.total_pages || 1,
      has_next_page: (data.page || 1) < (data.total_pages || 1),
    },
  };
};

const searchMovies = async ({ q, year, page = 1 } = {}) => {
  const data = await tmdbRequest('/search/movie', {
    query: q,
    primary_release_year: year || undefined,
    include_adult: false,
    page,
  });
  return {
    configured: true,
    results: (data.results || []).map(normalizeTmdbMovie).filter(Boolean),
    pagination: {
      current_page: data.page || 1,
      total_pages: data.total_pages || 1,
      has_next_page: (data.page || 1) < (data.total_pages || 1),
    },
  };
};

const discoverMovies = async ({
  q,
  genre,
  year,
  language,
  min_rating,
  min_runtime,
  max_runtime,
  sort_by = 'popularity.desc',
  page = 1,
} = {}) => {
  if (q && q.trim()) {
    return searchMovies({ q: q.trim(), year, page });
  }
  const data = await tmdbRequest('/discover/movie', {
    with_genres: genre || undefined,
    primary_release_year: year || undefined,
    with_original_language: language || undefined,
    'vote_average.gte': min_rating || undefined,
    'with_runtime.gte': min_runtime || undefined,
    'with_runtime.lte': max_runtime || undefined,
    sort_by,
    include_adult: false,
    page,
  });
  return {
    configured: true,
    results: (data.results || []).map(normalizeTmdbMovie).filter(Boolean),
    pagination: {
      current_page: data.page || 1,
      total_pages: data.total_pages || 1,
      has_next_page: (data.page || 1) < (data.total_pages || 1),
    },
  };
};

const getMovieDetails = async (id) => {
  const data = await tmdbRequest(`/movie/${id}`, {
    append_to_response: 'credits,videos,similar,recommendations',
  });
  const base = normalizeTmdbMovie(data);
  if (!base) return null;

  const trailer =
    (data.videos?.results || []).find((v) => v.type === 'Trailer' && v.site === 'YouTube') ||
    (data.videos?.results || []).find((v) => v.site === 'YouTube') ||
    null;

  return {
    ...base,
    cast: (data.credits?.cast || []).slice(0, 12).map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      avatar: c.profile_path ? `${TMDB_IMAGE_BASE}/w185${c.profile_path}` : '',
    })),
    crew: (data.credits?.crew || [])
      .filter((c) => ['Director', 'Writer', 'Screenplay', 'Producer'].includes(c.job))
      .slice(0, 6)
      .map((c) => ({
        id: c.id,
        name: c.name,
        job: c.job,
      })),
    trailerUrl: trailer ? `https://www.youtube.com/embed/${trailer.key}` : null,
    similar: (data.similar?.results || []).slice(0, 8).map(normalizeTmdbMovie).filter(Boolean),
  };
};

const getMovieGenres = async () => {
  const data = await tmdbRequest('/genre/movie/list');
  return data.genres || [];
};

module.exports = {
  isTmdbConfigured,
  getTrendingMovies,
  getPopularMovies,
  getUpcomingMovies,
  searchMovies,
  discoverMovies,
  getMovieDetails,
  getMovieGenres,
  normalizeTmdbMovie,
  TMDB_IMAGE_BASE,
};

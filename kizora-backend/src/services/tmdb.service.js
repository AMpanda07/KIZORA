const axios = require('axios');

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const ITUNES_TOP_MOVIES_URL = 'https://itunes.apple.com/us/rss/topmovies/limit=50/json';
const ITUNES_LOOKUP_URL = 'https://itunes.apple.com/lookup';
const ANILIST_URL = 'https://graphql.anilist.co';
const TMDB_CACHE_TTL = 5 * 60 * 1000;
const tmdbCache = new Map();

const FALLBACK_MOVIE_GENRES = [
  { id: 'Action', name: 'Action' },
  { id: 'Adventure', name: 'Adventure' },
  { id: 'Animation', name: 'Animation' },
  { id: 'Comedy', name: 'Comedy' },
  { id: 'Crime', name: 'Crime' },
  { id: 'Drama', name: 'Drama' },
  { id: 'Fantasy', name: 'Fantasy' },
  { id: 'Horror', name: 'Horror' },
  { id: 'Mystery', name: 'Mystery' },
  { id: 'Romance', name: 'Romance' },
  { id: 'Sci-Fi', name: 'Sci-Fi' },
  { id: 'Thriller', name: 'Thriller' },
];

const getTmdbApiKey = () => {
  const key = process.env.TMDB_API_KEY || process.env.TMDB_API || '';
  const trimmed = key.trim();
  return trimmed && trimmed !== 'your-tmdb-api-key' && trimmed.length > 5 ? trimmed : '';
};

const getTmdbReadToken = () => {
  const token = process.env.TMDB_READ_ACCESS_TOKEN || process.env.API_read_access_token || '';
  return token.trim();
};

const isTmdbConfigured = () => Boolean(getTmdbApiKey() || getTmdbReadToken());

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

  const apiKey = getTmdbApiKey();
  const readToken = getTmdbReadToken();

  const response = await axios.get(`${TMDB_BASE_URL}${endpoint}`, {
    params: {
      ...(apiKey ? { api_key: apiKey } : {}),
      language: 'en-US',
      ...cleanParams,
    },
    headers: readToken && !apiKey ? { Authorization: `Bearer ${readToken}` } : undefined,
    timeout: 5000,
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

const upgradeItunesPoster = (url = '') =>
  url ? url.replace(/\/\d+x\d+bb\.(png|jpg)$/i, '/600x600bb.jpg') : '';

const normalizeItunesRssEntry = (entry, idx = 0) => {
  const rawId = entry?.id?.attributes?.['im:id'] || String(idx + 1);
  const images = entry?.['im:image'] || [];
  const largest = images[images.length - 1]?.label || '';
  const poster = upgradeItunesPoster(largest);
  const releaseDate = entry?.['im:releaseDate']?.label?.slice(0, 10) || '';
  const year = releaseDate ? Number(releaseDate.slice(0, 4)) : null;
  const genreName = entry?.category?.attributes?.label || 'Movie';
  const rawTitle = entry?.['im:name']?.label || 'Untitled Movie';
  return {
    id: `itunes-${rawId}`,
    mediaType: 'movie',
    title: rawTitle,
    originalTitle: rawTitle,
    synopsis: entry?.summary?.label || '',
    poster,
    banner: poster,
    releaseDate,
    year,
    runtime: null,
    language: 'en',
    externalScore: null,
    externalScoreCount: 0,
    popularity: Math.max(1, 100 - idx),
    genres: [{ id: genreName, name: genreName }],
    genreIds: [genreName],
    tagline: entry?.['im:artist']?.label ? `Directed by ${entry['im:artist'].label}` : '',
    status: 'Released',
  };
};

const normalizeAniListMovie = (m) => {
  if (!m) return null;
  const title = m.title?.english || m.title?.romaji || m.title?.native || 'Untitled Movie';
  const year = m.seasonYear || m.startDate?.year || null;
  const month = m.startDate?.month ? String(m.startDate.month).padStart(2, '0') : '01';
  const day = m.startDate?.day ? String(m.startDate.day).padStart(2, '0') : '01';
  return {
    id: `almovie-${m.id}`,
    anilistId: m.id,
    mediaType: 'movie',
    title,
    originalTitle: m.title?.native || m.title?.romaji || '',
    synopsis: (m.description || '').replace(/<[^>]*>/g, '').trim(),
    poster: m.coverImage?.extraLarge || m.coverImage?.large || '',
    banner: m.bannerImage || m.coverImage?.extraLarge || '',
    releaseDate: year ? `${year}-${month}-${day}` : '',
    year,
    runtime: m.duration || null,
    language: 'ja',
    externalScore: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : null,
    externalScoreCount: m.popularity || 0,
    popularity: m.popularity || 0,
    genres: (m.genres || []).map((g) => ({ id: g, name: g })),
    genreIds: m.genres || [],
    tagline: '',
    status: m.status === 'NOT_YET_RELEASED' ? 'Upcoming' : 'Released',
  };
};

const fetchItunesTopMovies = async () => {
  const cacheKey = 'fallback:itunes:topmovies';
  const cached = getCached(cacheKey);
  if (cached) return cached;
  try {
    const res = await axios.get(ITUNES_TOP_MOVIES_URL, { timeout: 8000 });
    const entries = res.data?.feed?.entry || [];
    const normalized = entries.map((e, i) => normalizeItunesRssEntry(e, i)).filter(Boolean);
    setCached(cacheKey, normalized);
    return normalized;
  } catch {
    return [];
  }
};

const fetchAniListMovies = async ({ sort = ['TRENDING_DESC'], status, search, genre, year, page = 1, perPage = 20 } = {}) => {
  const cacheKey = `fallback:almovies:${JSON.stringify({ sort, status, search, genre, year, page, perPage })}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const query = `
    query ($page: Int, $perPage: Int, $sort: [MediaSort], $status: MediaStatus, $search: String, $genre: String, $seasonYear: Int) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { currentPage lastPage hasNextPage }
        media(type: ANIME, format: MOVIE, sort: $sort, status: $status, search: $search, genre: $genre, seasonYear: $seasonYear, isAdult: false) {
          id
          title { romaji english native }
          description(asHtml: false)
          coverImage { extraLarge large }
          bannerImage
          duration
          averageScore
          popularity
          seasonYear
          startDate { year month day }
          genres
          status
        }
      }
    }
  `;

  try {
    const res = await axios.post(
      ANILIST_URL,
      {
        query,
        variables: {
          page: Number(page) || 1,
          perPage: Number(perPage) || 20,
          sort,
          status: status || undefined,
          search: search || undefined,
          genre: genre || undefined,
          seasonYear: year ? Number(year) : undefined,
        },
      },
      { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: 8000 }
    );
    const pageData = res.data?.data?.Page;
    const result = {
      results: (pageData?.media || []).map(normalizeAniListMovie).filter(Boolean),
      pagination: {
        current_page: pageData?.pageInfo?.currentPage || 1,
        total_pages: pageData?.pageInfo?.lastPage || 1,
        has_next_page: Boolean(pageData?.pageInfo?.hasNextPage),
      },
    };
    setCached(cacheKey, result);
    return result;
  } catch {
    return { results: [], pagination: { current_page: 1, total_pages: 1, has_next_page: false } };
  }
};

const getTrendingMoviesFallback = async ({ page = 1 } = {}) => {
  const [itunes, al] = await Promise.all([
    Number(page) === 1 ? fetchItunesTopMovies() : Promise.resolve([]),
    fetchAniListMovies({ sort: ['TRENDING_DESC'], page, perPage: 12 }),
  ]);
  return {
    configured: true,
    source: 'fallback',
    results: [...itunes.slice(0, 14), ...al.results],
    pagination: al.pagination,
  };
};

const getTrendingMovies = async ({ page = 1 } = {}) => {
  if (!isTmdbConfigured()) {
    return getTrendingMoviesFallback({ page });
  }
  try {
    const data = await tmdbRequest('/trending/movie/day', { page });
    return {
      configured: true,
      results: (data.results || []).map(normalizeTmdbMovie).filter(Boolean),
      pagination: {
        current_page: data.page || 1,
        total_pages: data.total_pages || 1,
        has_next_page: (data.page || 1) < (data.total_pages || 1),
      },
    };
  } catch {
    return getTrendingMoviesFallback({ page });
  }
};

const getPopularMoviesFallback = async ({ page = 1 } = {}) => {
  const [itunes, al] = await Promise.all([
    Number(page) === 1 ? fetchItunesTopMovies() : Promise.resolve([]),
    fetchAniListMovies({ sort: ['POPULARITY_DESC'], page, perPage: 12 }),
  ]);
  return {
    configured: true,
    source: 'fallback',
    results: [...itunes, ...al.results],
    pagination: al.pagination,
  };
};

const getPopularMovies = async ({ page = 1 } = {}) => {
  if (!isTmdbConfigured()) {
    return getPopularMoviesFallback({ page });
  }
  try {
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
  } catch {
    return getPopularMoviesFallback({ page });
  }
};

const getUpcomingMoviesFallback = async ({ page = 1 } = {}) => {
  const al = await fetchAniListMovies({ sort: ['POPULARITY_DESC'], status: 'NOT_YET_RELEASED', page, perPage: 12 });
  return {
    configured: true,
    source: 'fallback',
    results: al.results,
    pagination: al.pagination,
  };
};

const getUpcomingMovies = async ({ page = 1 } = {}) => {
  if (!isTmdbConfigured()) {
    return getUpcomingMoviesFallback({ page });
  }
  try {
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
  } catch {
    return getUpcomingMoviesFallback({ page });
  }
};

const searchMoviesFallback = async ({ q, year, page = 1 } = {}) => {
  const term = String(q || '').trim().toLowerCase();
  const [itunes, al] = await Promise.all([
    fetchItunesTopMovies(),
    fetchAniListMovies({ search: q, year, page, perPage: 15 }),
  ]);
  const matchedItunes = itunes.filter((m) => {
    if (term && !m.title.toLowerCase().includes(term)) return false;
    if (year && m.year && Number(m.year) !== Number(year)) return false;
    return true;
  });
  return {
    configured: true,
    source: 'fallback',
    results: [...matchedItunes, ...al.results],
    pagination: al.pagination,
  };
};

const searchMovies = async ({ q, year, page = 1 } = {}) => {
  if (!isTmdbConfigured()) {
    return searchMoviesFallback({ q, year, page });
  }
  try {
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
  } catch {
    return searchMoviesFallback({ q, year, page });
  }
};

const discoverMoviesFallback = async ({ genre, year, language, min_rating, sort_by = 'popularity.desc', page = 1 } = {}) => {
  const sortMap = {
    'popularity.desc': ['POPULARITY_DESC'],
    'vote_average.desc': ['SCORE_DESC'],
    'primary_release_date.desc': ['START_DATE_DESC'],
  };
  const [itunes, al] = await Promise.all([
    Number(page) === 1 && !genre && !year && !language && !min_rating ? fetchItunesTopMovies() : Promise.resolve([]),
    fetchAniListMovies({
      sort: sortMap[sort_by] || ['POPULARITY_DESC'],
      genre: genre || undefined,
      year: year || undefined,
      page,
      perPage: 18,
    }),
  ]);
  let results = [...itunes.slice(0, 12), ...al.results];
  if (min_rating) {
    results = results.filter((m) => !m.externalScore || m.externalScore >= Number(min_rating));
  }
  return {
    configured: true,
    source: 'fallback',
    results,
    pagination: al.pagination,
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
  if (!isTmdbConfigured()) {
    return discoverMoviesFallback({ genre, year, language, min_rating, sort_by, page });
  }

  try {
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
  } catch {
    return discoverMoviesFallback({ genre, year, language, min_rating, sort_by, page });
  }
};

const getMovieDetails = async (id) => {
  const strId = String(id || '');
  if (!isTmdbConfigured() || strId.startsWith('itunes-') || strId.startsWith('almovie-')) {
    if (strId.startsWith('itunes-')) {
      const rawId = strId.replace(/^itunes-/, '');
      const rssList = await fetchItunesTopMovies();
      const fromRss = rssList.find((m) => m.id === strId);
      try {
        const res = await axios.get(ITUNES_LOOKUP_URL, { params: { id: rawId }, timeout: 8000 });
        const item = (res.data?.results || [])[0];
        if (item) {
          const poster = upgradeItunesPoster(item.artworkUrl100 || '') || fromRss?.poster || '';
          return {
            id: strId,
            mediaType: 'movie',
            title: item.trackName || fromRss?.title || 'Untitled Movie',
            originalTitle: item.trackName || '',
            synopsis: item.longDescription || item.shortDescription || fromRss?.synopsis || '',
            poster,
            banner: poster,
            releaseDate: (item.releaseDate || '').slice(0, 10),
            year: item.releaseDate ? Number(item.releaseDate.slice(0, 4)) : fromRss?.year || null,
            runtime: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 60000) : null,
            language: 'en',
            externalScore: null,
            externalScoreCount: 0,
            genres: item.primaryGenreName ? [{ id: item.primaryGenreName, name: item.primaryGenreName }] : fromRss?.genres || [],
            tagline: item.artistName ? `Directed by ${item.artistName}` : '',
            status: 'Released',
            cast: [],
            crew: item.artistName ? [{ id: 1, name: item.artistName, job: 'Director' }] : [],
            trailerUrl: null,
            similar: rssList.filter((m) => m.id !== strId).slice(0, 8),
          };
        }
      } catch {
        /* fallback to RSS entry */
      }
      if (fromRss) {
        return {
          ...fromRss,
          cast: [],
          crew: [],
          trailerUrl: null,
          similar: rssList.filter((m) => m.id !== strId).slice(0, 8),
        };
      }
      return null;
    }

    const numericId = Number(strId.replace(/^almovie-/, ''));
    if (Number.isFinite(numericId) && numericId > 0) {
      const query = `
        query ($id: Int) {
          Media(id: $id, type: ANIME) {
            id
            title { romaji english native }
            description(asHtml: false)
            coverImage { extraLarge large }
            bannerImage
            duration
            averageScore
            popularity
            seasonYear
            startDate { year month day }
            genres
            status
            trailer { id site }
            characters(perPage: 10, sort: [ROLE, RELEVANCE]) {
              edges { role node { id name { full } image { large } } }
            }
            staff(perPage: 6, sort: [RELEVANCE]) {
              edges { role node { id name { full } } }
            }
            recommendations(perPage: 8, sort: [RATING_DESC]) {
              nodes { mediaRecommendation { id title { romaji english native } coverImage { extraLarge large } seasonYear averageScore genres } }
            }
          }
        }
      `;
      try {
        const res = await axios.post(ANILIST_URL, { query, variables: { id: numericId } }, { timeout: 8000 });
        const m = res.data?.data?.Media;
        if (!m) return null;
        const base = normalizeAniListMovie(m);
        return {
          ...base,
          cast: (m.characters?.edges || []).map((e) => ({
            id: e.node?.id,
            name: e.node?.name?.full,
            character: e.role,
            avatar: e.node?.image?.large || '',
          })),
          crew: (m.staff?.edges || []).map((e) => ({
            id: e.node?.id,
            name: e.node?.name?.full,
            job: e.role,
          })),
          trailerUrl: m.trailer?.site === 'youtube' ? `https://www.youtube.com/embed/${m.trailer.id}` : null,
          similar: (m.recommendations?.nodes || []).map((n) => normalizeAniListMovie(n.mediaRecommendation)).filter(Boolean),
        };
      } catch {
        return null;
      }
    }
    return null;
  }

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
  if (!isTmdbConfigured()) {
    return FALLBACK_MOVIE_GENRES;
  }
  try {
    const data = await tmdbRequest('/genre/movie/list');
    return data.genres || FALLBACK_MOVIE_GENRES;
  } catch {
    return FALLBACK_MOVIE_GENRES;
  }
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

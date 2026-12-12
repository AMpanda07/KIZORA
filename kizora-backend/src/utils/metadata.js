const axios = require('axios');
const { anilistPost, USER_AGENT } = require('./anilistClient');

// ─── Constants ───────────────────────────────────────────────────────────────
const TIMEOUT = 6000;
const JIKAN_TIMEOUT = 12000; // Jikan can be slower, give it more time
const METADATA_CACHE_TTL = 60 * 60 * 1000; // 1 hour
const metadataCache = new Map(); // key -> { data, expires }

// ─── Cache Helpers ───────────────────────────────────────────────────────────
const getCachedMetadata = (key) => {
  const entry = metadataCache.get(key);
  if (entry && Date.now() < entry.expires) return entry.data;
  if (entry) metadataCache.delete(key);
  return null;
};

const setCachedMetadata = (key, data) => {
  metadataCache.set(key, { data, expires: Date.now() + METADATA_CACHE_TTL });
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Try AniList GraphQL
const fetchAniListInfo = async (anilistId) => {
  const query = `
    query ($id: Int) {
      Media (id: $id, type: ANIME) {
        id
        idMal
        title {
          romaji
          english
          native
        }
        description
        coverImage {
          extraLarge
          large
        }
        bannerImage
        genres
        episodes
        status
        seasonYear
        averageScore
        relations {
          edges {
            relationType(version: 2)
            node {
              id
              idMal
              title {
                romaji
                english
                native
              }
              type
              format
              status
              coverImage {
                large
              }
            }
          }
        }
      }
    }
  `;
  const response = await anilistPost(query, { id: parseInt(anilistId) }, { timeout: TIMEOUT });
  
  const media = response.data?.data?.Media;
  if (!media) throw new Error('AniList returned no data for ID: ' + anilistId);
  return media;
};

// Normalize AniList data into KIZORA schema
// Hardcoded episode counts for popular long-running anime (AniList returns null for ongoing)
// These are kept as instant fallbacks; for any other ongoing anime we try Jikan
const FALLBACK_EPISODES = {
  21: 1122,       // One Piece
  20: 220,        // Naruto
  11061: 148,     // Hunter x Hunter (2011)
  5114: 64,       // Fullmetal Alchemist: Brotherhood
  16498: 87,      // Attack on Titan
  1535: 37,       // Death Note
  38000: 44,      // Demon Slayer (including movies/specials)
  30276: 24,      // One Punch Man
  140960: 37,     // Spy x Family
  41467: 110,     // Jujutsu Kaisen
  52991: 167,     // Boruto
  28977: 88,      // Gintama
  28883: 366,     // Bleach
  1649: 131,      // Fairy Tail
  22199: 50,      // Assassination Classroom
  23273: 74,      // My Hero Academia
  32281: 25,      // Haikyuu!!
  8687: 1700,     // Doraemon (2005) - ongoing, ~1700+ episodes
  235: 1100,      // Detective Conan - ongoing, ~1100+ episodes
};

/**
 * Try to resolve episode count from Jikan (MAL) when AniList returns null
 * Only called for ongoing anime not in FALLBACK_EPISODES
 */
const resolveEpisodesFromJikan = async (malId) => {
  if (!malId) return null;
  try {
    const data = await fetchJikanWithRetry(malId);
    return data?.episodes || null;
  } catch (err) {
    console.warn(`[METADATA] Jikan episode lookup failed for MAL ${malId}: ${err.message}`);
    return null;
  }
};

const normalizeAniListAnime = async (media) => {
  const seasons = [];

  // Add self
  seasons.push({
    _id: media.id.toString(),
    title: media.title.english || media.title.romaji || 'Untitled Anime',
    isCurrent: true
  });

  if (media.relations && media.relations.edges) {
    const validRelations = ['PREQUEL', 'SEQUEL', 'PARENT', 'SIDE_STORY'];
    media.relations.edges.forEach(edge => {
      if (validRelations.includes(edge.relationType) && edge.node.type === 'ANIME') {
        seasons.push({
          _id: edge.node.id.toString(),
          title: edge.node.title.english || edge.node.title.romaji || 'Untitled Anime',
          isCurrent: false,
          relation: edge.relationType,
          status: edge.node.status,
          format: edge.node.format,
          coverImage: edge.node.coverImage?.large || null
        });
      }
    });
  }

  // Resolve totalEpisodes: AniList value -> hardcoded fallbacks -> Jikan (MAL) for ongoing -> default 24
  let totalEpisodes = media.episodes;
  if (!totalEpisodes || totalEpisodes === 0) {
    totalEpisodes = FALLBACK_EPISODES[media.id];
    if (!totalEpisodes && media.status === 'RELEASING' && media.idMal) {
      // Universal fallback: query Jikan for real episode count of ANY ongoing anime
      totalEpisodes = await resolveEpisodesFromJikan(media.idMal);
    }
    if (!totalEpisodes) {
      totalEpisodes = media.status === 'RELEASING' ? null : 24;
    }
  }

  return {
    _id: media.id.toString(), // anilistId is the primary ID
    anilistId: media.id,
    malId: media.idMal,
    title: media.title.english || media.title.romaji || 'Untitled Anime',
    japaneseTitle: media.title.native || media.title.romaji,
    slug: (media.title.english || media.title.romaji || 'anime').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
    synopsis: media.description || 'No synopsis available.',
    coverImage: media.coverImage?.extraLarge || media.coverImage?.large,
    bannerImage: media.bannerImage || media.coverImage?.extraLarge,
    genres: media.genres || ['Anime'],
    totalEpisodes,
    status: media.status === 'RELEASING' ? 'Ongoing' : (media.status === 'FINISHED' ? 'Completed' : 'Upcoming'),
    releaseYear: media.seasonYear || new Date().getFullYear(),
    score: (media.averageScore / 10) || null,
    type: 'TV',
    source: 'AniList',
    seasons: seasons
  };
};

const fetchJikanWithRetry = async (malId, attempt = 1) => {
  const MAX_RETRIES = 2;
  try {
    console.log(`[JIKAN] Attempt ${attempt}/${MAX_RETRIES}: ${malId}`);
    const response = await axios.get(`https://api.jikan.moe/v4/anime/${malId}/full`, {
      timeout: JIKAN_TIMEOUT,
      headers: {
        'User-Agent': 'curl/8.4.0',
        'Accept': '*/*'
      }
    });
    console.log(`[JIKAN] Success: ${malId}`);
    return response.data?.data;
  } catch (err) {
    const status = err.response?.status;
    const isTransient = !status || status === 429 || status === 502 || status === 503 || status === 504;

    if (isTransient && attempt < MAX_RETRIES) {
      const waitTime = Math.pow(2, attempt) * 1000; // 2s, 4s
      console.log(`[JIKAN] Received ${status || 'timeout'}, retrying in ${waitTime/1000}s`);
      await new Promise(res => setTimeout(res, waitTime));
      return fetchJikanWithRetry(malId, attempt + 1);
    }

    console.warn(`[JIKAN] Failed after ${attempt} attempts: ${malId}`);
    throw err;
  }
};

// Normalize Jikan data into KIZORA schema
const normalizeJikanAnime = (item) => {
  if (!item) return null;
  
  // Extract Prequel/Sequel relations as seasons
  const seasons = [];
  
  // Add self
  seasons.push({
    _id: item.mal_id.toString(),
    title: item.title_english || item.title || 'Untitled Anime',
    isCurrent: true
  });
  
  if (item.relations) {
    const validRelations = ['Prequel', 'Sequel', 'Parent story', 'Side story'];
    item.relations.forEach(rel => {
      if (validRelations.includes(rel.relation)) {
        rel.entry.forEach(entry => {
          if (entry.type === 'anime') {
            seasons.push({
              _id: entry.mal_id.toString(),
              title: entry.name,
              isCurrent: false,
              relation: rel.relation
            });
          }
        });
      }
    });
  }

  return {
    _id: item.mal_id.toString(),
    anilistId: item.mal_id, // We fallback to treating MAL ID as AniList ID for the UI
    malId: item.mal_id,
    title: item.title_english || item.title || 'Untitled Anime',
    japaneseTitle: item.title_japanese || item.title,
    synonyms: item.title_synonyms || [],
    slug: (item.title_english || item.title || 'anime').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
    synopsis: item.synopsis || 'No synopsis available.',
    coverImage: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url,
    bannerImage: item.trailer?.images?.maximum_image_url || item.images?.jpg?.large_image_url,
    genres: item.genres ? item.genres.map(g => g.name) : ['Anime'],
    totalEpisodes: item.episodes || null,
    status: item.status === 'Currently Airing' ? 'Ongoing' : (item.status === 'Finished Airing' ? 'Completed' : 'Upcoming'),
    releaseYear: item.year || (item.aired?.from ? new Date(item.aired.from).getFullYear() : new Date().getFullYear()),
    score: item.score || null,
    type: item.type || 'TV',
    source: 'Jikan (Fallback)',
    seasons: seasons
  };
};

// ─── Exports ─────────────────────────────────────────────────────────────────

const getTitleWithFallback = async (animeId) => {
  try {
    const anilistMedia = await fetchAniListInfo(animeId);
    return anilistMedia.title.english || anilistMedia.title.romaji;
  } catch (err) {
    console.warn(`[WARNING] AniList metadata fetch failed for ID: ${animeId}. Error: ${err.message}`);
    if (err.response?.data) console.warn('[WARNING] AniList Response:', JSON.stringify(err.response.data));
    
    // Fallback to Jikan
    console.log(`[INFO] Falling back to Jikan for title resolution (using ID ${animeId} as MAL ID)`);
    const jikanData = await fetchJikanWithRetry(animeId);
    if (!jikanData) throw new Error('Jikan returned no data');
    return jikanData.title_english || jikanData.title;
  }
};

// Map to hold in-flight promises to prevent duplicate concurrent requests
const pendingRequests = new Map();

const STATIC_CATALOG = [
  { _id: '21', anilistId: 21, malId: 21, title: 'One Piece', japaneseTitle: 'ONE PIECE', synopsis: 'Monkey D. Luffy sets off on an adventure with his pirate crew to find the greatest treasure in the world.', coverImage: 'https://cdn.myanimelist.net/images/anime/6/73245l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/6/73245l.jpg', genres: ['Action', 'Adventure', 'Comedy'], totalEpisodes: 1122, status: 'Ongoing', releaseYear: 1999, score: 8.7 },
  { _id: '16498', anilistId: 16498, malId: 16498, title: 'Attack on Titan', japaneseTitle: 'Shingeki no Kyojin', synopsis: 'After his hometown is destroyed and his mother killed, young Eren vows to cleanse the earth of Titans.', coverImage: 'https://cdn.myanimelist.net/images/anime/10/47347l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/10/47347l.jpg', genres: ['Action', 'Drama', 'Fantasy'], totalEpisodes: 87, status: 'Completed', releaseYear: 2013, score: 9.0 },
  { _id: '5114', anilistId: 5114, malId: 5114, title: 'Fullmetal Alchemist: Brotherhood', japaneseTitle: 'Hagane no Renkinjutsushi', synopsis: 'Two brothers search for a Philosopher\'s Stone after a failed alchemy attempt.', coverImage: 'https://cdn.myanimelist.net/images/anime/1223/96541l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/1223/96541l.jpg', genres: ['Action', 'Adventure', 'Drama'], totalEpisodes: 64, status: 'Completed', releaseYear: 2009, score: 9.1 },
  { _id: '1535', anilistId: 1535, malId: 1535, title: 'Death Note', japaneseTitle: 'Death Note', synopsis: 'A student uses a supernatural notebook to rid the world of criminals.', coverImage: 'https://cdn.myanimelist.net/images/anime/9/9453l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/9/9453l.jpg', genres: ['Mystery', 'Supernatural', 'Thriller'], totalEpisodes: 37, status: 'Completed', releaseYear: 2006, score: 8.6 },
  { _id: '11061', anilistId: 11061, malId: 11061, title: 'Hunter x Hunter (2011)', japaneseTitle: 'HUNTER×HUNTER', synopsis: 'Gon aspires to become a Hunter and seeks out his missing father across dangerous lands.', coverImage: 'https://cdn.myanimelist.net/images/anime/11/33657l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/11/33657l.jpg', genres: ['Action', 'Adventure', 'Fantasy'], totalEpisodes: 148, status: 'Completed', releaseYear: 2011, score: 9.0 },
  { _id: '38000', anilistId: 38000, malId: 38000, title: 'Demon Slayer', japaneseTitle: 'Kimetsu no Yaiba', synopsis: 'A young boy becomes a demon slayer to cure his sister who was turned into a demon.', coverImage: 'https://cdn.myanimelist.net/images/anime/1286/99889l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/1286/99889l.jpg', genres: ['Action', 'Fantasy', 'Historical'], totalEpisodes: 26, status: 'Completed', releaseYear: 2019, score: 8.7 },
  { _id: '20', anilistId: 20, malId: 20, title: 'Naruto', japaneseTitle: 'NARUTO', synopsis: 'A young ninja seeks recognition from his peers and dreams of becoming the Hokage.', coverImage: 'https://cdn.myanimelist.net/images/anime/13/17405l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/13/17405l.jpg', genres: ['Action', 'Adventure', 'Martial Arts'], totalEpisodes: 220, status: 'Completed', releaseYear: 2002, score: 8.4 },
  { _id: '30276', anilistId: 30276, malId: 30276, title: 'One Punch Man', japaneseTitle: 'One Punch Man', synopsis: 'Saitama is a hero who defeats any opponent with a single punch.', coverImage: 'https://cdn.myanimelist.net/images/anime/12/76049l.jpg', bannerImage: 'https://cdn.myanimelist.net/images/anime/12/76049l.jpg', genres: ['Action', 'Comedy', 'Sci-Fi'], totalEpisodes: 12, status: 'Completed', releaseYear: 2015, score: 8.8 }
];

const fetchAniwixiInfo = async (animeId) => {
  const res = await axios.get(`https://aniwixi.xyz/wp-json/aniwixi/v1/anilist/${animeId}`, { timeout: 8000 });
  if (res.data && res.data.status === 'success' && res.data.data?.info) {
    const info = res.data.data.info;
    return {
      _id: `${animeId}`,
      anilistId: parseInt(info.anilist_id || animeId, 10),
      malId: parseInt(info.mal_id || animeId, 10),
      title: info.title?.english || info.title?.romaji || info.title?.native,
      japaneseTitle: info.title?.native || info.title?.romaji,
      synopsis: info.synopsis ? info.synopsis.replace(/<[^>]*>?/gm, '') : '',
      coverImage: info.poster,
      bannerImage: info.banner || info.poster,
      status: info.status === 'RELEASING' ? 'Ongoing' : 'Completed',
      genres: info.genres || ['Action'],
      totalEpisodes: res.data.data.episodes?.length || 24,
      releaseYear: parseInt(info.year, 10) || 2020,
      score: (parseFloat(info.score) / 10) || 8.0,
      type: 'TV',
      source: 'AniWixi'
    };
  }
  throw new Error('AniWixi info not available');
};

const _getAnimeInfoWithFallbackInternal = async (animeId) => {
  console.log(`[METADATA] request (animeId: ${animeId})`);
  
  // Step 1: AniList
  try {
    const anilistMedia = await fetchAniListInfo(animeId);
    return await normalizeAniListAnime(anilistMedia);
  } catch (err) {
    console.warn(`[METADATA] AniList failed: ${err.response?.status || err.message}`);
  }

  // Step 2: Jikan
  try {
    console.log(`[METADATA] Falling back to Jikan: ${animeId}`);
    const jikanData = await fetchJikanWithRetry(animeId);
    if (jikanData) return normalizeJikanAnime(jikanData);
  } catch (err) {
    console.warn(`[METADATA] Jikan failed: ${err.response?.status || err.message}`);
  }

  // Step 3: AniWixi Provider Info
  try {
    console.log(`[METADATA] Falling back to AniWixi: ${animeId}`);
    const aniwixiData = await fetchAniwixiInfo(animeId);
    if (aniwixiData) return aniwixiData;
  } catch (err) {
    console.warn(`[METADATA] AniWixi metadata failed: ${err.message}`);
  }

  throw new Error(`Could not resolve metadata for anime ID "${animeId}" across any metadata provider.`);
};

const getAnimeInfoWithFallback = async (animeId) => {
  const cacheKey = `anime:${animeId}`;

  // 1. Check cache first (fast path)
  const cached = getCachedMetadata(cacheKey);
  if (cached) {
    console.log(`[METADATA] Cache HIT: ${animeId}`);
    return cached;
  }

  // 2. Deduplication logic (in-flight)
  if (pendingRequests.has(animeId)) {
    console.log(`[METADATA] Request already in flight: ${animeId}`);
    return await pendingRequests.get(animeId);
  }

  const promise = _getAnimeInfoWithFallbackInternal(animeId).then(data => {
    setCachedMetadata(cacheKey, data);
    return data;
  });
  pendingRequests.set(animeId, promise);

  try {
    return await promise;
  } finally {
    pendingRequests.delete(animeId);
  }
};

module.exports = {
  getTitleWithFallback,
  getAnimeInfoWithFallback
};

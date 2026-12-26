const axios = require('axios');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const ANILIST_URL = 'https://graphql.anilist.co';
const MAX_RETRIES = 2;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * POST a GraphQL query to AniList with automatic retry on 429 rate limits.
 * Respects the Retry-After header when AniList provides one.
 */
const anilistPost = async (query, variables = {}, { timeout = 15000 } = {}) => {
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await axios.post(ANILIST_URL, { query, variables }, {
        timeout,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': USER_AGENT,
          'Origin': 'https://anilist.co',
          'Referer': 'https://anilist.co/'
        }
      });
      return response;
    } catch (error) {
      lastError = error;

      const isRateLimit = error.response?.status === 429;
      if (!isRateLimit || attempt === MAX_RETRIES) {
        throw error;
      }

      // Respect AniList's Retry-After header, clamp to a sane maximum
      const retryAfter = parseInt(error.response?.headers?.['retry-after'], 10);
      const waitMs = Number.isFinite(retryAfter)
        ? Math.min(retryAfter * 1000, 10000)
        : (attempt + 1) * 1500;

      console.warn(`[ANILIST] 429 rate limited (attempt ${attempt + 1}/${MAX_RETRIES + 1}), retrying in ${waitMs}ms`);
      await sleep(waitMs);
    }
  }

  throw lastError;
};

module.exports = { anilistPost, USER_AGENT };

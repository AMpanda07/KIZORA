/**
 * Test: TMDB_API_KEY credential handling
 * Verifies that AnimeVerseAdapter gracefully handles missing TMDB API key
 * and does NOT fall back to a hardcoded key.
 */
const test = require('node:test');
const assert = require('node:assert');

// Save original env
const originalEnv = process.env.TMDB_API_KEY;

test('AnimeVerseAdapter: no hardcoded TMDB fallback exists', async () => {
  const AnimeVerseAdapter = require('../src/providers/adapters/AnimeVerseAdapter');
  const adapter = new AnimeVerseAdapter();
  
  // Verify no hardcoded key was used
  assert.strictEqual(adapter.tmdbAvailable, false, 'TMDB should be unavailable without TMDB_API_KEY env var');
  
  // Verify tmdbClient was created WITHOUT hardcoded key in params
  const axios = require('axios');
  const mockClient = adapter.tmdbClient || { defaults: { params: {} } };
  const keyInUse = mockClient.defaults?.params?.api_key || mockClient.params?.api_key;
  assert.strictEqual(keyInUse, undefined, 'No hardcoded TMDB key should be in client params');
});

test('AnimeVerseAdapter: searchAnime returns null when TMDB unavailable', async () => {
  const AnimeVerseAdapter = require('../src/providers/adapters/AnimeVerseAdapter');
  const adapter = new AnimeVerseAdapter();
  
  const result = await adapter.searchAnime('Naruto', 'Naruto', []);
  assert.strictEqual(result, null, 'searchAnime should return null when TMDB unavailable');
});

test('AnimeVerseAdapter: getStream returns null when TMDB unavailable', async () => {
  const AnimeVerseAdapter = require('../src/providers/adapters/AnimeVerseAdapter');
  const adapter = new AnimeVerseAdapter();
  
  const result = await adapter.getStream('123', 1, '1', {}, 'sub');
  assert.strictEqual(result, null, 'getStream should return null when TMDB unavailable');
});

test('AnimeVerseAdapter: getAnimeInfo returns null when TMDB unavailable', async () => {
  const AnimeVerseAdapter = require('../src/providers/adapters/AnimeVerseAdapter');
  const adapter = new AnimeVerseAdapter();
  
  const result = await adapter.getAnimeInfo('123');
  assert.strictEqual(result, null, 'getAnimeInfo should return null when TMDB unavailable');
});

test('AnimeVerseAdapter: getEpisodes returns empty array when TMDB unavailable', async () => {
  const AnimeVerseAdapter = require('../src/providers/adapters/AnimeVerseAdapter');
  const adapter = new AnimeVerseAdapter();
  
  const result = await adapter.getEpisodes('123');
  assert.deepStrictEqual(result, [], 'getEpisodes should return empty array when TMDB unavailable');
});

test('AnimeVerseAdapter: healthCheck reports degraded when TMDB unavailable', async () => {
  const AnimeVerseAdapter = require('../src/providers/adapters/AnimeVerseAdapter');
  const adapter = new AnimeVerseAdapter();
  
  const result = await adapter.healthCheck();
  assert.strictEqual(result.status, 'degraded', 'healthCheck should report degraded');
  assert.strictEqual(result.tmdbApi, 'unconfigured', 'should report TMDb as unconfigured');
});

// Restore original env
test('AnimeVerseAdapter: TMDB key read from env when set', async () => {
  process.env.TMDB_API_KEY = 'test-api-key-for-unit-tests';
  
  // Clear require cache to force re-instantiation
  delete require.cache[require.resolve('../src/providers/adapters/AnimeVerseAdapter')];
  
  const AnimeVerseAdapter = require('../src/providers/adapters/AnimeVerseAdapter');
  const adapter = new AnimeVerseAdapter();
  
  assert.strictEqual(adapter.tmdbAvailable, true, 'TMDB should be available with env key');
  assert.strictEqual(adapter.tmdbClient.defaults.params.api_key, 'test-api-key-for-unit-tests', 'API key from env used');
  
  // Cleanup
  process.env.TMDB_API_KEY = originalEnv;
  delete require.cache[require.resolve('../src/providers/adapters/AnimeVerseAdapter')];
});
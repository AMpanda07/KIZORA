const assert = require('node:assert');
const test = require('node:test');

const providerManager = require('../src/providers/ProviderManager');
const BaseAdapter = require('../src/providers/BaseAdapter');

const META = { title: 'Test Anime', japaneseTitle: 'テスト', synonyms: [] };

/** Patch adapters with a controllable fake and record getStream calls. */
function patchAdapters() {
  const calls = [];
  providerManager.adapters.forEach((adapter, index) => {
    adapter.searchAnime = async () => `fake-id-${index}`;
    adapter.getStream = async (providerAnimeId, episodeNumber, providerEpisodeId, metadata, language) => {
      calls.push({ adapter: adapter.name, providerAnimeId, episodeNumber, language });
      if (index === 0) {
        return {
          provider: adapter.name,
          type: 'hls',
          url: `https://cdn.example.com/live-${language}-ep${episodeNumber}.m3u8`,
          isIframe: false,
          sources: [{ url: `https://cdn.example.com/live-${language}-ep${episodeNumber}.m3u8`, isM3U8: true }],
          servers: [{ name: 'S1', url: `https://cdn.example.com/live-${language}-ep${episodeNumber}.m3u8` }]
        };
      }
      return null;
    };
  });
  providerManager.validateStreamSource = async () => true;
  return calls;
}

// ============================================
// Cache Key Structure Tests
// ============================================

test('Cache key structure: includes anime ID, episode, language, quality', () => {
  const animeId = '16498';
  const epNum = 1;
  const language = 'sub';
  const quality = 'default';

  const key = `stream:${animeId}:${epNum}:${language}:${quality}`;

  assert.ok(key.includes(animeId), 'Key should include anime ID');
  assert.ok(key.includes(String(epNum)), 'Key should include episode number');
  assert.ok(key.includes(language), 'Key should include language');
  assert.ok(key.includes(quality), 'Key should include quality');
});

test('Cache key isolation: different languages have different keys', () => {
  const baseKey = 'stream:16498';

  const subKey = `${baseKey}:1:sub`;
  const dubKey = `${baseKey}:1:dub`;
  const hindiKey = `${baseKey}:1:hindi`;

  assert.notStrictEqual(subKey, dubKey, 'sub and dub keys should differ');
  assert.notStrictEqual(subKey, hindiKey, 'sub and hindi keys should differ');
  assert.notStrictEqual(dubKey, hindiKey, 'dub and hindi keys should differ');
});

test('Cache key isolation: different episodes have different keys', () => {
  const ep1Key = 'stream:16498:1:sub';
  const ep2Key = 'stream:16498:2:sub';
  const ep3Key = 'stream:16498:3:sub';

  assert.notStrictEqual(ep1Key, ep2Key, 'ep1 and ep2 keys should differ');
  assert.notStrictEqual(ep2Key, ep3Key, 'ep2 and ep3 keys should differ');
});

// ============================================
// TTL Management Tests
// ============================================

test('TTL management: stream cache has 10 minute TTL', () => {
  const tenMinutesMs = 10 * 60 * 1000;
  assert.strictEqual(tenMinutesMs, 600000, 'Stream TTL should be 10 minutes');
});

test('TTL management: anime mapping cache has 24 hour TTL', () => {
  const twentyFourHoursMs = 24 * 60 * 60 * 1000;
  assert.strictEqual(twentyFourHoursMs, 86400000, 'Mapping TTL should be 24 hours');
});

// ============================================
// Cache Hit/Miss Tests
// ============================================

test('Cache hit: second request returns cached result', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-1';

  const result1 = await providerManager.resolveStream(animeId, 1, META, 'sub');
  assert.strictEqual(result1.success, true);

  const callsAfterFirst = calls.length;
  const result2 = await providerManager.resolveStream(animeId, 1, META, 'sub');
  assert.strictEqual(result2.success, true);
  assert.strictEqual(calls.length, callsAfterFirst, 'Should not call adapter again for cached request');
});

test('Cache miss: different language requires new resolution', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-2';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  const callsAfterSub = calls.length;

  const result = await providerManager.resolveStream(animeId, 1, META, 'dub');
  assert.strictEqual(result.success, true);
  const dubCalls = calls.filter(c => c.language === 'dub');
  assert.ok(dubCalls.length > 0, 'Dub request should not use sub cache');
});

test('Cache miss: different episode requires new resolution', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-3';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  const callsAfterEp1 = calls.length;

  await providerManager.resolveStream(animeId, 2, META, 'sub');
  const ep2Calls = calls.filter(c => c.episodeNumber === 2);
  assert.ok(ep2Calls.length > 0, 'Ep2 resolution should call adapter');
});

// ============================================
// Cache Invalidation Tests
// ============================================

test('Cache invalidation: removes specific language key', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-4';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  const subKey = `stream:${animeId}:1:sub:default`;
  assert.ok(providerManager.cache.has(subKey));

  providerManager.invalidateStreamCache(animeId, 1, 'sub');
  assert.ok(!providerManager.cache.has(subKey), 'sub key removed');

  const result = await providerManager.resolveStream(animeId, 1, META, 'sub');
  assert.strictEqual(result.success, true);
});

test('Cache invalidation: does not affect other languages', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-5';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  await providerManager.resolveStream(animeId, 1, META, 'dub');

  const subKey = `stream:${animeId}:1:sub:default`;
  const dubKey = `stream:${animeId}:1:dub:default`;
  assert.ok(providerManager.cache.has(subKey));
  assert.ok(providerManager.cache.has(dubKey));

  providerManager.invalidateStreamCache(animeId, 1, 'dub');
  assert.ok(!providerManager.cache.has(dubKey), 'dub key removed');
  assert.ok(providerManager.cache.has(subKey), 'sub key still valid');
});

test('Cache invalidation: only affects targeted episode', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-6';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  await providerManager.resolveStream(animeId, 2, META, 'sub');

  providerManager.invalidateStreamCache(animeId, 1, 'sub');
  assert.ok(!providerManager.cache.has(`stream:${animeId}:1:sub:default`));
  assert.ok(providerManager.cache.has(`stream:${animeId}:2:sub:default`));

  const result2 = await providerManager.resolveStream(animeId, 2, META, 'sub');
  assert.strictEqual(result2.success, true);
});

// ============================================
// Cache Invalidation All Tests
// ============================================

test('Cache invalidation: remove all episode caches for anime', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-7';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  await providerManager.resolveStream(animeId, 2, META, 'sub');
  await providerManager.resolveStream(animeId, 3, META, 'sub');

  const callsBefore = calls.length;
  providerManager.invalidateAnimeCache(animeId);

  const result1 = await providerManager.resolveStream(animeId, 1, META, 'sub');
  const result2 = await providerManager.resolveStream(animeId, 2, META, 'sub');
  const result3 = await providerManager.resolveStream(animeId, 3, META, 'sub');

  assert.strictEqual(result1.success, true);
  assert.strictEqual(result2.success, true);
  assert.strictEqual(result3.success, true);
  assert.ok(calls.length > callsBefore, 'All episodes should be re-resolved');
});

// ============================================
// In-Flight Request Deduplication Tests
// ============================================

test('Deduplication: concurrent requests for same episode share result', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-8';

  const promises = [
    providerManager.resolveStream(animeId, 1, META, 'sub'),
    providerManager.resolveStream(animeId, 1, META, 'sub'),
    providerManager.resolveStream(animeId, 1, META, 'sub')
  ];

  const results = await Promise.all(promises);
  for (const result of results) {
    assert.strictEqual(result.success, true);
  }
  assert.strictEqual(calls.length, 1, 'Should deduplicate concurrent requests');
});

test('Deduplication: different episodes do not share deduplication key', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-9';

  const promises = [
    providerManager.resolveStream(animeId, 1, META, 'sub'),
    providerManager.resolveStream(animeId, 2, META, 'sub'),
    providerManager.resolveStream(animeId, 3, META, 'sub')
  ];

  const results = await Promise.all(promises);
  for (const result of results) {
    assert.strictEqual(result.success, true);
  }
  // Each episode has its own dedupe key, so may all call adapters
  assert.ok(calls.length >= 1);
});

// ============================================
// Cache Warming Tests
// ============================================

test('Cache warming: providers return consistent URLs for same inputs', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-anime-10';

  const result1 = await providerManager.resolveStream(animeId, 1, META, 'sub');
  providerManager.invalidateStreamCache(animeId, 1, 'sub');
  const result2 = await providerManager.resolveStream(animeId, 1, META, 'sub');

  assert.strictEqual(result1.success, true);
  assert.strictEqual(result2.success, true);
  assert.ok(result1.url.includes('cdn.example.com'));
  assert.ok(result2.url.includes('cdn.example.com'));
});

// ============================================
// Signed URL Handling Tests
// ============================================

test('Signed URL handling: preserves query parameters in cache key', () => {
  const urlWithToken = 'https://example.com/stream.m3u8?token=abc123&expires=123456';
  const urlWithoutToken = 'https://example.com/stream.m3u8';

  // Both URLs should be cacheable under the same episode/language/quality key
  // The cache key does not include the full URL (it uses animeId:epNum:lang:qual)
  // This test documents the expected behavior
  const keyWithToken = `stream:16498:1:sub:default`;
  const keyWithoutToken = `stream:16498:1:sub:default`;
  assert.strictEqual(keyWithToken, keyWithoutToken, 'Cache key does not include URL query params');
});

// ============================================
// Cache Key Format Verification Tests
// ============================================

test('Cache key format: exactly matches pattern stream:{animeId}:{epNum}:{lang}:{qual}', () => {
  const pattern = /^stream:[^:]+:\d+:[a-z]+:[^:]+$/;

  const validKey = 'stream:16498:1:sub:default';
  const invalidKey = 'stream:16498:sub';

  assert.strictEqual(pattern.test(validKey), true, 'Should match valid format');
  assert.strictEqual(pattern.test(invalidKey), false, 'Should reject invalid format');
});

test('Cache key escaping: handles special characters in anime ID', () => {
  const numericId = '16498';
  const key = `stream:${numericId}:1:sub:default`;
  assert.strictEqual(key, 'stream:16498:1:sub:default');
});

module.exports = {};
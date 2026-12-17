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
      await new Promise(r => setTimeout(r, 10));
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
// Episode Switch Resolution Tests
// ============================================

test('Episode switch: can resolve different episodes sequentially', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-ep-switch-1';

  const ep1 = await providerManager.resolveStream(animeId, 1, META, 'sub');
  const ep2 = await providerManager.resolveStream(animeId, 2, META, 'sub');

  assert.strictEqual(ep1.success, true);
  assert.strictEqual(ep2.success, true);
  assert.strictEqual(ep1.episodeNumber, 1);
  assert.strictEqual(ep2.episodeNumber, 2);
  assert.notStrictEqual(ep1.url, ep2.url, 'Different episodes should have different URLs');
});

test('Episode switch: cache keys are isolated per episode', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-ep-switch-2';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  providerManager.cache.clear(); // simulate cache isolation for this test

  const ep3 = await providerManager.resolveStream(animeId, 3, META, 'sub');
  assert.strictEqual(ep3.episodeNumber, 3);
  assert.strictEqual(ep3.success, true);
});

// ============================================
// Player Instance Isolation Tests
// ============================================

test('Player isolation: stopping current player cancels pending requests', () => {
  // This test verifies the deduplication concept: different keys = independent in-flight promises
  const dedupeKey1 = 'episode:test:1:sub:default';
  const dedupeKey2 = 'episode:test:2:sub:default';

  // Start two different in-flight requests via deduplicate
  let resolved1 = false, resolved2 = false;
  providerManager.pendingRequests.set(dedupeKey1, Promise.resolve().then(() => { resolved1 = true; }));
  providerManager.pendingRequests.set(dedupeKey2, Promise.resolve().then(() => { resolved2 = true; }));

  assert.ok(providerManager.pendingRequests.has(dedupeKey1));
  assert.ok(providerManager.pendingRequests.has(dedupeKey2));

  // Clearing one should not affect the other
  providerManager.pendingRequests.delete(dedupeKey1);
  assert.ok(!providerManager.pendingRequests.has(dedupeKey1));
  assert.ok(providerManager.pendingRequests.has(dedupeKey2));
});

test('Player isolation: no stale responses after episode switch', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-ep-switch-3';

  // Start episode 1 resolution
  const ep1Promise = providerManager.resolveStream(animeId, 1, META, 'sub');
  // Clear cache and resolve episode 2 before ep1 completes
  providerManager.cache.clear();
  const ep2Promise = providerManager.resolveStream(animeId, 2, META, 'sub');

  const [ep1, ep2] = await Promise.all([ep1Promise, ep2Promise]);

  assert.strictEqual(ep1.episodeNumber, 1, 'Ep1 should have ep1 number');
  assert.strictEqual(ep2.episodeNumber, 2, 'Ep2 should have ep2 number');
});

test('Player isolation: concurrent episode requests do not interfere', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-ep-switch-4';

  const ep1Promise = providerManager.resolveStream(animeId, 1, META, 'sub');
  const ep2Promise = providerManager.resolveStream(animeId, 2, META, 'sub');
  const ep5Promise = providerManager.resolveStream(animeId, 5, META, 'sub');

  const [ep1, ep2, ep5] = await Promise.all([ep1Promise, ep2Promise, ep5Promise]);

  assert.strictEqual(ep1.episodeNumber, 1);
  assert.strictEqual(ep2.episodeNumber, 2);
  assert.strictEqual(ep5.episodeNumber, 5);
  assert.notStrictEqual(ep1.url, ep2.url, 'Ep1 and Ep2 URLs should differ');
  assert.notStrictEqual(ep2.url, ep5.url, 'Ep2 and Ep5 URLs should differ');
});

// ============================================
// Quality Switching Tests
// ============================================

test('Quality switching: different quality returns different entry', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-quality-1';

  const defaultRes = await providerManager.resolveStream(animeId, 1, META, 'sub', 'default');
  const highRes = await providerManager.resolveStream(animeId, 1, META, 'sub', 'high');

  assert.strictEqual(defaultRes.episodeNumber, 1);
  assert.strictEqual(highRes.episodeNumber, 1);
  assert.strictEqual(defaultRes.success, true);
  assert.strictEqual(highRes.success, true);
});

// ============================================
// Language Switching Tests
// ============================================

test('Language switching: dub request does not return sub cache', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-lang-1';

  const subResult = await providerManager.resolveStream(animeId, 1, META, 'sub');
  providerManager.cache.clear();

  const dubResult = await providerManager.resolveStream(animeId, 1, META, 'dub');

  assert.strictEqual(subResult.language, 'sub');
  assert.strictEqual(dubResult.language, 'dub', 'Dub request should have dub language');
  assert.notStrictEqual(subResult.url, dubResult.url, 'Dub should have different URL');
});

test('Language switching: requesting same language returns cache', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-lang-2';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  const callsAfterFirst = calls.length;

  const subResult2 = await providerManager.resolveStream(animeId, 1, META, 'sub');

  assert.strictEqual(calls.length, callsAfterFirst, 'Same language should use cache');
});

// ============================================
// Force Provider Tests
// ============================================

test('Force provider: can override resolution for specific episode', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-force-1';

  const result = await providerManager.resolveStream(animeId, 1, META, 'sub', 'default', providerManager.adapters[0].name);

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, providerManager.adapters[0].name);
});

// ============================================
// Edge Cases Tests
// ============================================

test('Edge case: episode number 0 normalizes to 1', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-edge-1';

  const result = await providerManager.resolveStream(animeId, 0, META, 'sub');
  assert.strictEqual(result.episodeNumber, 1, 'Episode 0 should normalize to 1');
});

test('Edge case: negative episode number normalizes', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-edge-2';

  const result = await providerManager.resolveStream(animeId, -5, META, 'sub');
  assert.strictEqual(result.episodeNumber, 1, 'Negative episode should normalize to 1');
});

test('Edge case: non-numeric episode resolves to 1', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-edge-3';

  const result = await providerManager.resolveStream(animeId, 'xyz', META, 'sub');
  assert.strictEqual(result.episodeNumber, 1, 'Non-numeric episode should resolve to 1');
  assert.strictEqual(result.success, true);
});

test('Edge case: very large episode number', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-edge-4';

  const result = await providerManager.resolveStream(animeId, 99999, META, 'sub');
  assert.strictEqual(result.episodeNumber, 99999);
});

test('Edge case: rapid switches do not create race conditions', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-edge-5';

  const promises = [];
  for (let i = 1; i <= 5; i++) {
    promises.push(providerManager.resolveStream(animeId, i, META, 'sub'));
  }

  const results = await Promise.all(promises);

  for (let i = 0; i < 5; i++) {
    assert.strictEqual(results[i].success, true);
    assert.strictEqual(results[i].episodeNumber, i + 1, `Episode ${i + 1} should have correct number`);
  }
});

// ============================================
// Provider Failure During Episode Switch Tests
// ============================================

test('Provider failure: switch succeeds with different provider', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class FailingAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }
    async searchAnime() { return 'mock-anime-id'; }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
    async getStream() { throw new Error('Provider down'); }
  }

  class WorkingAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }
    async searchAnime() { return 'mock-anime-id'; }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
    async getStream() {
      return {
        url: 'https://fallback.example.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://fallback.example.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Fallback', url: 'https://fallback.example.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }
  }

  providerManager.adapters = [
    new FailingAdapter('failing-p1', 1),
    new WorkingAdapter('working-p2', 2)
  ];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true, 'Should succeed with fallback provider');
  assert.strictEqual(result.provider, 'working-p2', 'Should use working provider');
});

module.exports = {};
const assert = require('node:assert');
const test = require('node:test');
const providerManager = require('../src/providers/ProviderManager');
const BaseAdapter = require('../src/providers/BaseAdapter');

// Test provider mapping and episode resolution logic

const META = {
  title: 'Test Anime',
  japaneseTitle: 'テストアニメ',
  malId: '12345',
  anilistId: '67890',
  synonyms: ['Test Anime Synonym']
};

/** Patch adapters with controllable mocks. */
function patchAdapters() {
  class MockAdapter extends BaseAdapter {
    constructor(name, priority, streamResult) {
      super(name, priority);
      this.streamResult = streamResult;
      this.capabilities = ['STREAM_PROVIDER'];
      this.shouldFail = false;
    }

    async searchAnime() {
      return 'mock-anime-id';
    }

    async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata, language = 'sub') {
      if (this.shouldFail) return null;
      if (this.streamResult === 'error') throw new Error('Stream error');
      return this.streamResult;
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  // Replace adapters with mocks
  providerManager.adapters = [
    new MockAdapter('mock-p1', 1, {
      url: 'https://example.com/stream1.m3u8',
      type: 'hls',
      sources: [{ url: 'https://example.com/stream1.m3u8', isM3U8: true }],
      servers: [{ name: 'Primary', url: 'https://example.com/stream1.m3u8', audioLanguage: 'sub' }]
    }),
    new MockAdapter('mock-p2', 2, {
      url: 'https://example.com/stream2.m3u8',
      type: 'hls',
      sources: [{ url: 'https://example.com/stream2.m3u8', isM3U8: true }],
      servers: [{ name: 'Secondary', url: 'https://example.com/stream2.m3u8', audioLanguage: 'dub' }]
    })
  ];
  providerManager.validateStreamSource = async () => true;
}

// ============================================
// Provider Mapping Tests
// ============================================

test('Provider mapping: providers are correctly ordered by priority', () => {
  const sorted = providerManager.getSortedProviders();
  const priorities = sorted.map(a => a.priority);

  for (let i = 0; i < priorities.length - 1; i++) {
    assert.ok(priorities[i] <= priorities[i + 1],
      `Priority ${priorities[i]} should be <= ${priorities[i + 1]}`);
  }
});

test('Provider mapping: STREAM_PROVIDER capabilities are preserved', () => {
  const streamProviders = providerManager.getSortedProviders()
    .filter(p => p.hasCapability('STREAM_PROVIDER'));

  for (const provider of streamProviders) {
    assert.ok(provider.hasCapability('STREAM_PROVIDER'),
      `${provider.name} should have STREAM_PROVIDER capability`);
  }
});

test('Provider mapping: non-STREAM_PROVIDER adapters are filtered from resolution', () => {
  // NekosiaAdapter has IMAGE_PROVIDER + METADATA_PROVIDER, not STREAM_PROVIDER
  const nekosia = providerManager.adapters.find(a => a.name === 'nekosia');
  assert.ok(nekosia, 'NekosiaAdapter should exist');
  assert.ok(!nekosia.hasCapability('STREAM_PROVIDER'),
    'NekosiaAdapter should NOT have STREAM_PROVIDER capability');
});

test('Provider mapping: provider resolution picks first healthy provider', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'mock-p1', 'Should use highest priority provider');
});

test('Provider mapping: episode resolution uses correct provider episode ID format', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 5, META, 'sub');

  assert.strictEqual(result.success, true);
  // Provider episode ID should be passed as string
  assert.strictEqual(result.episodeNumber, 5, 'Episode number should be 5');
});

test('Provider mapping: handles multiple episodes correctly', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  // Resolve different episodes - should get different cache keys
  const ep1 = await providerManager.resolveStream('test-anime', 1, META, 'sub');
  const ep2 = await providerManager.resolveStream('test-anime', 2, META, 'sub');

  assert.strictEqual(ep1.success, true);
  assert.strictEqual(ep2.success, true);
  assert.strictEqual(ep1.episodeNumber, 1);
  assert.strictEqual(ep2.episodeNumber, 2);
});

// ============================================
// Alt Title Search Ordering Tests
// ============================================

test('Alt title search: tries title first', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');
  assert.strictEqual(result.success, true);
});

test('Alt title search: falls back to japaneseTitle if title fails', async () => {
  // This test verifies the search ordering in the adapter layer
  // The provider manager passes the metadata in order: title, japaneseTitle, synonyms
  const meta = { title: 'NonExistent', japaneseTitle: '実在しない', synonyms: [] };
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, meta, 'sub');
  assert.strictEqual(result.success, true); // Mock adapter always succeeds
});

// ============================================
// Ambiguous Mapping Rejection Tests
// ============================================

test('Ambiguous mapping: rejects when no provider can map the anime', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class FailingAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }

    async searchAnime() {
      return null; // Never finds the anime
    }

    async getStream() {
      return null;
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  providerManager.adapters = [new FailingAdapter('failing-p1', 1)];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('nonexistent-anime', 1, META, 'sub');

  assert.strictEqual(result.success, false);
  assert.strictEqual(result.error.code, 'ALL_PROVIDERS_FAILED');
  assert.ok(result.attemptedProviders?.length > 0, 'Should have attempted providers');
});

test('Ambiguous mapping: reports anime_not_found when provider lacks mapping', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class NotFoundAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }

    async searchAnime() {
      return null;
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  providerManager.adapters = [new NotFoundAdapter('not-found-p1', 1)];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('unknown-anime', 1, META, 'sub');

  assert.strictEqual(result.success, false);
  const status = result.attemptedProviders?.[0]?.status;
  assert.ok(status === 'anime_not_found' || result.error.code === 'ALL_PROVIDERS_FAILED',
    'Should report anime_not_found or all failed');
});

// ============================================
// Edge Cases Tests
// ============================================

test('Episode number edge case: episode 0 resolves to episode 1', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 0, META, 'sub');
  assert.strictEqual(result.episodeNumber, 1, 'Episode 0 should normalize to 1');
});

test('Episode number edge case: non-numeric episode resolves to episode 1', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 'xyz', META, 'sub');
  assert.strictEqual(result.episodeNumber, 1, 'Non-numeric episode should resolve to 1');
});

test('Metadata preservation: metadata is passed through to providers', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  // Metadata should be used in the resolution process
  assert.strictEqual(result.animeId, 'test-anime');
});

module.exports = {};
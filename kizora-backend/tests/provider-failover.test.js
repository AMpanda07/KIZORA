const assert = require('node:assert');
const test = require('node:test');
const providerManager = require('../src/providers/ProviderManager');
const BaseAdapter = require('../src/providers/BaseAdapter');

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
    constructor(name, priority, options = {}) {
      super(name, priority);
      this.options = options;
      this.capabilities = ['STREAM_PROVIDER'];
      this.callCount = 0;
    }

    async searchAnime() {
      return 'mock-anime-id';
    }

    async getStream(providerAnimeId, episodeNumber, providerEpisodeId, metadata, language = 'sub') {
      this.callCount++;
      if (this.options.fail) return null;
      if (this.options.throw) throw new Error('Stream error');

      return {
        url: `https://example.com/stream-${this.name}.m3u8`,
        type: 'hls',
        sources: [{ url: `https://example.com/stream-${this.name}.m3u8`, isM3U8: true }],
        servers: [{ name: `${this.name} Server`, url: `https://example.com/stream-${this.name}.m3u8`, audioLanguage: 'sub' }]
      };
    }

    async healthCheck() {
      return { name: this.name, status: this.options.healthy ? 'healthy' : 'degraded', priority: this.priority };
    }
  }

  providerManager.adapters = [
    new MockAdapter('failing-p1', 1, { fail: true }),       // Fails
    new MockAdapter('working-p2', 2, { healthy: true }),     // Works
    new MockAdapter('working-p3', 3, { healthy: true })    // Also works
  ];
  providerManager.validateStreamSource = async () => true;
}

function patchAllFailingAdapters() {
  class MockAdapter extends BaseAdapter {
    constructor(name, priority, options = {}) {
      super(name, priority);
      this.options = options;
      this.capabilities = ['STREAM_PROVIDER'];
    }

    async searchAnime() { return 'mock-anime-id'; }

    async getStream() { return null; }

    async healthCheck() { return { name: this.name, status: 'degraded', priority: this.priority }; }
  }

  providerManager.adapters = [
    new MockAdapter('fail-p1', 1, { fail: true }),
    new MockAdapter('fail-p2', 2, { fail: true }),
    new MockAdapter('fail-p3', 3, { fail: true })
  ];
  providerManager.validateStreamSource = async () => true;
}

// ============================================
// Failover Tests
// ============================================

test('Failover: automatically tries next provider on stream failure', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'working-p2');
});

test('Failover: records all failed providers in response', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.ok(result.attemptedProviders);
  const attemptedNames = result.attemptedProviders.map(a => a.provider);
  // Only failed attempts are recorded; successful provider is not in attemptedProviders
  assert.ok(attemptedNames.includes('failing-p1'));
  assert.ok(!attemptedNames.includes('working-p2'), 'Successful provider should not be in attemptedProviders');
  // Status should indicate the failure type - failing-p1 returns null so gets 'invalid_stream_returned'
  const failed = result.attemptedProviders.find(a => a.provider === 'failing-p1');
  assert.strictEqual(failed.status, 'invalid_stream_returned', 'Should record invalid_stream_returned for null stream');
});

test('Failover: succeeds using second provider when first fails', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 2, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'working-p2');
});

// ============================================
// All Providers Fail Tests
// ============================================

test('All providers fail: returns appropriate error', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAllFailingAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, false);
  assert.strictEqual(result.error.code, 'ALL_PROVIDERS_FAILED');
});

test('All providers fail: error includes anime ID and episode', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAllFailingAdapters();

  const result = await providerManager.resolveStream('anime-123', 5, META, 'sub');

  assert.strictEqual(result.success, false);
  assert.strictEqual(result.error.animeId, 'anime-123');
  assert.strictEqual(result.error.episode, 5);
});

// ============================================
// Error Handling Tests
// ============================================

test('Handling: provider throwing error is caught and logged', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class ThrowingAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }
    async searchAnime() { return 'mock-id'; }
    async getStream() { throw new Error('Network error'); }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
  }

  class WorkingAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }
    async searchAnime() { return 'mock-id'; }
    async getStream() {
      return {
        url: 'https://fallback.example.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://fallback.example.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Fallback', url: 'https://fallback.example.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
  }

  providerManager.adapters = [
    new ThrowingAdapter('throwing-p1', 1),
    new WorkingAdapter('working-p2', 2)
  ];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'working-p2');
});

test('Handling: transient retry on stream errors (max 1 retry)', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  let attemptCount = 0;

  class RetryingAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }
    async searchAnime() { return 'mock-id'; }
    async getStream() {
      attemptCount++;
      if (attemptCount === 1) {
        const err = new Error('Timeout');
        err.code = 'ETIMEDOUT';
        throw err;
      }
      return {
        url: 'https://example.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://example.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Server', url: 'https://example.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
  }

  providerManager.adapters = [new RetryingAdapter('retry-p1', 1)];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(attemptCount, 2, 'Should have retried once');
});

// ============================================
// Force Provider Tests
// ============================================

test('Force provider: restricts search to specified provider', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub', 'default', 'working-p3');

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'working-p3');
});

test('Force provider: fails when provider does not exist', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub', 'default', 'nonexistent');

  assert.strictEqual(result.success, false);
  assert.ok(result.error.message.includes('not found'));
});

test('Force provider: fails when specified provider is not stream-capable', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class MetadataOnlyAdapter extends BaseAdapter {
    constructor() { super('metadata-only', 1); this.capabilities = ['METADATA_PROVIDER']; }
    async searchAnime() { return 'mock-id'; }
    async healthCheck() { return { name: 'metadata-only', status: 'healthy', priority: 1 }; }
  }

  providerManager.adapters = [new MetadataOnlyAdapter()];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub', 'default', 'metadata-only');

  assert.strictEqual(result.success, false);
  assert.ok(result.error.message.includes('not stream-capable'));
});

// ============================================
// Error Normalization Tests
// ============================================

test('Error normalization: provides consistent error structure', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAllFailingAdapters();

  const result = await providerManager.resolveStream('anime-123', 5, META, 'sub');

  assert.strictEqual(result.success, false);
  assert.ok(result.error);
  assert.ok(result.error.code);
  assert.ok(result.error.message);
  assert.ok(result.error.animeId);
  assert.ok(result.error.episode);
  assert.ok(result.attemptedProviders);
});

test('Error normalization: handles network timeout errors', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class TimeoutAdapter extends BaseAdapter {
    constructor() { super('timeout-p', 1); this.capabilities = ['STREAM_PROVIDER']; }
    async searchAnime() { return 'mock-id'; }
    async getStream() {
      const err = new Error('Connection timeout');
      err.code = 'ETIMEDOUT';
      throw err;
    }
    async healthCheck() { return { name: 'timeout-p', status: 'healthy', priority: 1 }; }
  }

  providerManager.adapters = [new TimeoutAdapter()];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, false);
  assert.ok(result.error.code === 'ALL_PROVIDERS_FAILED' || result.error.message.includes('timeout'));
});

module.exports = {};
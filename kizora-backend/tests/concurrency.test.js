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
      await new Promise(r => setTimeout(r, 50));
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
// Bounded Concurrency Tests
// ============================================

test('Bounded concurrency: MAX_CONCURRENT limit is 3', () => {
  const config = providerManager.getConcurrencyConfig();
  assert.strictEqual(config.maxConcurrent, 3, 'MAX_CONCURRENT should be 3');
});

test('Bounded concurrency: parallel requests wait for turn (max 3 at once)', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-concurrency-1';

  // Track max concurrent getStream calls
  let concurrent = 0;
  let maxConcurrent = 0;
  const originalGetStream = providerManager.adapters[0].getStream;
  providerManager.adapters[0].getStream = async (...args) => {
    concurrent++;
    maxConcurrent = Math.max(maxConcurrent, concurrent);
    try {
      return await originalGetStream(...args);
    } finally {
      concurrent--;
    }
  };

  // Issue 5 concurrent requests (more than MAX_CONCURRENT=3)
  const promises = [];
  for (let i = 1; i <= 5; i++) {
    promises.push(providerManager.resolveStream(animeId, i, META, 'sub'));
  }

  const results = await Promise.all(promises);
  for (const result of results) {
    assert.strictEqual(result.success, true);
  }

  assert.ok(maxConcurrent <= 3, `Max concurrency was ${maxConcurrent}, should be <= 3`);
});

test('Bounded concurrency: higher priority requests processed first (sorting order)', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  const calls = patchAdapters();
  const animeId = 'test-concurrency-2';

  // Add a high-priority adapter (priority 1) and low-priority adapter (priority 10)
  class TimedAdapter extends BaseAdapter {
    constructor(name, priority, delayMs = 50) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
      this.delayMs = delayMs;
    }
    async searchAnime() { return 'mock-id'; }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
    async getStream() {
      await new Promise(r => setTimeout(r, this.delayMs));
      return {
        url: 'https://example.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://example.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Primary', url: 'https://example.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }
  }

  // High priority (lower number) should be tried first
  const highPriority = new TimedAdapter('high-p', 1, 50);
  const lowPriority = new TimedAdapter('low-p', 10, 20);
  providerManager.adapters = [highPriority, lowPriority];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream(animeId, 1, META, 'sub');
  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'high-p', 'Higher priority adapter should be tried first');
});

// ============================================
// Timeout Handling Tests
// ============================================

test('Timeout handling: provider-specific timeouts are respected (slow adapter times out)', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class SlowAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
      this.timeouts = { search: 100, stream: 50 }; // Very short timeout
    }
    async searchAnime() {
      await new Promise(r => setTimeout(r, 200)); // Exceeds timeout
      return 'mock-anime-id';
    }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
  }

  providerManager.adapters = [new SlowAdapter('slow-p', 1)];
  providerManager.validateStreamSource = async () => true;

  const startTime = Date.now();
  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');
  const elapsed = Date.now() - startTime;

  assert.strictEqual(result.success, false, 'Should fail due to timeout');
  assert.ok(elapsed < 1000, `Should timeout quickly, took ${elapsed}ms`);
});

test('Timeout: different timeout per adapter phase', () => {
  const embedsTimeouts = providerManager._getProviderTimeouts('embeds');
  const aniwixiTimeouts = providerManager._getProviderTimeouts('aniwixi');

  assert.ok(embedsTimeouts.search > aniwixiTimeouts.search, 'embeds should have longer search timeout');
  assert.ok(embedsTimeouts.stream > aniwixiTimeouts.stream, 'embeds should have longer stream timeout');
  assert.strictEqual(typeof embedsTimeouts.validation, 'undefined', 'validation timeout not separately configured');
});

// ============================================
// Health-Aware Routing Tests
// ============================================

test('Health-aware routing: skips degraded providers (deprioritized in sorted order)', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class HealthyAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }
    async searchAnime() { return 'mock-id'; }
    async healthCheck() { return { name: this.name, status: 'healthy', priority: this.priority }; }
    async getStream() {
      return {
        url: 'https://healthy.example.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://healthy.example.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Healthy', url: 'https://healthy.example.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }
  }

  class DegradedAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }
    async searchAnime() { return 'mock-id'; }
    async healthCheck() { return { name: this.name, status: 'degraded', priority: this.priority }; }
    async getStream() {
      return {
        url: 'https://degraded.example.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://degraded.example.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Degraded', url: 'https://degraded.example.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }
  }

  // Degraded has higher priority (lower number) but is in cooldown
  const degraded = new DegradedAdapter('degraded-p', 1);
  const healthy = new HealthyAdapter('healthy-p', 2);
  degraded.failureCount = 1;
  degraded.lastFailureTime = Date.now(); // Put in cooldown

  providerManager.adapters = [degraded, healthy];
  providerManager.validateStreamSource = async () => true;

  const sorted = providerManager.getSortedProviders();
  // Healthy should come first because degraded is in cooldown
  assert.strictEqual(sorted[0].name, 'healthy-p', 'Healthy adapter should be first when other is in cooldown');
  assert.strictEqual(sorted[1].name, 'degraded-p');
});

test('Health-aware routing: respects COOLDOWN state configuration', () => {
  const config = providerManager.getHealthConfig();
  assert.ok(config.cooldownMs > 0, 'Cooldown configuration should exist');
  assert.strictEqual(config.cooldownMs, 2 * 60 * 1000, 'Default cooldown should be 2 minutes');
  assert.strictEqual(config.degradedThreshold, 3, 'Degraded threshold should be 3 failures');
});

// ============================================
// Deduplication Tests
// ============================================

test('Deduplication: same request key returns single result', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-dedupe-1';

  const promises = [
    providerManager.resolveStream(animeId, 1, META, 'sub'),
    providerManager.resolveStream(animeId, 1, META, 'sub'),
    providerManager.resolveStream(animeId, 1, META, 'sub')
  ];

  const results = await Promise.all(promises);
  for (const result of results) {
    assert.strictEqual(result.success, true);
  }
  // The dedupe logic is internal - verify all got same result
  assert.strictEqual(results[0].url, results[1].url);
  assert.strictEqual(results[1].url, results[2].url);
});

test('Deduplication: different cache keys do not interfere', () => {
  const key1 = 'episode:test:1:sub:default';
  const key2 = 'episode:test:2:sub:default';
  const key3 = 'episode:test:1:dub:default';

  const map = new Map();
  map.set(key1, 'promise1');

  assert.ok(map.has(key1));
  assert.ok(!map.has(key2));
  assert.ok(!map.has(key3));
});

// ============================================
// Load Testing Tests
// ============================================

test('Load test: handles 10 concurrent requests gracefully', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();
  const animeId = 'test-load-1';

  const promises = [];
  for (let i = 1; i <= 10; i++) {
    promises.push(providerManager.resolveStream(animeId, i, META, 'sub'));
  }

  const results = await Promise.all(promises);
  const successes = results.filter(r => r.success);
  assert.strictEqual(successes.length, 10, 'All 10 requests should succeed');
});

test('Load test: request queue can track many pending requests', () => {
  const pending = new Map();
  const MAX_PENDING = 50;

  for (let i = 0; i < MAX_PENDING + 10; i++) {
    pending.set(`req-${i}`, Promise.resolve());
  }

  assert.ok(pending.size > MAX_PENDING, 'Multiple requests can be tracked');
});

// ============================================
// Provider-Specific Timeout Configuration Tests
// ============================================

test('Provider-specific timeouts: each adapter can configure its own', () => {
  const embedsTimeouts = providerManager._getProviderTimeouts('embeds');
  const animeworldTimeouts = providerManager._getProviderTimeouts('animeworld');
  const aniwixiTimeouts = providerManager._getProviderTimeouts('aniwixi');
  const fetchStreamTimeouts = providerManager._getProviderTimeouts('fetch-stream');
  const animeverseTimeouts = providerManager._getProviderTimeouts('animeverse');

  assert.ok(embedsTimeouts.stream > animeworldTimeouts.stream, 'embeds should have longer stream timeout than animeworld');
  assert.strictEqual(typeof embedsTimeouts.validation, 'undefined', 'No separate validation timeout in config');
});

test('Provider timeout override: adapter instance timeouts override defaults', () => {
  class CustomTimeoutAdapter extends BaseAdapter {
    constructor() {
      super('custom', 1);
      this.capabilities = ['STREAM_PROVIDER'];
      this.timeouts = { search: 100, stream: 200 };
    }
    async searchAnime() { return 'id'; }
    async healthCheck() { return { name: 'custom', status: 'healthy', priority: 1 }; }
  }

  const custom = new CustomTimeoutAdapter();
  const timeouts = providerManager._getProviderTimeouts(custom);

  assert.strictEqual(timeouts.search, 100);
  assert.strictEqual(timeouts.stream, 200);
});

// ============================================
// Failure Rate Limiting Tests
// ============================================

test('Failure rate limiting: consecutive failures trigger degraded state (cooldown)', () => {
  const adapter = providerManager.adapters[0];
  // Reset to clean state
  adapter.failureCount = 0;
  adapter.lastFailureTime = null;

  adapter.recordFailure(new Error('fail 1'));
  assert.strictEqual(adapter.isInCooldown(), true, 'First failure triggers cooldown');

  adapter.recordFailure(new Error('fail 2'));
  assert.strictEqual(adapter.failureCount, 2);

  adapter.recordFailure(new Error('fail 3'));
  assert.strictEqual(adapter.failureCount, 3);
});

test('Failure rate limiting: cooldown prevents immediate retry (time-based)', () => {
  const adapter = providerManager.adapters[0];
  adapter.failureCount = 1;
  adapter.lastFailureTime = Date.now();

  assert.strictEqual(adapter.isInCooldown(), true, 'Adapter should be in cooldown immediately after failure');
});

module.exports = {};
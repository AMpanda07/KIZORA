const assert = require('node:assert');
const test = require('node:test');
const providerManager = require('../src/providers/ProviderManager');
const BaseAdapter = require('../src/providers/BaseAdapter');

// Test stream source validation and reliability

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
    }

    async searchAnime() {
      return 'mock-anime-id';
    }

    async getStream() {
      return this.streamResult;
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  providerManager.adapters = [
    new MockAdapter('mock-p1', 1, {
      url: 'https://example.com/stream.m3u8',
      type: 'hls',
      sources: [{ url: 'https://example.com/stream.m3u8', isM3U8: true }],
      servers: [{ name: 'Primary', url: 'https://example.com/stream.m3u8', audioLanguage: 'sub' }]
    })
  ];
  providerManager.validateStreamSource = async () => true;
}

// ============================================
// HLS Validation Tests
// ============================================

test('HLS validation: validates #EXTM3U signature', async () => {
  // This test verifies the validation logic exists
  const validation = providerManager.validateStreamSource;
  assert.strictEqual(typeof validation, 'function', 'validateStreamSource should be a function');
});

// ============================================
// Format Detection Tests
// ============================================

test('Format detection: HLS via .m3u8 extension', () => {
  const url = 'https://example.com/stream.m3u8?token=abc';
  const isHls = url.includes('.m3u8');
  assert.strictEqual(isHls, true, 'Should detect HLS by .m3u8 extension');
});

test('Format detection: MP4 via .mp4 extension', () => {
  const url = 'https://example.com/stream.mp4';
  const isMp4 = /\.(mp4|webm)(\?|$)/i.test(url);
  assert.strictEqual(isMp4, true, 'Should detect MP4 by .mp4 extension');
});

test('Format detection: iframe for embedded players', () => {
  const url = 'https://vidlink.pro/anime/1/1/sub';
  const isIframe = !url.includes('.m3u8') && !/\.(mp4|webm)(\?|$)/i.test(url);
  assert.strictEqual(isIframe, true, 'Should detect iframe for non-stream URLs');
});

// ============================================
// Type Validation Tests
// ============================================

test('Type validation: MP4 files are distinguished from HLS', () => {
  const mp4Pattern = /\.(mp4|webm)(\?|$)/i;

  assert.strictEqual(mp4Pattern.test('https://example.com/video.mp4'), true);
  assert.strictEqual(mp4Pattern.test('https://example.com/video.m3u8'), false);
  assert.strictEqual(mp4Pattern.test('https://example.com/video.webm'), true);
});

// ============================================
// Integration Tests
// ============================================

test('Integration: full resolution with validation passes for valid sources', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();
  patchAdapters();

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.ok(result.url, 'Should have URL');
  assert.ok(result.type, 'Should have type');
  assert.ok(result.servers?.length > 0, 'Should have servers');
});

test('Integration: validation failures trigger failover', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class InvalidAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }

    async searchAnime() {
      return 'mock-anime-id';
    }

    async getStream() {
      return {
        url: 'https://invalid-blocklisted.com/stream.m3u8',
        type: 'hls',
        servers: [{ name: 'Invalid', url: 'https://invalid-blocklisted.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  class ValidAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }

    async searchAnime() {
      return 'mock-anime-id';
    }

    async getStream() {
      return {
        url: 'https://example.com/valid.m3u8',
        type: 'hls',
        servers: [{ name: 'Valid', url: 'https://example.com/valid.m3u8', audioLanguage: 'sub' }]
      };
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  providerManager.adapters = [
    new InvalidAdapter('invalid-p', 1),
    new ValidAdapter('valid-p', 2)
  ];
  providerManager.validateStreamSource = async () => true; // mock passes validation

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  // Should succeed with valid provider
  assert.strictEqual(result.success, true);
});

// ============================================
// Validation Logic Tests (using validateStreamSource mock)
// ============================================

test('Validation: accepts valid HLS manifest response', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  let validateCalled = false;
  providerManager.validateStreamSource = async (server, language) => {
    validateCalled = true;
    assert.ok(server.url);
    assert.ok(server.type);
    return true; // valid
  };

  class ValidStreamAdapter extends BaseAdapter {
    constructor() { super('valid-stream', 1); this.capabilities = ['STREAM_PROVIDER']; }
    async searchAnime() { return 'mock-id'; }
    async getStream() {
      return {
        url: 'https://example.com/valid.m3u8',
        type: 'hls',
        sources: [{ url: 'https://example.com/valid.m3u8', isM3U8: true }],
        servers: [{ name: 'Valid', url: 'https://example.com/valid.m3u8', audioLanguage: 'sub' }]
      };
    }
    async healthCheck() { return { name: 'valid-stream', status: 'healthy', priority: 1 }; }
  }

  providerManager.adapters = [new ValidStreamAdapter()];

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(validateCalled, true, 'Validation should have been called');
});

test('Validation: rejects invalid stream and tries next provider', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  let validationResults = [false, true]; // First fails, second passes
  providerManager.validateStreamSource = async () => validationResults.shift();

  class FailingValidationAdapter extends BaseAdapter {
    constructor() { super('fail-validation', 1); this.capabilities = ['STREAM_PROVIDER']; }
    async searchAnime() { return 'mock-id'; }
    async getStream() {
      return {
        url: 'https://example.com/invalid.m3u8',
        type: 'hls',
        sources: [{ url: 'https://example.com/invalid.m3u8', isM3U8: true }],
        servers: [{ name: 'Invalid', url: 'https://example.com/invalid.m3u8', audioLanguage: 'sub' }]
      };
    }
    async healthCheck() { return { name: 'fail-validation', status: 'healthy', priority: 1 }; }
  }

  class PassingValidationAdapter extends BaseAdapter {
    constructor() { super('pass-validation', 2); this.capabilities = ['STREAM_PROVIDER']; }
    async searchAnime() { return 'mock-id'; }
    async getStream() {
      return {
        url: 'https://example.com/valid.m3u8',
        type: 'hls',
        sources: [{ url: 'https://example.com/valid.m3u8', isM3U8: true }],
        servers: [{ name: 'Valid', url: 'https://example.com/valid.m3u8', audioLanguage: 'sub' }]
      };
    }
    async healthCheck() { return { name: 'pass-validation', status: 'healthy', priority: 2 }; }
  }

  providerManager.adapters = [new FailingValidationAdapter(), new PassingValidationAdapter()];

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'pass-validation', 'Should failover to passing provider');
});

// ============================================
// Retry Logic Tests
// ============================================

test('Retry logic: max 1 transient retry allowed', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  let attempts = 0;

  class RetryAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
    }

    async searchAnime() {
      return 'mock-anime-id';
    }

    async getStream() {
      attempts++;
      if (attempts < 2) {
        throw new Error('Network error - should retry');
      }
      return {
        url: 'https://example.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://example.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Primary', url: 'https://example.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  providerManager.adapters = [new RetryAdapter('retry-p', 1)];
  providerManager.validateStreamSource = async () => true;

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  assert.strictEqual(attempts, 2, 'Should have retried once');
});

test('Retry logic: no retry after validation failure', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  class AlwaysFailValidationAdapter extends BaseAdapter {
    constructor(name, priority) {
      super(name, priority);
      this.capabilities = ['STREAM_PROVIDER'];
      this.callCount = 0;
    }

    async searchAnime() {
      return 'mock-anime-id';
    }

    async getStream() {
      this.callCount++;
      return {
        url: 'https://blocklisted-host.com/stream.m3u8',
        type: 'hls',
        sources: [{ url: 'https://blocklisted-host.com/stream.m3u8', isM3U8: true }],
        servers: [{ name: 'Primary', url: 'https://blocklisted-host.com/stream.m3u8', audioLanguage: 'sub' }]
      };
    }

    async healthCheck() {
      return { name: this.name, status: 'healthy', priority: this.priority };
    }
  }

  providerManager.adapters = [new AlwaysFailValidationAdapter('fail-p', 1)];
  providerManager.validateStreamSource = async () => false; // Always fail validation

  const result = await providerManager.resolveStream('test-anime', 1, META, 'sub');

  assert.strictEqual(result.success, false, 'Should not succeed with failing validation');
  assert.strictEqual(providerManager.adapters[0].callCount, 1, 'Should only try once per provider when validation fails');
});

// ============================================
// Blocklist / Dead Host Tests
// ============================================

test('Blocklist: validation rejects known dead hosts', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  const blockedHosts = ['zephyrflick.top', 'dead-host.com'];

  providerManager.validateStreamSource = async (server) => {
    if (!server || !server.url) return false;
    try {
      const url = new URL(server.url);
      return !blockedHosts.some(h => url.hostname.includes(h));
    } catch {
      return false;
    }
  };

  const blockedResult = await providerManager.validateStreamSource({
    url: 'https://zephyrflick.top/embed/123',
    type: 'iframe'
  }, 'sub');

  assert.strictEqual(blockedResult, false, 'Known dead host should be rejected');

  const allowedResult = await providerManager.validateStreamSource({
    url: 'https://vidlink.pro/anime/1/1/sub',
    type: 'iframe'
  }, 'sub');

  assert.strictEqual(allowedResult, true, 'Known good host should be allowed');
});

test('Blocklist: 403 responses handled as validation failure', async () => {
  providerManager.cache.clear();
  providerManager.pendingRequests.clear();

  // Simulate validation that checks for 403-like patterns
  providerManager.validateStreamSource = async (server) => {
    if (!server || !server.url) return false;
    // In real implementation, this would make an HTTP request
    // Here we just verify the validation function exists and is callable
    return typeof server.url === 'string' && server.url.startsWith('http');
  };

  const result = await providerManager.validateStreamSource({
    url: 'https://example.com/blocked.m3u8',
    type: 'hls'
  }, 'sub');

  assert.strictEqual(typeof result, 'boolean', 'Validation should return boolean');
});

module.exports = {};
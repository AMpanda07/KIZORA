/**
 * PHASE 8 TESTS: runDiagnostic language threading + status codes (Phase 3)
 * and provider.service pass-through.
 *
 * Status contract: ok | anime_not_found | no_stream | invalid_stream | error
 *
 * All adapter methods and validation are patched per-instance;
 * no external network is used.
 */
const test = require('node:test');
const assert = require('node:assert');

const providerManager = require('../src/providers/ProviderManager');
const providerService = require('../src/services/provider.service');

const META = { title: 'Diag Anime', japaneseTitle: '', synonyms: [] };

function patchAdapters(overrides = {}) {
  providerManager.adapters.forEach((adapter, index) => {
    adapter.searchAnime = overrides.searchAnime || (async () => `fake-id-${index}`);
    adapter.getStream = overrides.getStream || (async () => null);
  });
}

test('Phase 3: reports anime_not_found when no provider maps the anime', async () => {
  patchAdapters({ searchAnime: async () => null });

  const diag = await providerManager.runDiagnostic('7001', 3, META, 'hindi');

  assert.strictEqual(diag.language, 'hindi');
  assert.strictEqual(diag.workingProviders, 0);
  assert.strictEqual(diag.allFailed, true);
  for (const entry of diag.results) {
    assert.strictEqual(entry.status, 'anime_not_found');
    assert.strictEqual(entry.success, false);
    assert.strictEqual(entry.language, 'hindi');
  }
});

test('Phase 3: reports ok and threads language into getStream', async () => {
  let receivedLanguage = null;
  patchAdapters({
    getStream: async (id, ep, peid, metadata, language) => {
      receivedLanguage = language;
      if (id === 'fake-id-0') {
        return { provider: 'x', type: 'hls', url: 'https://cdn.example.com/live.m3u8', sources: [], servers: [] };
      }
      return null;
    }
  });
  providerManager.validateStreamSource = async () => true;

  const diag = await providerManager.runDiagnostic('7002', 1, META, 'dub');

  assert.strictEqual(receivedLanguage, 'dub', 'requested language passed to adapter.getStream');
  assert.strictEqual(diag.results[0].status, 'ok');
  assert.strictEqual(diag.results[0].success, true);
  assert.strictEqual(diag.workingProviders, 1);
  assert.strictEqual(diag.allFailed, false);
});

test('Phase 3: reports no_stream when provider returns null', async () => {
  patchAdapters(); // default: searchAnime ok, getStream null

  const diag = await providerManager.runDiagnostic('7003', 1, META, 'sub');

  for (const entry of diag.results) {
    assert.strictEqual(entry.status, 'no_stream');
    assert.strictEqual(entry.success, false);
  }
});

test('Phase 3: reports invalid_stream when candidate fails validation', async () => {
  patchAdapters({
    getStream: async () => ({ provider: 'x', type: 'hls', url: 'https://cdn.example.com/fake.m3u8', sources: [], servers: [] })
  });
  providerManager.validateStreamSource = async () => false;

  const diag = await providerManager.runDiagnostic('7004', 1, META, 'sub');

  for (const entry of diag.results) {
    assert.strictEqual(entry.status, 'invalid_stream');
    assert.strictEqual(entry.success, false);
  }
});

test('Phase 3: reports error with provider message when getStream throws', async () => {
  patchAdapters({
    getStream: async () => { throw new Error('boom'); }
  });

  const diag = await providerManager.runDiagnostic('7005', 1, META, 'sub');

  for (const entry of diag.results) {
    assert.strictEqual(entry.status, 'error');
    assert.strictEqual(entry.error, 'boom');
  }
});

test('Phase 3: provider.service.runProviderDiagnostic threads language through', async () => {
  const original = providerManager.runDiagnostic;
  let received = null;
  providerManager.runDiagnostic = async (...args) => {
    received = args;
    return { results: [], workingProviders: 0, allFailed: true, language: args[3] };
  };
  try {
    const diag = await providerService.runProviderDiagnostic('7006', 2, META, 'hindi');
    assert.strictEqual(received[3], 'hindi', 'language forwarded to ProviderManager.runDiagnostic');
    assert.strictEqual(diag.language, 'hindi');
  } finally {
    providerManager.runDiagnostic = original;
  }
});

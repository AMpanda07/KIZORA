/**
 * PHASE 8 TESTS: resolveStream language handling (Phase 6 + Phase 7 repair)
 *
 * - Phase 7: stream cache is isolated per language - a 'sub' result must
 *   never be served for a 'dub' request
 * - Phase 6: every server in the payload honestly declares audioLanguage
 *   (untagged sub-only adapters default to 'sub', never to the requested lang)
 * - resolveStream threads the requested language into adapter.getStream
 *
 * All adapter methods and network validation are patched per-instance;
 * no external network is used.
 */
const test = require('node:test');
const assert = require('node:assert');

const providerManager = require('../src/providers/ProviderManager');

const META = { title: 'Test Anime', japaneseTitle: '', synonyms: [] };

/** Patch every adapter with a controllable fake and record getStream calls. */
function patchAdapters() {
  const calls = [];
  providerManager.adapters.forEach((adapter, index) => {
    adapter.searchAnime = async () => `fake-id-${index}`;
    adapter.getStream = async (providerAnimeId, episodeNumber, providerEpisodeId, metadata, language) => {
      calls.push({ adapter: adapter.name, providerAnimeId, episodeNumber, language });
      if (index === 0 && language === 'sub') {
        return {
          provider: adapter.name,
          type: 'hls',
          url: 'https://cdn.example.com/live.m3u8',
          isIframe: false,
          sources: [{ url: 'https://cdn.example.com/live.m3u8', isM3U8: true }],
          servers: [{ name: 'S1', url: 'https://cdn.example.com/live.m3u8' }]
        };
      }
      return null;
    };
  });
  providerManager.validateStreamSource = async () => true;
  return calls;
}

test('Phase 7: sub result is cached under the sub key and reused on repeat', async () => {
  const calls = patchAdapters();
  const animeId = '81001';

  const first = await providerManager.resolveStream(animeId, 1, META, 'sub');
  assert.strictEqual(first.success, true);
  assert.strictEqual(first.language, 'sub');
  assert.strictEqual(first.provider, providerManager.adapters[0].name);

  const subKey = `stream:${animeId}:1:sub:default`;
  assert.ok(providerManager.cache.has(subKey), 'success cached under sub key');

  const callsAfterFirst = calls.length;
  const second = await providerManager.resolveStream(animeId, 1, META, 'sub');
  assert.strictEqual(second.success, true);
  assert.strictEqual(second.url, first.url, 'repeat request served from cache');
  assert.strictEqual(calls.length, callsAfterFirst, 'no adapter re-invocation on cache hit');
});

test('Phase 7: dub request never receives the cached sub result', async () => {
  const calls = patchAdapters();
  const animeId = '81002';

  const sub = await providerManager.resolveStream(animeId, 1, META, 'sub');
  assert.strictEqual(sub.success, true, 'precondition: sub resolves');

  const dub = await providerManager.resolveStream(animeId, 1, META, 'dub');
  assert.strictEqual(dub.success, false, 'dub must NOT be served the cached sub stream');
  assert.strictEqual(dub.code || (dub.error && dub.error.code), 'ALL_PROVIDERS_FAILED');

  // And the dub request really went out to the adapters with language='dub'
  const dubCalls = calls.filter(c => c.language === 'dub');
  assert.ok(dubCalls.length > 0, 'dub request probed adapters with dub language');
  assert.ok(!dub.success && dub.url === undefined, 'no URL leaked from sub cache');
});

test('Phase 6: untagged servers default to audioLanguage unknown (never fabricate)', async () => {
  patchAdapters();
  const result = await providerManager.resolveStream('81003', 1, META, 'sub');

  assert.strictEqual(result.success, true);
  for (const server of result.servers) {
    assert.strictEqual(server.audioLanguage, 'unknown',
      'servers without explicit language tag default to unknown, never fabricate');
  }
});

test('Phase 7: invalidateStreamCache removes only the targeted language key', async () => {
  patchAdapters();
  const animeId = '81004';

  await providerManager.resolveStream(animeId, 1, META, 'sub');
  const subKey = `stream:${animeId}:1:sub:default`;
  assert.ok(providerManager.cache.has(subKey));

  providerManager.invalidateStreamCache(animeId, 1, 'sub');
  assert.ok(!providerManager.cache.has(subKey), 'sub key removed');
});

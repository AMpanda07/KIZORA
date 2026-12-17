/**
 * PHASE 8 TESTS: FetchStreamAdapter language params (Phase 4 repair)
 *
 * - getStream must accept (providerAnimeId, episodeNumber, providerEpisodeId,
 *   metadata, language) like every other adapter
 * - AnimeSalt/ToonStream are sub-only: results are honestly tagged
 *   language:'sub' / audioLanguage:'sub' even for dub/hindi requests
 * - Returns null when no episode link can be derived
 *
 * The adapter's axios client is replaced with a fake; no external network.
 */
const test = require('node:test');
const assert = require('node:assert');

const FetchStreamAdapter = require('../src/providers/adapters/FetchStreamAdapter');

const TOONSTREAM_ID = JSON.stringify({ link: 'https://toon-stream.site/series/foo-bar', source: 'ToonStream' });

function makeAdapter(streamsResponse) {
  const adapter = new FetchStreamAdapter();
  const requests = [];
  adapter.client = {
    get: async (endpoint, opts) => {
      requests.push({ endpoint, opts });
      return { data: streamsResponse };
    }
  };
  return { adapter, requests };
}

test('Phase 4: getStream accepts metadata + language and resolves ToonStream episodes', async () => {
  const { adapter, requests } = makeAdapter({
    streams: [
      { link: 'https://cdn.example.com/ep1.m3u8', server: 'Main' },
      { link: 'https://cdn.example.com/embed', server: 'Alt' }
    ]
  });

  const result = await adapter.getStream(TOONSTREAM_ID, 2, null, { title: 'Test' }, 'sub');

  assert.ok(result, 'stream resolved');
  assert.strictEqual(result.type, 'hls');
  assert.strictEqual(result.url, 'https://cdn.example.com/ep1.m3u8');

  // Deterministic ToonStream derivation was used (no search round-trip first)
  const streamsCall = requests.find(r => r.endpoint === '/toonstream/streams');
  assert.ok(streamsCall, 'toonstream streams endpoint called');
  assert.strictEqual(streamsCall.opts.params.url, 'https://toon-stream.site/episode/foo-bar-1x2/');
});

test('Phase 4: results are tagged sub-only even when dub was requested', async () => {
  const { adapter } = makeAdapter({
    streams: [
      { link: 'https://cdn.example.com/ep1.m3u8', server: 'Main' },
      { link: 'https://cdn.example.com/embed', server: 'Alt' }
    ]
  });

  const result = await adapter.getStream(TOONSTREAM_ID, 1, null, { title: 'Test' }, 'dub');

  assert.ok(result, 'stream resolved');
  assert.strictEqual(result.language, 'sub',
    'AnimeSalt/ToonStream cannot serve dub - result must be tagged sub, not dub');
  for (const server of result.servers) {
    assert.strictEqual(server.audioLanguage, 'sub');
  }
});

test('Phase 4: iframe-type fallback result is also sub-tagged', async () => {
  const { adapter } = makeAdapter({
    streams: [{ link: 'https://cdn.example.com/embed', server: 'Only' }]
  });

  const result = await adapter.getStream(TOONSTREAM_ID, 1, null, { title: 'Test' }, 'sub');

  assert.strictEqual(result.type, 'iframe');
  assert.strictEqual(result.language, 'sub');
  assert.strictEqual(result.servers[0].audioLanguage, 'sub');
});

test('Phase 4: returns null when no episode link can be derived', async () => {
  const { adapter } = makeAdapter({}); // no episodes, no streams

  const result = await adapter.getStream('https://some-other-provider.example/watch/x', 1, null, { title: 'Test' }, 'sub');

  assert.strictEqual(result, null);
});

/**
 * PHASE 8 TESTS: streamSources.js fallback service (Phase 5 repair)
 *
 * Verifies the fallback CDN service never fabricates URLs:
 * - No configured template  -> success:false (never a guessed DramaHot URL)
 * - Configured dead playlist -> success:false (probed, not trusted)
 * - Configured live playlist -> served with honest sub-only tagging
 * - Malformed templates and missing IDs are rejected
 *
 * Uses a local HTTP server for the "live playlist" case; no external network.
 */
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const MODULE_PATH = require.resolve('../src/services/streamSources');

/**
 * Re-require streamSources with a given FALLBACK_HLS_TEMPLATE value.
 * The template is read at module load, so each scenario needs a fresh copy.
 */
function freshRequire(templateValue) {
  delete require.cache[MODULE_PATH];
  if (templateValue === undefined) {
    delete process.env.FALLBACK_HLS_TEMPLATE;
  } else {
    process.env.FALLBACK_HLS_TEMPLATE = templateValue;
  }
  return require(MODULE_PATH);
}

/** Start a local HTTP server, run fn(base), always close afterwards. */
async function withServer(handler, fn) {
  const server = http.createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    return await fn(base);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('Phase 5: no fallback source configured -> success:false, no fabricated URL', async () => {
  const { getStreamSource } = freshRequire(undefined);
  const result = await getStreamSource(16498, 1, { title: 'Attack on Titan' });

  assert.strictEqual(result.success, false);
  assert.ok(!result.url, 'must never return a URL when nothing is configured');
  assert.ok(!JSON.stringify(result).includes('dramahot'), 'no DramaHot URLs');
});

test('Phase 5: configured template but dead playlist -> success:false', async () => {
  // Start a server, learn its port, close it: connecting is refused fast.
  const deadBase = await withServer(() => {}, async base => base);

  const { getStreamSource } = freshRequire(`${deadBase}/anilist/{animeId}/{episode}.m3u8`);
  const result = await getStreamSource(16498, 1, { title: 'Attack on Titan' });

  assert.strictEqual(result.success, false);
  assert.strictEqual(result.reason, 'fallback_playlist_dead');
  assert.ok(!result.url, 'dead playlist URL must not be served');
});

test('Phase 5: configured live playlist -> verified URL with substitutions', async () => {
  const result = await withServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
    res.end('#EXTM3U\n#EXT-X-VERSION:3\n');
  }, async base => {
    const { getStreamSource } = freshRequire(`${base}/anilist/{animeId}/{episode}.m3u8`);
    return getStreamSource(16498, 7, { title: 'Attack on Titan' });
  });

  assert.strictEqual(result.success, true);
  assert.strictEqual(result.provider, 'fallback-cdn');
  assert.strictEqual(result.type, 'hls');
  assert.ok(result.url.endsWith('/anilist/16498/7.m3u8'), `URL substitutions applied, got ${result.url}`);
  assert.strictEqual(result.language, 'sub');
  assert.strictEqual(result.servers[0].audioLanguage, 'sub');
});

test('Phase 5: playlist that returns HTML (not #EXTM3U) is rejected', async () => {
  const result = await withServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body>404 not found</body></html>');
  }, async base => {
    const { getStreamSource } = freshRequire(`${base}/anilist/{animeId}/{episode}.m3u8`);
    return getStreamSource(16498, 1, { title: 'Attack on Titan' });
  });

  assert.strictEqual(result.success, false);
  assert.strictEqual(result.reason, 'fallback_playlist_dead');
});

test('Phase 5: template without {episode} placeholder is rejected', async () => {
  const { getStreamSource } = freshRequire('https://cdn.example.com/anilist/{animeId}.m3u8');
  const result = await getStreamSource(16498, 1, { title: 'Attack on Titan' });

  assert.strictEqual(result.success, false);
  assert.strictEqual(result.reason, 'invalid_fallback_template');
});

test('Phase 5: missing animeId is rejected', async () => {
  const { getStreamSource } = freshRequire('https://cdn.example.com/anilist/{animeId}/{episode}.m3u8');
  const result = await getStreamSource(null, 1, { title: 'Attack on Titan' });

  assert.strictEqual(result.success, false);
  assert.strictEqual(result.reason, 'missing_anime_id');
});

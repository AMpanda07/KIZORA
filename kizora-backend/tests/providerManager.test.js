/**
 * PHASE 8 TESTS: ProviderManager stream validation (Phase 1 + Phase 2 repair)
 *
 * - Phase 1: DirectCdnAdapter must not be in the active rotation
 * - Phase 2: validateStreamSource rejects malformed candidates without probes
 * - Phase 2: HLS validation checks status, content-type and #EXTM3U signature
 *   (a 403 "unknown" probe must NEVER count as valid - regression test for the
 *   old probeM3u8 'unknown' acceptance bug)
 * - Phase 2: iframe validation detects dead hosts instead of assuming 200=playable
 * - filterServers stays async and drops invalid servers
 *
 * Network probes run against a local HTTP server only; no external requests.
 */
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const providerManager = require('../src/providers/ProviderManager');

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

test('Phase 1: DirectCdnAdapter is not in the active rotation', () => {
  const names = providerManager.adapters.map(a => a.name);
  assert.ok(!names.includes('direct-cdn'), `direct-cdn must not be active, got: ${names.join(', ')}`);
  assert.ok(names.length > 0, 'rotation still has adapters');
});

test('Phase 2: validateStreamSource rejects malformed candidates without probing', async () => {
  assert.strictEqual(await providerManager.validateStreamSource(null), false);
  assert.strictEqual(await providerManager.validateStreamSource({ url: '' }), false);
  assert.strictEqual(await providerManager.validateStreamSource({ url: 'not-a-url' }), false);
  assert.strictEqual(await providerManager.validateStreamSource({ url: 'ftp://cdn.example.com/v.m3u8' }), false);
  assert.strictEqual(await providerManager.validateStreamSource({ url: 'http://localhost:5000/v.m3u8' }), false);
  assert.strictEqual(await providerManager.validateStreamSource({ url: 'http://127.0.0.1:5000/v.m3u8' }), false);
  assert.strictEqual(await providerManager.validateStreamSource({ url: 'https://cdn.example.com/404' }), false);
});

test('Phase 2: validateStreamSource rejects blocklisted embed hosts', async () => {
  assert.strictEqual(await providerManager.validateStreamSource({ url: 'https://vidsrc.xyz/embed/2?v=1' }), false);
});

test('Phase 2: HLS validation rejects 403 (unknown probe must not count as valid)', async () => {
  const valid = await withServer((req, res) => {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('forbidden');
  }, base => providerManager._validateHlsStream(`${base}/live.m3u8`));

  assert.strictEqual(valid, false, '403 must be rejected, never treated as "unknown but alive"');
});

test('Phase 2: HLS validation rejects 404 and 5xx', async () => {
  for (const status of [404, 500, 503]) {
    const valid = await withServer((req, res) => {
      res.writeHead(status, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end('#EXTM3U\n');
    }, base => providerManager._validateHlsStream(`${base}/live.m3u8`));
    assert.strictEqual(valid, false, `status ${status} must be rejected`);
  }
});

test('Phase 2: HLS validation rejects HTML error pages served as 200', async () => {
  const valid = await withServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body>not a playlist</body></html>');
  }, base => providerManager._validateHlsStream(`${base}/live.m3u8`));

  assert.strictEqual(valid, false);
});

test('Phase 2: HLS validation rejects 200 whose GET body lacks #EXTM3U', async () => {
  const valid = await withServer((req, res) => {
    if (req.method === 'HEAD') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
    res.end('this is definitely not a playlist');
  }, base => providerManager._validateHlsStream(`${base}/live.m3u8`));

  assert.strictEqual(valid, false);
});

test('Phase 2: HLS validation accepts a real playlist', async () => {
  const valid = await withServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
    res.end('#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-STREAM-INF:BANDWIDTH=2000000\n720p.m3u8\n');
  }, base => providerManager._validateHlsStream(`${base}/live.m3u8`));

  assert.strictEqual(valid, true);
});

test('Phase 2: iframe validation detects dead hosts (500/404)', async () => {
  for (const status of [404, 500, 410]) {
    const valid = await withServer((req, res) => {
      res.writeHead(status, { 'Content-Type': 'text/html' });
      res.end('<html></html>');
    }, base => providerManager._validateIframeSource(`${base}/embed`));
    assert.strictEqual(valid, false, `iframe status ${status} must be rejected`);
  }
});

test('Phase 2: iframe validation rejects error-marker content, keeps ambiguous 403', async () => {
  const dead = await withServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body>This deployment could not be found</body></html>');
  }, base => providerManager._validateIframeSource(`${base}/embed`));
  assert.strictEqual(dead, false, 'deployment-missing stub must be rejected');

  const ambiguous = await withServer((req, res) => {
    res.writeHead(403, { 'Content-Type': 'text/html' });
    res.end('blocked by anti-bot');
  }, base => providerManager._validateIframeSource(`${base}/embed`));
  assert.strictEqual(ambiguous, true, '403 is ambiguous - frontend decides, not the server probe');
});

test('Phase 2: filterServers is async and drops invalid servers', async () => {
  const original = providerManager.validateStreamSource;
  providerManager.validateStreamSource = async (s) => !s.url.includes('dead.example');
  try {
    const out = await providerManager.filterServers([
      { name: 'Good', url: 'https://good.example/v.m3u8' },
      { name: 'Dead', url: 'https://dead.example/v.m3u8' },
      null,
      { name: 'NoUrl' },
    ]);
    assert.deepEqual(out.map(s => s.url), ['https://good.example/v.m3u8']);
  } finally {
    providerManager.validateStreamSource = original;
  }
});

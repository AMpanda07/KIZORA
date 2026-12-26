/**
 * Live validation of no-cache headers on all stream controller response paths.
 * Requires the backend running on 127.0.0.1:3001.
 */
const http = require('http');

const EXPECT = {
  'cache-control': 'no-cache, no-store, must-revalidate',
  'pragma': 'no-cache',
  'expires': '0'
};

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port: 3001, path, timeout: 120000 }, res => {
      let body = '';
      res.on('data', d => { body += d; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
  });
}

function checkHeaders(label, headers) {
  const lower = {};
  for (const [k, v] of Object.entries(headers)) lower[k.toLowerCase()] = v;
  const results = [];
  for (const [name, expected] of Object.entries(EXPECT)) {
    const actual = lower[name];
    const ok = actual === expected;
    results.push(`  ${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(actual)}${ok ? '' : ` (expected ${JSON.stringify(expected)})`}`);
  }
  console.log(`${label}: status ${results.length} header checks`);
  console.log(results.join('\n'));
  return results.every(r => r.includes('PASS'));
}

(async () => {
  const cases = [
    ['/health', 'GET /health (200)'],
    ['/api/provider/stream/16498/0?language=sub', 'GET stream invalid episode (expect 400)'],
    ['/api/provider/stream/16498/1?language=sub', 'GET stream valid episode (200 or 404)'],
    ['/api/provider/stream/999999999/1?language=hindi', 'GET stream bogus anime hindi (200 or 404)'],
    ['/api/provider/servers/16498/1?language=sub', 'GET servers (200)'],
    ['/api/provider/stream-cache/16498/1?language=sub', 'DELETE-style cache invalidate (200)'],
  ];

  let allPass = true;
  for (const [path, label] of cases) {
    try {
      const res = await get(path);
      console.log(`\n== ${label} -> HTTP ${res.status}`);
      const pass = checkHeaders(label, res.headers);
      allPass = allPass && pass;
      try {
        const j = JSON.parse(res.body);
        console.log(`   body: ${JSON.stringify(j).slice(0, 200)}`);
      } catch { /* non-JSON */ }
    } catch (e) {
      allPass = false;
      console.log(`\n== ${label} -> ERROR ${e.message}`);
    }
  }
  console.log(`\n${allPass ? 'ALL HEADER CHECKS PASSED' : 'SOME CHECKS FAILED'}`);
  process.exit(allPass ? 0 : 1);
})();

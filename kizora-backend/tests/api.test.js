const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

process.env.NODE_ENV = 'test';

const app = require('../src/server');
const { sanitizeObject } = require('../src/middleware/security');
const { normalizeJikanAnime } = require('../src/services/jikan.service');
const { normalizeTmdbMovie, isTmdbConfigured } = require('../src/services/tmdb.service');

async function withServer(fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Security: sanitizeObject strips NoSQL $ and . keys', () => {
  const dirty = {
    email: 'a@b.com',
    $gt: '',
    nested: { 'user.role': 'admin', safe: 'ok', $ne: 1 },
  };
  const clean = sanitizeObject(dirty);
  assert.strictEqual(clean.email, 'a@b.com');
  assert.strictEqual('$gt' in clean, false);
  assert.strictEqual('user.role' in clean.nested, false);
  assert.strictEqual('$ne' in clean.nested, false);
  assert.strictEqual(clean.nested.safe, 'ok');
});

test('Normalizers: Jikan and TMDB normalize cleanly', () => {
  const anime = normalizeJikanAnime({
    mal_id: 1,
    title_english: 'Cowboy Bebop',
    type: 'TV',
    episodes: 26,
    score: 8.75,
    genres: [{ mal_id: 1, name: 'Action' }],
    studios: [{ mal_id: 14, name: 'Sunrise' }],
  });
  assert.strictEqual(anime.id, '1');
  assert.strictEqual(anime.mediaType, 'anime');
  assert.strictEqual(anime.title, 'Cowboy Bebop');
  assert.strictEqual(anime.episodes, 26);

  const movie = normalizeTmdbMovie({
    id: 550,
    title: 'Fight Club',
    release_date: '1999-10-15',
    vote_average: 8.43,
  });
  assert.strictEqual(movie.id, '550');
  assert.strictEqual(movie.mediaType, 'movie');
  assert.strictEqual(movie.year, 1999);
  assert.strictEqual(movie.externalScore, 8.4);
});

test('API: /health and root endpoints respond 200', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/health`);
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.status, 'ok');

    const rootRes = await fetch(`${base}/`);
    assert.strictEqual(rootRes.status, 200);
    const rootBody = await rootRes.json();
    assert.strictEqual(rootBody.service, 'KIZORA Discovery & Reviews API');
  });
});

test('API: protected endpoints reject unauthenticated requests with 401', async () => {
  await withServer(async (base) => {
    const meRes = await fetch(`${base}/api/auth/me`);
    assert.strictEqual(meRes.status, 401);

    const listRes = await fetch(`${base}/api/lists`);
    assert.strictEqual(listRes.status, 401);

    const revRes = await fetch(`${base}/api/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mediaId: '1', mediaType: 'anime', mediaTitle: 'Test', rating: 8 }),
    });
    assert.strictEqual(revRes.status, 401);
  });
});

test('API: unknown route returns 404 JSON', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/does-not-exist`);
    assert.strictEqual(res.status, 404);
    const data = await res.json();
    assert.strictEqual(data.success, false);
  });
});

test('API: /api/discovery/movies handles missing TMDB_API_KEY gracefully via fallback', async () => {
  const prev = {
    TMDB_API_KEY: process.env.TMDB_API_KEY,
    TMDB_API: process.env.TMDB_API,
    TMDB_READ_ACCESS_TOKEN: process.env.TMDB_READ_ACCESS_TOKEN,
    API_read_access_token: process.env.API_read_access_token,
  };
  delete process.env.TMDB_API_KEY;
  delete process.env.TMDB_API;
  delete process.env.TMDB_READ_ACCESS_TOKEN;
  delete process.env.API_read_access_token;
  assert.strictEqual(isTmdbConfigured(), false);
  try {
    await withServer(async (base) => {
      const res = await fetch(`${base}/api/discovery/movies`);
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.configured, true);
      assert.ok(Array.isArray(data.results));
    });
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v !== undefined) process.env[k] = v;
    }
  }
});

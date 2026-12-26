/**
 * Production verification for the KIZORA streaming pipeline.
 *
 * Hits a RUNNING backend (default http://localhost:5000) and verifies:
 *   1. /api/provider/health
 *   2. Language diagnostics (sub / dub / hindi) for a known anime
 *   3. /api/provider/stream per language: honest audioLanguage tagging
 *   4. Episode-switch sequence 1 -> 2 -> 3 -> 1 (URLs differ, wrap-around equal)
 *   5. Cache behaviour on repeat requests
 *   6. Invalid episode number rejected with 400
 *   7. A second anime for breadth
 *
 * Usage: node scripts/verify-production.js [baseUrl]
 * Writes scripts/verification-report.json with the full matrix.
 */

const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:5000';
const TIMEOUT_MS = 120000;

async function getJson(pathname, timeout = TIMEOUT_MS) {
  const res = await fetch(`${BASE}${pathname}`, {
    signal: AbortSignal.timeout(timeout),
    headers: { Accept: 'application/json' },
  });
  let body = null;
  try { body = await res.json(); } catch { /* non-JSON body */ }
  return { status: res.status, ok: res.ok, body };
}

const results = [];
function record(check, passed, detail) {
  results.push({ check, passed, detail });
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${check}${detail ? ` — ${detail}` : ''}`);
}

(async () => {
  const report = { base: BASE, startedAt: new Date().toISOString(), sections: {} };

  // ── 1. Health ────────────────────────────────────────────────────────────
  try {
    const h = await getJson('/api/provider/health', 15000);
    record('health: 200 ok', h.status === 200 && h.body && h.body.status === 'ok',
      `status=${h.status} body=${JSON.stringify(h.body)}`);
    report.sections.health = h.body;
  } catch (e) {
    record('health: 200 ok', false, e.message);
    report.sections.health = { error: e.message };
  }

  // ── 2. Language diagnostics (full provider matrix) ───────────────────────
  const diagnostics = {};
  for (const lang of ['sub', 'dub', 'hindi']) {
    try {
      const d = await getJson(`/api/provider/test/16498/1?language=${lang}`);
      const ok = d.status === 200 && d.body && Array.isArray(d.body.results);
      record(`diagnostic[${lang}]: 200 with provider results`, ok,
        ok ? `working=${d.body.workingProviders}` : `status=${d.status}`);
      if (ok) {
        diagnostics[lang] = d.body.results.map((r) => ({
          provider: r.provider,
          priority: r.priority,
          success: r.success,
          status: r.status,
          latencyMs: r.latencyMs,
          language: r.language,
          streamUrl: r.streamUrl,
          error: r.error,
        }));
      }
    } catch (e) {
      record(`diagnostic[${lang}]: 200 with provider results`, false, e.message);
    }
  }
  report.sections.diagnostics = diagnostics;

  // ── 3. Stream endpoint per language ──────────────────────────────────────
  const streams = {};
  for (const lang of ['sub', 'dub', 'hindi']) {
    try {
      const s = await getJson(`/api/provider/stream/16498/1?language=${lang}`);
      const b = s.body || {};
      const primary = (b.servers && b.servers[0]) || null;
      const allTagged = Array.isArray(b.servers) && b.servers.every((x) => !!x.audioLanguage);
      const primaryHonest = primary && primary.audioLanguage === lang;
      const checks = {
        status200: s.status === 200 && b.success === true,
        hasUrl: typeof b.url === 'string' && b.url.length > 0,
        iframeType: b.type === 'iframe',
        allServersTagged: allTagged,
        primaryLanguageMatches: !!primaryHonest,
      };
      const pass = Object.values(checks).every(Boolean);
      record(`stream[${lang}]: success + honest language tagging`, pass, JSON.stringify(checks));
      streams[lang] = {
        checks,
        url: b.url,
        type: b.type,
        primaryServer: primary ? { id: primary.id, audioLanguage: primary.audioLanguage } : null,
        serverCount: Array.isArray(b.servers) ? b.servers.length : 0,
      };
    } catch (e) {
      record(`stream[${lang}]: success + honest language tagging`, false, e.message);
      streams[lang] = { error: e.message };
    }
  }
  report.sections.streams = streams;

  // ── 4. Episode-switch sequence 1 -> 2 -> 3 -> 1 (sub) ────────────────────
  const seq = [];
  try {
    for (const ep of [1, 2, 3, 1]) {
      const s = await getJson(`/api/provider/stream/16498/${ep}?language=sub`);
      seq.push({ ep, ok: s.status === 200 && s.body && s.body.success === true, url: s.body ? s.body.url : null });
    }
    const allOk = seq.every((x) => x.ok && x.url);
    const distinct = new Set(seq.slice(0, 3).map((x) => x.url)).size === 3;
    const wrapAround = seq[3].url === seq[0].url;
    record('episode-switch 1→2→3→1: all resolve', allOk, seq.map((x) => `${x.ep}:${x.ok ? 'ok' : 'fail'}`).join(' '));
    record('episode-switch: episodes 1/2/3 have distinct URLs', distinct,
      `unique=${new Set(seq.slice(0, 3).map((x) => x.url)).size}`);
    record('episode-switch: returning to ep 1 reproduces the same URL', wrapAround);
    report.sections.episodeSwitch = { sequence: seq, distinct, wrapAround };
  } catch (e) {
    record('episode-switch 1→2→3→1: all resolve', false, e.message);
    report.sections.episodeSwitch = { error: e.message, sequence: seq };
  }

  // ── 5. Cache behaviour: repeat ep 1 ──────────────────────────────────────
  try {
    const s1 = await getJson('/api/provider/stream/16498/1?language=sub');
    const s2 = await getJson('/api/provider/stream/16498/1?language=sub');
    record('cache: repeat request returns identical resolution',
      s1.body && s2.body && s1.body.url === s2.body.url && s1.body.provider === s2.body.provider,
      `provider=${s2.body && s2.body.provider}`);
    report.sections.cache = { first: s1.body && s1.body.url, second: s2.body && s2.body.url };
  } catch (e) {
    record('cache: repeat request returns identical resolution', false, e.message);
  }

  // ── 6. Invalid episode number rejected ───────────────────────────────────
  try {
    const s = await getJson('/api/provider/stream/16498/notanumber?language=sub');
    const code = s.body && s.body.error && s.body.error.code;
    record('validation: non-numeric episode rejected with 400', s.status === 400 && code === 'INVALID_EPISODE_NUMBER',
      `status=${s.status} code=${code}`);
    report.sections.validation = { status: s.status, code };
  } catch (e) {
    record('validation: non-numeric episode rejected with 400', false, e.message);
  }

  // ── 7. Second anime for breadth (Demon Slayer, AniList 101922) ───────────
  try {
    const s = await getJson('/api/provider/stream/101922/1?language=sub');
    record('breadth: anime 101922 ep 1 sub resolves', s.status === 200 && s.body && s.body.success === true,
      s.body ? `url=${(s.body.url || '').substring(0, 60)}...` : `status=${s.status}`);
    report.sections.breadth = { animeId: '101922', url: s.body && s.body.url, provider: s.body && s.body.provider };
  } catch (e) {
    record('breadth: anime 101922 ep 1 sub resolves', false, e.message);
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  console.log(`\n===== ${passed}/${results.length} checks passed${failed ? `, ${failed} FAILED` : ' — ALL GREEN'} =====`);

  report.finishedAt = new Date().toISOString();
  report.summary = { total: results.length, passed, failed, checks: results };
  const out = path.join(__dirname, 'verification-report.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(`Report written to ${out}`);

  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('Fatal:', e);
  process.exit(2);
});

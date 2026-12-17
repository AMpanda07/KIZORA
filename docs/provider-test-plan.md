# KIZORA Provider Test Plan

**Date**: 2026-12-16  
**Version**: 1.0  
**Scope**: Automated + Manual verification for all streaming providers

---

## Test Philosophy

| Principle | Application |
|-----------|-------------|
| **Real sources only** | No mocking of external providers in integration tests |
| **Language explicit** | Test SUB, DUB, HINDI independently — no silent fallback |
| **Episode-aware** | Verify distinct URLs per episode, cache isolation |
| **Production parity** | Tests run against same code path as production |
| **Failure visibility** | Diagnostic route exposes per-provider failure reasons |

---

## Test Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    MANUAL VERIFICATION                       │
│  • Audio track verification (human ear)                      │
│  • Visual quality assessment                                 │
│  • Subtitle sync check                                       │
│  • Mobile browser testing                                    │
└────────────────────────────┬────────────────────────────────┘
                             │
┌────────────────────────────┴────────────────────────────────┐
│                  BROWSER AUTOMATION (Playwright)             │
│  • Episode switching (1→2→3→1)                               │
│  • Language switching (sub→dub→hindi→sub)                    │
│  • Server switching (manual + auto-fallback)                 │
│  • Iframe load / HLS playback verification                   │
│  • Stale-response guard (rapid episode changes)              │
└────────────────────────────┬────────────────────────────────┘
                             │
┌────────────────────────────┴────────────────────────────────┐
│                 API INTEGRATION TESTS (Node.js)              │
│  • Diagnostic route: all providers × 3 languages             │
│  • Stream resolution: success + honest language tagging      │
│  • Cache behavior: per-language isolation, invalidation      │
│  • Episode switching: distinct URLs, wrap-around             │
│  • Validation: blocklisted hosts rejected                    │
│  • HLS fallback: template validation, dead playlist rejection│
└────────────────────────────┬────────────────────────────────┘
                             │
┌────────────────────────────┴────────────────────────────────┐
│                    UNIT TESTS (Node.js)                      │
│  • BaseAdapter: cooldown, retry, health states               │
│  • ProviderManager: rotation, cache, diagnostic              │
│  • Individual adapters: search, getStream, error handling    │
│  • validateStreamSource: HLS/iframe probes                   │
│  • streamSources: HLS template validation                    │
└──────────────────────────────────────────────────────────────┘
```

---

## Current Automated Test Suite (31 Tests)

**Location**: `kizora-backend/tests/`

| File | Tests | Coverage |
|------|-------|----------|
| `providerManager.test.js` | 7 | Phase 1-3: rotation, diagnostic, cache |
| `streamOrchestration.test.js` | 7 | Phase 6-7: language tagging, cache invalidation |
| `runDiagnostic.test.js` | 5 | Phase 3: diagnostic behavior |
| `fetchStreamAdapter.test.js` | 4 | Phase 4: FetchStream adapter |
| `streamSources.test.js` | 8 | Phase 2,5: HLS/iframe validation, CDN fallback |

**Run Command**: `cd kizora-backend && npm test`

**Key Test Patterns**:
- Local HTTP test servers (no external network)
- `providerManager` singleton reset between tests
- Phase-based organization (matches implementation phases)

---

## Verification Harness (13 Checks)

**Script**: `kizora-backend/scripts/verify-production.js`  
**Output**: `kizora-backend/scripts/verification-report.json`

| # | Check | Pass Criteria |
|---|-------|---------------|
| 1 | Health endpoint | 200 OK, `{status: "ok"}` |
| 2 | Diagnostic SUB | 200, ≥1 provider success |
| 3 | Diagnostic DUB | 200, ≥1 provider success |
| 4 | Diagnostic HINDI | 200, ≥1 provider success |
| 5 | Stream SUB | 200, success, honest language tagging |
| 6 | Stream DUB | 200, success, honest language tagging |
| 7 | Stream HINDI | 200, success, honest language tagging |
| 8 | Episode switch 1→2→3→1 | All 4 resolve, distinct URLs |
| 9 | Episode distinct URLs | 3 unique URLs for eps 1,2,3 |
| 10 | Episode wrap-around | Ep 1 URL same on return |
| 11 | Cache repeat | Identical resolution on repeat |
| 12 | Validation rejection | Non-numeric episode → 400 |
| 13 | Breadth test | Different anime (101922) resolves |

**Run Command**: `cd kizora-backend && node scripts/verify-production.js`

---

## Provider-Specific Test Matrix

### EmbedAnimeAdapter (vidlink.pro) — PRIMARY

| Test Case | Language | Episode | Expected | Verification |
|-----------|----------|---------|----------|--------------|
| Basic resolution | SUB | 1 | ✅ ok | Diagnostic + Stream endpoint |
| Basic resolution | DUB | 1 | ✅ ok | Diagnostic + Stream endpoint |
| Basic resolution | HINDI | 1 | ✅ ok | Diagnostic + Stream endpoint |
| Episode switching | SUB | 1→2→3→1 | Distinct URLs | Verification harness #8-10 |
| Cache isolation | SUB vs DUB | 1 | Separate keys | `cache` section in report |
| Cache invalidation | SUB | 1 | Key removed | `invalidateStreamCache` test |
| Breadth | SUB | 1 | Different anime works | Verification harness #13 |
| 2embed fallback | SUB | 1 | Probe-gated | If vidlink blocked |
| vidsrc fallback | SUB | 1 | SSR probe | If vidlink + 2embed blocked |

**Manual Audio Verification** (not automated):
- [ ] Play Episode 1 SUB — confirm Japanese audio + English subs
- [ ] Play Episode 1 DUB — confirm English audio
- [ ] Play Episode 1 HINDI — confirm Hindi audio
- [ ] Check subtitle sync on all 3

---

### AnimeWorldAdapter — BROKEN (Upstream Dead)

| Test Case | Expected | Notes |
|-----------|----------|-------|
| Search AoT | `anime_not_found` or `invalid_stream` | Returns zephyrflick.top (blocklisted) |
| Any language | `invalid_stream` | Blocklist validation fails |

**Action**: Demote/remove — no fix possible without upstream change.

---

### AniwixiAdapter / FetchStreamAdapter / AnimeVerseAdapter — CATALOG GAP

| Test Case | Expected | Notes |
|-----------|----------|-------|
| Search AoT | `anime_not_found` | Incomplete catalogs |
| Any language | `anime_not_found` | — |

**Action**: Demote to lowest priority — keep for potential future coverage.

---

### NekosiaAdapter — WRONG CATEGORY

| Test Case | Expected | Notes |
|-----------|----------|-------|
| Search | `null` (graceful) | Image API only |
| getStream | `null` | Not a streaming provider |
| healthCheck | Connectivity only | — |

**Action**: Move to metadata service, remove from stream rotation.

---

### AnimeStreamingBoostAdapter — QUARANTINED

| Test Case | Expected |
|-----------|----------|
| All methods | `null` |
| healthCheck | `{status: 'disabled'}` |

**Action**: Remove from rotation entirely.

---

## Browser Automation Test Plan (Playwright)

### Setup
```bash
npm init playwright@latest
# Config: baseURL=http://localhost:5187 (Vite dev) or https://kizora-zeta.vercel.app
```

### Test Scenarios

#### 1. Episode Switching Flow
```javascript
// test/episode-switching.spec.js
test('Episode switch 1→2→3→1 with clean iframe management', async ({ page }) => {
  await page.goto('/watch/16498/1?language=sub');
  await expect(page.locator('iframe')).toBeAttached();
  
  const ep1Url = await page.locator('iframe').getAttribute('src');
  
  // Switch to Ep 2
  await page.click('[data-episode="2"]');
  await expect(page).toHaveURL(/\/watch\/16498\/2/);
  const ep2Url = await page.locator('iframe').getAttribute('src');
  expect(ep2Url).not.toBe(ep1Url);
  expect(ep2Url).toContain('/2/');
  
  // Switch to Ep 3
  await page.click('[data-episode="3"]');
  const ep3Url = await page.locator('iframe').getAttribute('src');
  expect(ep3Url).not.toBe(ep2Url);
  expect(ep3Url).toContain('/3/');
  
  // Return to Ep 1
  await page.click('[data-episode="1"]');
  const ep1ReturnUrl = await page.locator('iframe').getAttribute('src');
  expect(ep1ReturnUrl).toBe(ep1Url);
  
  // Verify no duplicate iframes
  const iframeCount = await page.locator('iframe').count();
  expect(iframeCount).toBe(1);
});
```

#### 2. Language Switching Flow
```javascript
test('Language switch sub→dub→hindi→sub triggers re-fetch', async ({ page }) => {
  await page.goto('/watch/16498/1?language=sub');
  const subUrl = await page.locator('iframe').getAttribute('src');
  expect(subUrl).toContain('/sub');
  
  // Switch to DUB
  await page.selectOption('select[aria-label="Audio"]', 'dub');
  await page.waitForResponse('/api/provider/stream/16498/1?language=dub');
  const dubUrl = await page.locator('iframe').getAttribute('src');
  expect(dubUrl).toContain('/dub');
  expect(dubUrl).not.toBe(subUrl);
  
  // Switch to HINDI
  await page.selectOption('select[aria-label="Audio"]', 'hindi');
  await page.waitForResponse('/api/provider/stream/16498/1?language=hindi');
  const hindiUrl = await page.locator('iframe').getAttribute('src');
  expect(hindiUrl).toContain('/hindi');
  
  // Return to SUB
  await page.selectOption('select[aria-label="Audio"]', 'sub');
  const subReturnUrl = await page.locator('iframe').getAttribute('src');
  expect(subReturnUrl).toBe(subUrl);
});
```

#### 3. Server Switching & Auto-Fallback
```javascript
test('Manual server switch disables auto-fallback', async ({ page }) => {
  await page.goto('/watch/16498/1?language=sub');
  
  // Click second server pill
  await page.click('.server-pill:nth-child(2)');
  await expect(page.locator('.server-pill.active')).toContainText('2Embed');
  
  // Simulate error on current server (inject script)
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('test-stream-error'));
  });
  
  // Should NOT auto-fallback (manualSelectionRef = true)
  await page.waitForTimeout(2000);
  expect(page.locator('.server-pill.active')).toContainText('2Embed');
});

test('Auto-fallback triggers on error when no manual selection', async ({ page }) => {
  await page.goto('/watch/16498/1?language=sub');
  
  // Simulate error WITHOUT manual server selection
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('test-stream-error'));
  });
  
  // Should auto-fallback to next compatible server
  await page.waitForResponse('/api/provider/stream/16498/1?language=sub');
  // Verify URL changed
});
```

#### 4. Iframe Watchdog (12s Stall Detection)
```javascript
test('Iframe stall triggers auto-fallback after 12s', async ({ page }) => {
  // Navigate to a known-slow or blocked embed
  await page.goto('/watch/16498/1?language=sub&server=2embed');
  
  // Wait for watchdog (12s + buffer)
  await page.waitForTimeout(15000);
  
  // Should have auto-fallbacked
  // Verify playerError shows fallback message
  await expect(page.locator('.player-error')).toBeVisible();
});
```

#### 5. Stale-Response Guard (Rapid Episode Changes)
```javascript
test('Rapid episode changes do not cause stale responses', async ({ page }) => {
  await page.goto('/watch/16498/1?language=sub');
  
  // Rapidly click episodes 1→2→3→1→2
  await page.click('[data-episode="2"]');
  await page.click('[data-episode="3"]');
  await page.click('[data-episode="1"]');
  await page.click('[data-episode="2"]');
  
  // Wait for final fetch to complete
  await page.waitForResponse('/api/provider/stream/16498/2?language=sub');
  
  // Final URL should be Episode 2
  const finalUrl = await page.locator('iframe').getAttribute('src');
  expect(finalUrl).toContain('/2/');
});
```

---

## Manual Verification Checklist

### Per Release (Pre-Deploy)

| Check | Method | Pass Criteria |
|-------|--------|---------------|
| Attack on Titan Ep 1 SUB | Browser manual | Video plays, Japanese audio, English subs |
| Attack on Titan Ep 1 DUB | Browser manual | Video plays, English audio |
| Attack on Titan Ep 1 HINDI | Browser manual | Video plays, Hindi audio |
| Episode switch 1→2→3→1 | Browser manual | Clean transitions, no duplicate iframes |
| Language switch sub→dub→hindi | Browser manual | Re-fetch triggers, correct audio |
| Server switch (manual) | Browser manual | Pinned server, no auto-fallback |
| Auto-fallback on error | Browser manual (inject error) | Hops to next compatible server |
| Mobile Safari (iOS) | Device test | HLS native playback works |
| Mobile Chrome (Android) | Device test | iframe/HLS works |
| Theater mode toggle | Browser manual | Layout changes, episodes move |
| Lights out toggle | Browser manual | Background darkens |
| Subtitle toggle | Browser manual | CC on/off works |
| Retry button | Browser manual (kill stream) | Re-fetches, recovers |

### Per Provider Addition

| Check | Method |
|-------|--------|
| Adapter unit tests pass | `npm test` |
| Diagnostic route returns results | `GET /api/provider/test/16498/1?language=sub` |
| Stream endpoint resolves | `GET /api/provider/stream/16498/1?language=sub` |
| Language tagging honest | Response `servers[].audioLanguage` matches reality |
| Cache isolation per language | SUB/DUB/HINDI separate keys |
| Episode switching works | 1→2→3 distinct URLs |
| Blocklist respected | Dead hosts rejected |
| Health check reports status | `GET /api/provider/health` |

---

## CI/CD Integration

### GitHub Actions Workflow (Proposed)

```yaml
# .github/workflows/provider-tests.yml
name: Provider Tests

on:
  push:
    branches: [main]
  pull_request:
  schedule:
    - cron: '0 3 * * *'  # Nightly catalog health

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: cd kizora-backend && npm ci && npm test

  verification-harness:
    runs-on: ubuntu-latest
    needs: unit-tests
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: cd kizora-backend && npm ci
      - run: cd kizora-backend && npm run start:backend &
      - run: sleep 10
      - run: cd kizora-backend && node scripts/verify-production.js

  browser-tests:
    runs-on: ubuntu-latest
    needs: verification-harness
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: cd kizora-frontend && npm ci
      - run: npx playwright install --with-deps chromium
      - run: cd kizora-frontend && npm run build && npm run preview &
      - run: sleep 10
      - run: cd kizora-frontend && npx playwright test

  catalog-health:
    if: github.event_name == 'schedule'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: cd kizora-backend && npm ci
      - run: cd kizora-backend && node scripts/catalog-health-check.js
      - uses: slackapi/slack-github-action@v1.23.0
        if: failure()
        with: { channel: '#alerts', text: 'Catalog health check failed' }
```

---

## Test Data Management

### Reference Anime IDs (Stable for Testing)

| Anime | AniList ID | MAL ID | Episodes | Notes |
|-------|------------|--------|----------|-------|
| Attack on Titan | 16498 | 16498 | 87 | **Primary test title** — all 3 languages |
| One Piece | 21 | 21 | 1000+ | Long-running, SUB only |
| Jujutsu Kaisen | 128728 | 40748 | 24 | Modern, popular |
| Demon Slayer | 101922 | 38000 | 26 | **Breadth test title** |
| Spy × Family | 141883 | 46282 | 25 | Recent, multi-season |

### Test Episodes
- **Episode 1**: Always available, standard test
- **Episode 2**: Verifies distinct URL
- **Episode 3**: Verifies 3+ distinct URLs
- **Episode 999**: Tests validation (should 404 or return gracefully)

---

## Failure Classification

| Category | Diagnostic Status | Action |
|----------|-------------------|--------|
| **Provider Dead** | All languages `anime_not_found` | Demote/remove |
| **Upstream Broken** | Returns URL but `invalid_stream` | Blocklist host, demote provider |
| **Catalog Gap** | `anime_not_found` for specific titles | Keep at low priority |
| **Language Missing** | SUB works, DUB/HINDI `no_stream` | Document limitation |
| **Intermittent** | Flaky success/failure | Increase cooldown, add retries |
| **Bot-Walled** | Works in browser, fails server probe | Probe-gate (like vidsrc/2embed) |

---

## Reporting

### Automated Reports

| Report | Frequency | Output |
|--------|-----------|--------|
| Unit test results | Every commit | GitHub Actions log |
| Verification harness | Every commit + nightly | `verification-report.json` |
| Browser test results | Every commit + PR | Playwright HTML report |
| Catalog health | Nightly | JSON + Slack alert on failure |

### Manual Test Report Template

```
## Manual Verification Report - YYYY-MM-DD

**Tester**: @username
**Environment**: [Local / Vercel Preview / Production]
**Commit**: abc1234

### Core Functionality
- [ ] AoT Ep 1 SUB — PASS/FAIL — Notes: _____
- [ ] AoT Ep 1 DUB — PASS/FAIL — Notes: _____
- [ ] AoT Ep 1 HINDI — PASS/FAIL — Notes: _____
- [ ] Episode switch 1→2→3→1 — PASS/FAIL — Notes: _____
- [ ] Language switch sub→dub→hindi — PASS/FAIL — Notes: _____
- [ ] Server switch manual — PASS/FAIL — Notes: _____
- [ ] Auto-fallback — PASS/FAIL — Notes: _____

### Cross-Browser
- [ ] Chrome Desktop — PASS/FAIL
- [ ] Firefox Desktop — PASS/FAIL
- [ ] Safari Desktop — PASS/FAIL
- [ ] Chrome Android — PASS/FAIL
- [ ] Safari iOS — PASS/FAIL

### Issues Found
1. **Issue**: _____
   **Severity**: Critical/High/Medium/Low
   **Steps**: _____
   **Expected**: _____
   **Actual**: _____

### Sign-off
☐ All critical tests pass
☐ No regressions from previous release
☐ Ready for deployment
```

---

## Test Environment Setup

### Local Development
```bash
# Terminal 1: Backend
cd kizora-backend && npm run dev
# → http://localhost:5000

# Terminal 2: Frontend
cd kizora-frontend && npm run dev
# → http://localhost:5187 (or next available port)

# Terminal 3: Tests
cd kizora-backend && npm test
cd kizora-backend && node scripts/verify-production.js
```

### Staging (Vercel Preview)
- Every PR gets preview deployment
- Backend: Render preview service (or local tunnel via ngrok)
- Run browser tests against preview URL

### Production
- Backend: `https://kizora-9eku.onrender.com`
- Frontend: `https://kizora-zeta.vercel.app`
- **Diagnostic route disabled** (`NODE_ENV=production`)

---

## Metrics Collection (Future)

| Metric | Source | Target |
|--------|--------|--------|
| Stream resolution success rate | Backend logs | >99% |
| Provider latency p50/p95/p99 | Diagnostic route | <8s p95 |
| Cache hit rate | ProviderManager stats | >80% |
| Episode switch success | Frontend telemetry | 100% |
| Auto-fallback rate | Frontend telemetry | <5% |
| Manual server switch rate | Frontend telemetry | Track |
| Language distribution | Backend logs | Track |

---

## Appendix: Running All Tests Locally

```bash
# 1. Start backend
cd kizora-backend
npm run dev &
BACKEND_PID=$!

# 2. Start frontend
cd ../kizora-frontend
npm run dev &
FRONTEND_PID=$!

# 3. Wait for servers
sleep 10

# 4. Run backend unit tests
cd ../kizora-backend
npm test

# 5. Run verification harness
node scripts/verify-production.js

# 6. Run browser tests (if Playwright configured)
cd ../kizora-frontend
npx playwright test

# 7. Cleanup
kill $BACKEND_PID $FRONTEND_PID
```

---

## Sign-off Requirements for Release

- [ ] All 31 unit tests pass
- [ ] All 13 verification harness checks pass
- [ ] All Playwright browser tests pass
- [ ] Manual verification checklist complete (core 5 items)
- [ ] No critical issues open
- [ ] Documentation updated (api-contract.md, provider-comparison.md)
- [ ] Deployed to staging and smoke tested
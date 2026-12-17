# KIZORA Implementation Plan

**Date**: 2026-12-17
**Status**: Phases 1-9 Complete — Production Ready; Phase 10 (Simplified Language) In Progress
**Next**: Provider Rotation Cleanup, Orchestrator Enhancement, Episode Resolution Hardening

---

## Completed Phases (1-9) — Summary

| Phase | Focus | Status | Key Deliverable |
|-------|-------|--------|-----------------|
| 1 | Provider Rotation & DirectCdnAdapter Removal | ✅ Done | 7 active providers, DirectCdnAdapter quarantined |
| 2 | Stream Validation (HLS/iframe) | ✅ Done | `validateStreamSource()` with probe servers |
| 3 | Diagnostic Route & Provider Health | ✅ Done | `/api/provider/test/:animeId/:ep` (dev-only) |
| 4 | FetchStreamAdapter Language Handling | ✅ Done | Honest sub-only tagging |
| 5 | HLS CDN Fallback (`streamSources.js`) | ✅ Done | Template-based with placeholder validation |
| 6 | Language-Aware Server Tagging & Cache | ✅ Done | Per-language cache keys, `audioLanguage` field |
| 7 | Cache Invalidation & Stale-Response Guard | ✅ Done | `invalidateStreamCache()`, validation before cache |
| 8 | Episode Switching & Frontend Guards | ✅ Done | 1→2→3→1 verified, cleanup, watchdog, stale guards |
| 9 | Deployment Config & Verification Harness | ✅ Done | Vercel/Render configs, 13-check `verify-production.js` |

**Test Results**: 31/31 backend tests pass, 13/13 verification checks pass.

---

## Current Architecture State

```
Working Provider Chain (Priority Order — Stream Resolution):
1. vidlink.pro (EmbedAnime)     → VERIFIED       → SUB + DUB + HINDI  ✅ PRIMARY
2. 2embed.cc (EmbedAnime)       → PARTIALLY VER. → SUB only           ✅ Probe-gated fallback
3. vidsrc.buzz (EmbedAnime)     → PARTIALLY VER. → SUB only           ✅ Probe-gated fallback

Demoted / Removed from Active Stream Resolution:
4. AnimeWorldAdapter            → UNVERIFIED     → Priority 6
5. AniwixiAdapter               → UNVERIFIED     → Priority 7
6. FetchStreamAdapter           → UNVERIFIED     → Priority 8
7. AnimeWorldIndiaAdapter       → UNAVAILABLE    → REMOVED (not configured)
8. NekosiaAdapter               → DEPRECATED     → Priority 9 (metadata only)
9. AnimeStreamingBoostAdapter   → DEPRECATED     → REMOVED from rotation
10. AnimeVerseAdapter           → UNVERIFIED     → Priority 10
```

**Effective Working Providers for Streams**: 3 (vidlink, 2embed, vidsrc) — all via single EmbedAnimeAdapter
**Metadata Providers**: Nekosia (images), AnimeVerse (TMDb metadata overlay)

---

## Immediate Actions (Current Sprint)

### 1. Provider Rotation Cleanup
**File**: `kizora-backend/src/providers/ProviderManager.js`

**Changes**:
- Remove `AnimeStreamingBoostAdapter` import and registration
- Remove `AnimeWorldIndiaAdapter` import and registration (not configured)
- Demote `AnimeWorldAdapter`, `AniwixiAdapter`, `FetchStreamAdapter`, `AnimeVerseAdapter` to P6+ (after Nekosia)
- Move `NekosiaAdapter` to metadata-only service (remove from stream resolution)

**Code Impact**: ~30 lines in ProviderManager.js

**Verification**: Run diagnostic — only vidlink, 2embed, vidsrc (P1-3) should remain active for streams; Nekosia at P9 for metadata only.

---

### 2. Simplified Language Handling (Phase 10)
**Files**: `kizora-backend/src/providers/ProviderManager.js`, `kizora-backend/src/providers/adapters/EmbedAnimeAdapter.js`, `kizora-backend/src/providers/adapters/*.js`

**Goal**: Remove strict audio-language routing; SUB/DUB both acceptable; no language-based provider filtering.

**Changes**:
1. **ProviderManager.resolveStream()**: Remove language-based provider filtering. All STREAM_PROVIDER adapters tried regardless of requested language.
2. **Server contract**: Default `audioLanguage: 'unknown'` (not `'sub'`). Provider sets `'sub'`, `'dub'`, `'hindi'` only when known.
3. **EmbedAnimeAdapter**: 
   - vidlink.pro: sets `audioLanguage` per URL suffix (`sub`/`dub`/`hindi`)
   - 2embed.cc, vidsrc.buzz: set `audioLanguage: 'sub'` (known sub-only)
   - Never fabricate language for unknown providers
4. **All other adapters**: Return `audioLanguage: 'unknown'` if stream resolved (honest about capability)

**Verification**: Diagnostic route returns `audioLanguage: 'unknown'` for UNVERIFIED providers; vidlink returns correct language tags.

---

### 3. Service Worker Cache Fix
**File**: `kizora-frontend/public/sw.js`

**Problem**: `/api/provider/stream/...` responses cached indefinitely (no TTL). Stale URLs served after provider rotation.

**Fix Options** (pick one):
- **A. Version bump**: Change `API_CACHE = 'kizora-api-v3'` on each deploy
- **B. No-cache header**: Backend sets `Cache-Control: no-cache` on `/stream` endpoints (already verified in Phase 9)
- **C. Exclude stream**: SW skips caching `/api/provider/stream/` paths

**Status**: Option B implemented in Phase 9 — no-cache headers verified on all 5 stream controller response paths via `no-cache-headers.test.js`.

---

### 4. External Monitoring for vidlink.pro
**Critical**: vidlink.pro is **sole source for DUB/HINDI**. No automated monitoring exists.

**Action**: Set up uptime checks (cron-job.org, UptimeRobot, or Render cron):
- `GET https://vidlink.pro/anime/16498/1/sub` (expect 200, HTML)
- `GET https://vidlink.pro/anime/16498/1/dub` (expect 200, HTML)
- `GET https://vidlink.pro/anime/16498/1/hindi` (expect 200, HTML)
- Alert on 3 consecutive failures

**Frequency**: Every 5 minutes

---

### 4. Remove Hardcoded TMDB API Key
**File**: `kizora-backend/src/providers/adapters/AnimeVerseAdapter.js` line 20

```javascript
const TMDB_API_KEY = 'eef0f9c16ca61d6c843e7d43ddc5e1d8'; // REMOVE
```

**Action**: Move to env var `TMDB_API_KEY` or remove adapter entirely (demoted).

---

## Short-Term (Next 2-3 Sprints)

### 5. Provider Health Dashboard
**New Endpoint**: `GET /api/provider/health/detailed`

**Response**:
```json
{
  "providers": [
    {
      "name": "embeds",
      "priority": 1,
      "status": "HEALTHY",
      "lastSuccess": "2026-12-16T20:10:00Z",
      "consecutiveFailures": 0,
      "avgLatencyMs": 8000,
      "languages": { "sub": 0.99, "dub": 0.95, "hindi": 0.95 }
    }
  ],
  "overall": "HEALTHY"
}
```

**Features**:
- Per-language success rates (rolling 24h)
- Cooldown status
- Cache hit/miss ratios
- Frontend dashboard page (optional)

---

### 6. Automated Catalog Testing
**Job**: Nightly cron (GitHub Actions / Render cron / Vercel cron)

**Scope**: Test top 50 anime (by AniList popularity) × 3 languages × Episode 1

**Output**: JSON report → alert if any language success rate < 90% for vidlink.pro

**Implementation**:
```javascript
// scripts/catalog-health-check.js
const TEST_ANIME = [16498, 21, 9253, ...]; // Top 50 AniList IDs
const LANGUAGES = ['sub', 'dub', 'hindi'];

for (const animeId of TEST_ANIME) {
  for (const lang of LANGUAGES) {
    const result = await providerManager.runDiagnostic(animeId, 1, { title: '' }, lang);
    const working = result.results.find(r => r.provider === 'embeds' && r.success);
    // Record success/failure
  }
}
```

---

### 7. HLS CDN Fallback Configuration
**Current**: `FALLBACK_HLS_TEMPLATE` not configured.

**Action**: Provision HLS CDN (Bunny.net, Mux, Cloudflare Stream, or self-hosted) and configure:

```bash
# Render/Backend env var
FALLBACK_HLS_TEMPLATE=https://cdn.example.com/anilist/{animeId}/{episode}.m3u8
```

**Validation**: `verify-production.js` already tests template validity (checks `{animeId}` and `{episode}` placeholders).

---

### 8. Rate Limiting
**Endpoints to Protect**:
- `GET /api/provider/stream/:animeId/:ep` — 60 req/min per IP
- `GET /api/provider/test/:animeId/:ep` — 10 req/min per IP (dev only)

**Implementation**: `express-rate-limit` middleware

```javascript
const streamLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  keyGenerator: (req) => req.ip,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } }
});
app.use('/api/provider/stream', streamLimiter);
```

---

---

## Short-Term (Next Sprint) — Orchestrator & Resolution Hardening

### 5. Provider Orchestrator Enhancement
**File**: `kizora-backend/src/providers/ProviderManager.js`

**Changes**:
1. **Bounded Concurrency**: `MAX_CONCURRENT = 3` providers probed in parallel
2. **Provider-Specific Timeouts**: Config per adapter (search, stream, validation)
3. **Enhanced Health States**: `HEALTHY` | `DEGRADED` | `COOLDOWN` | `DISABLED`
4. **Per-Language Success Rates**: Rolling 24h window tracked in health
5. **Parallel Probe Phase**: First 3 providers in parallel; on first valid → return; else sequential fallback
6. **Deduplication Scope**: In-flight promises only (not cached results)

**Configuration**:
```javascript
const ORCHESTRATOR_CONFIG = {
  maxConcurrent: 3,
  providerTimeouts: {
    embeds: { search: 8000, stream: 15000, validation: 8000 },
    animeworld: { search: 5000, stream: 8000, validation: 5000 },
    aniwixi: { search: 5000, stream: 8000, validation: 5000 },
    'fetch-stream': { search: 5000, stream: 8000, validation: 5000 },
    animeverse: { search: 5000, stream: 8000, validation: 5000 },
  },
  healthCooldownMs: 2 * 60 * 1000,
  degradedThreshold: 3, // consecutive failures
};
```

**Verification**: Diagnostic shows parallel probe latency < sequential sum; health endpoint shows per-language rates.

---

### 6. Episode Resolution Hardening
**Files**: `kizora-backend/src/providers/ProviderManager.js`, `kizora-backend/src/providers/adapters/*.js`

**Changes**:
1. **Alt-Title Search Ordering**: `title` → `japaneseTitle` → `synonyms[]` (stop on first match)
2. **Episode Number Verification**: Provider returns episode list; match by `episodeNumber` not array index
3. **Reject Ambiguous Mappings**: Multiple candidates with similar scores → `ANIME_NOT_FOUND`
4. **Specials/OVAs/Movies**: Separate type handling; not in regular episode list
5. **Multiple Seasons**: Each season = separate AniList entry; resolve independently

**Verification**: Unit tests for mapping edge cases (alt titles, offset numbering, specials, ambiguous rejection).

---

### 7. Stream Validation & Reliability Enhancement
**Files**: `kizora-backend/src/providers/ProviderManager.js`, `kizora-backend/src/providers/embedBlocklist.js`

**Changes**:
1. **HLS Manifest Validation**: Full `#EXTM3U` + at least one segment (`#EXTINF:`)
2. **DASH Manifest Validation**: XML parse + `Period`/`AdaptationSet` presence
3. **Expired URL Detection**: Parse query params for `expires`, `token`, `signature`; adjust cache TTL
4. **Retry Limits with Backoff**: Max 1 transient retry (already); exponential backoff for validation
5. **Blocklist Expansion**: Add `DEAD_EMBED_HOSTS` env var parsing; dynamic reload

**Verification**: `stream-validation.test.js` covers HLS, DASH, iframe error markers, expired URLs, blocklist.

---

## Medium-Term (Next Quarter)

### 9. Redis Cache for Multi-Instance Scaling
**Current**: In-memory `Map` in ProviderManager (lost on restart, not shared).

**Migration**: Replace `cache Map` with Redis (Upstash, Railway, or self-hosted).

**Cache Key Schema** (unchanged): `stream:{animeId}:{ep}:{lang}:{quality}`

**TTL**: 1 hour (configurable)

**Benefits**:
- Survives deploy/restart
- Shared across multiple Render instances
- TTL-based eviction

---

### 10. Structured Logging & Metrics
**Current**: Console.log with prefixes.

**Upgrade**: Pino or Winston + OpenTelemetry

**Key Metrics**:
- Stream resolution latency (p50, p95, p99)
- Provider success/failure rates
- Cache hit/miss
- HLS fallback trigger rate
- Episode switch frequency

**Export**: Prometheus `/metrics` endpoint or Datadog/New Relic

---

### 11. Multi-CDN Strategy for vidlink.pro
**Risk**: Single embed provider for dub/hindi.

**Options**:
- **A**: Discover/integrate alternative dub/hindi sources
- **B**: Negotiate direct HLS access with content owners
- **C**: Build proxy/origin shield for vidlink.pro (reduce bot-wall hits)

**Research Task**: Identify 2+ alternative dub/hindi embed sources.

---

### 12. Provider Onboarding Checklist
**Standardize** new adapter integration:

```
[ ] Adapter extends BaseAdapter
[ ] Implements: searchAnime, getAnimeInfo, getEpisodes, getStream, healthCheck
[ ] Accepts `language` param in getStream()
[ ] Returns `audioLanguage` on server objects
[ ] Handles dub/hindi honestly (sub-only if not supported)
[ ] Unit tests: success, anime_not_found, invalid_stream, error
[ ] Added to ProviderManager with priority
[ ] Documented in provider-comparison.md
[ ] Load tested (100 req) — no memory leaks
[ ] Monitored in health dashboard
```

---

## Long-Term (6+ Months)

### 13. Legal Licensing Exploration
**Goal**: Reduce embed-scraping dependency.

**Paths**:
- Direct licensing with distributors (Crunchyroll, Muse, etc.)
- Revenue-share embed partnerships
- User-uploaded content (YouTube-style) — high moderation cost

**Trigger**: When user base justifies licensing costs.

---

### 14. Native Mobile Apps
**Current**: PWA (Service Worker, manifest.json)

**Native**: React Native / Expo or Flutter

**Shared**: Backend API unchanged. Frontend logic portable.

---

### 15. Real-Time Features
- **Watch Party**: Synchronized playback (WebRTC/WebSocket)
- **Live Chat**: Overlay on episodes
- **Notifications**: New episode alerts

**Infrastructure**: Socket.io or Ably/Pusher on Render.

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| vidlink.pro blocks datacenter IPs | High | Critical (dub/hindi down) | Monitoring + alerting + HLS fallback config |
| vidlink.pro changes URL structure | Medium | High | Defensive parsing, quick adapter fix |
| AnimeWorld/upstream embed host dies | High (already happened) | Low (not primary) | Demoted, blocklisted |
| SW serves stale stream URLs | Medium | Medium | Cache-Control: no-cache on /stream |
| Render cold start > 12s | Low | Medium | Frontend 3×12s retry (current) |
| MongoDB connection leaks | None | None | DB removed, stateless |
| Hardcoded TMDB key exposed | Low | Medium | Move to env var / remove adapter |
| No rate limiting → abuse | Medium | Medium | Add express-rate-limit |

---

## Definition of Done (Per Task)

- [ ] Code implemented
- [ ] Unit tests added/updated (target: 100% new code coverage)
- [ ] `npm test` passes (31+ tests)
- [ ] `verify-production.js` passes (13+ checks)
- [ ] Documentation updated (api-contract.md, provider-comparison.md)
- [ ] Deployed to staging (Render preview / Vercel preview)
- [ ] Smoke tested in browser (episode switch, language switch, server switch)
- [ ] Merged to main

---

## Sprint Planning Template

| Sprint | Theme | Tasks | Owner |
|--------|-------|-------|-------|
| 1 | Cleanup & Language Simplification | Provider rotation cleanup, Simplified language handling (Phase 10), TMDB key removal, monitoring setup | |
| 2 | Orchestrator & Resolution | Bounded concurrency, provider timeouts, health states, episode resolution hardening | |
| 3 | Validation & Reliability | HLS/DASH manifest validation, expired URL handling, retry/backoff, blocklist expansion | |
| 4 | Observability | Health dashboard, catalog health check, structured logging | |
| 5 | Reliability | Rate limiting, HLS CDN config, Redis cache (if scaling) | |
| 6 | Growth | Provider onboarding, multi-CDN research, mobile PWA polish | |

---

## Rollback Procedures

| Component | Rollback Trigger | Procedure |
|-----------|------------------|-----------|
| Provider rotation change | vidlink.pro breaks | `git revert` ProviderManager.js; redeploy |
| SW cache fix | Frontend breaks | Revert `sw.js`; bump version `kizora-api-v4` |
| Rate limiting | False positives | Disable middleware; tune limits |
| HLS fallback config | Template invalid | Remove `FALLBACK_HLS_TEMPLATE` env var |

---

## Success Metrics (KPIs)

| Metric | Current | Target (3 months) |
|--------|---------|-------------------|
| Stream resolution success rate | ~95% (vidlink only) | >99% (with HLS fallback) |
| Dub/Hindi availability | 100% dependent on vidlink | >95% (vidlink) + backup |
| p95 stream resolution latency | ~12s | <8s (with parallel probes) |
| Cache hit rate | N/A (no metrics) | >80% |
| Episode switch success | 100% (tested) | 100% |
| Provider diagnostic coverage | 1 anime × 3 langs | 50 anime × 3 langs nightly |

---

## Appendix: File Change Checklist (Current Sprint — Cleanup + Language)

```
kizora-backend/src/providers/ProviderManager.js        # Remove Boost/India; demote P4-7; language filtering removal
kizora-backend/src/providers/adapters/AnimeVerseAdapter.js  # Remove hardcoded TMDB key
kizora-backend/src/providers/adapters/EmbedAnimeAdapter.js  # audioLanguage per host (sub/dub/hindi/unknown)
kizora-backend/src/providers/adapters/*.js               # All adapters: default audioLanguage: 'unknown'
kizora-backend/tests/*.test.js                           # New tests: mapping, failover, validation, cache, switching, concurrency
docs/streaming-architecture.md                          # NEW - this architecture doc
docs/provider-research.md                               # Updated with levels + candidate verdicts
docs/provider-comparison.md                             # Updated matrix + simplified language
docs/implementation-plan.md                             # Updated phases
```
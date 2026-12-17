# KIZORA Streaming Architecture

**Date**: 2026-12-17  
**Status**: Design Document — Implementation In Progress

---

## 1. Overview

KIZORA's streaming architecture resolves anime episode streams from multiple providers, validates them, and presents a consistent API contract to the frontend. The system prioritizes **reliability** and **correctness** over breadth: a single working provider (vidlink.pro via EmbedAnimeAdapter) currently serves all three languages (SUB, DUB, HINDI) for verified titles.

### Design Goals

| Goal | Implementation |
|------|----------------|
| **Correct episode resolution** | Alt-title mapping, numbering discrepancies, specials/OVAs/movies handled; ambiguous mappings rejected |
| **Provider isolation** | Bounded concurrency, provider-specific timeouts, deduplication, partial failure handling |
| **Format support** | iframe, HLS, DASH, MP4 with explicit types; HLS manifest validation; embedding restrictions respected |
| **Episode/player isolation** | One active player, cleanup old instances, cancel pending requests, no stale responses |
| **Source reliability** | Failure isolation, validation, timeouts, expired URL handling, retry limits, health tracking, error normalization |
| **Caching** | Keys: animeId + episode + providerId + season/mapping; appropriate TTLs; signed/expiring URL handling |
| **Consistent API** | `servers[]` with `providerId`, `type`, `url`, `audioLanguage` |
| **Simplified language** | SUB/DUB both acceptable; no language-based provider filtering; retain metadata; never fabricate |

---

## 2. Provider Classification

### Verification Levels

| Level | Definition | Action |
|-------|------------|--------|
| **VERIFIED** | Resolves streams, passes validation, plays in browser, audio verified | Active in rotation |
| **PARTIALLY VERIFIED** | Resolves streams, passes validation, browser playback unconfirmed | Probe-gated fallback |
| **UNVERIFIED** | Returns URLs but fails validation or catalog gaps | Demoted/removed |
| **UNAVAILABLE** | No API access, credentials missing, endpoint dead | Removed from rotation |
| **DEPRECATED** | Intentionally disabled, wrong category, legal risk | Removed from rotation |

### Current Provider Status (as of 2026-12-16)

| Provider | Adapter | Level | Languages | Notes |
|----------|---------|-------|-----------|-------|
| **vidlink.pro** | EmbedAnimeAdapter | **VERIFIED** | SUB + DUB + HINDI | Primary; URL suffix encodes language |
| **2embed.cc** | EmbedAnimeAdapter | **PARTIALLY VERIFIED** | SUB only | Probe-gated (inner-player check) |
| **vidsrc.buzz** | EmbedAnimeAdapter | **PARTIALLY VERIFIED** | SUB only | Probe-gated (SSR metadata) |
| AnimeWorld | AnimeWorldAdapter | **UNVERIFIED** | SUB only | Upstream host dead (zephyrflick.top) |
| Aniwixi | AniwixiAdapter | **UNVERIFIED** | SUB only | Catalog gap (WordPress DB incomplete) |
| FetchStream | FetchStreamAdapter | **UNVERIFIED** | SUB only | Catalog gap (AnimeSalt/ToonStream) |
| AnimeWorldIndia | AnimeWorldIndiaAdapter | **UNAVAILABLE** | — | Not configured |
| Nekosia | NekosiaAdapter | **DEPRECATED** | None | Image API only — move to metadata service |
| AnimeStreamingBoost | AnimeStreamingBoostAdapter | **DEPRECATED** | None | Quarantined — untrusted backend |
| AnimeVerse | AnimeVerseAdapter | **UNVERIFIED** | SUB only | Static site; TMDb mapping gaps |

**Effective Active Providers**: 3 (vidlink, 2embed, vidsrc) — all via single EmbedAnimeAdapter

---

## 3. Provider Orchestrator Design

### 3.1 Core Responsibilities

```typescript
interface ProviderOrchestrator {
  // Bounded concurrency: max N providers in flight simultaneously
  // Provider-specific timeouts per capability
  // In-flight request deduplication (same anime+ep+lang)
  // Partial failure: continue to next provider on error
  // Priority ordering with health-state awareness
  // Multiple server options per provider (EmbedAnime returns 3)
}
```

### 3.2 Concurrency Model

```
┌─────────────────────────────────────────────────────────┐
│                    resolveStream()                       │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  1. Cache Check (stream:{animeId}:{ep}:{lang}:{qual})  │
│     TTL: 10 min — return immediately if hit            │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  2. Deduplication Key: episode:{animeId}:{ep}:{lang}   │
│     Return existing promise if in-flight               │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  3. Provider Selection & Ordering                       │
│     - Filter: hasCapability('STREAM_PROVIDER')         │
│     - Sort: priority + health (cooldown-aware)         │
│     - Limit: MAX_CONCURRENT = 3                        │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  4. Parallel Probe Phase (bounded concurrency)         │
│     For each provider (up to MAX_CONCURRENT):          │
│       a. Resolve provider anime ID (cached 24h)        │
│       b. getStream() with provider-specific timeout    │
│       c. validateStreamSource() async                  │
│       d. On first VALID result → CACHE + RETURN        │
│       e. On failure → record, continue                 │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  5. Fallback: Sequential if parallel yields nothing    │
│     (rare — only if all parallel probes fail)          │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│  6. Failure: ALL_PROVIDERS_FAILED with attempted[]     │
└─────────────────────────────────────────────────────────┘
```

### 3.3 Provider-Specific Timeouts

| Provider | Search Timeout | Stream Timeout | Validation Timeout | Max Retries |
|----------|----------------|----------------|-------------------|-------------|
| EmbedAnime (vidlink) | 8s | 15s | 8s (HLS) / 6s (iframe) | 1 transient |
| EmbedAnime (2embed) | 8s | 12s | 6s (iframe probe) | 1 transient |
| EmbedAnime (vidsrc) | 8s | 10s | 8s (SSR + HLS) | 1 transient |
| Others (demoted) | 5s | 8s | 5s | 0 |

### 3.4 Health State Machine

```
HEALTHY ──(3 consecutive failures)──▶ DEGRADED ──(cooldown 2min)──▶ HEALTHY
   │                                        │
   │                                        ▼
   └────(success)──────────────────▶ COOLDOWN (deprioritized)
```

- **HEALTHY**: Normal priority, full concurrency slot
- **DEGRADED**: Lowered priority, still attempted
- **COOLDOWN**: 2-minute deprioritization after failure burst
- **DISABLED**: Removed from rotation (AnimeStreamingBoost)

### 3.5 Deduplication

```javascript
// Key: episode:{animeId}:{episodeNumber}:{language}:{quality}
// Scope: In-flight promises only (not cached results)
// Cleanup: Automatic on settle (success or failure)
```

---

## 4. Stream Resolution & Validation

### 4.1 Stream Types & Validation

| Type | Detection | Validation Method | Frontend Handling |
|------|-----------|-------------------|-------------------|
| **iframe** | No `.m3u8`, no direct video ext | HTTP GET → check HTML for error markers; 403 = unknown (keep) | iframe embed; 12s watchdog |
| **HLS** | `.m3u8` in URL or `type: 'hls'` | HEAD → status check; GET first 1KB → `#EXTM3U` signature | Native HLS (hls.js); quality selection |
| **DASH** | `.mpd` in URL or `type: 'dash'` | HEAD → status; GET → XML manifest check | dash.js |
| **MP4** | `.mp4`/`.webm` in URL | HEAD → status + content-type video/* | Native `<video>` |

### 4.2 Validation Rules

1. **Never fabricate success**: Unknown probe result ≠ valid stream
2. **Distinguish error types**: 403 (bot-wall) vs 404/5xx (dead) vs HTML error page
3. **Blocklist integration**: `isDeadEmbedHost(url)` rejects known-dead families
4. **Probe-gated fallbacks**: 2embed/vidsrc only included if their specific probes pass
5. **Frontend is ultimate validator**: Server validation reduces bad candidates; browser decides playback

### 4.3 Language Handling (Simplified)

**Previous (Strict)**:
- Language passed to provider → provider MUST return matching audio
- Dub/Hindi requests filtered to vidlink only
- Servers tagged with requested language even if unknown

**Current (Simplified)**:
- Language passed to provider for metadata (if provider supports it)
- **No provider filtering by language** — all STREAM_PROVIDER adapters tried
- Provider returns `audioLanguage` if known (`'sub'`, `'dub'`, `'hindi'`, `'unknown'`)
- **Never fabricate**: If provider doesn't specify, use `'unknown'` not `'sub'`
- Frontend groups servers by `audioLanguage`; user chooses
- Dub/Hindi availability depends solely on provider capability (vidlink only)

```javascript
// Server object contract (consistent for all providers)
{
  providerId: 'vidlink',      // Embed host identifier
  type: 'iframe',             // 'iframe' | 'hls' | 'dash' | 'mp4'
  url: 'https://...',         // Playable URL
  audioLanguage: 'dub',       // 'sub' | 'dub' | 'hindi' | 'unknown'
  label: 'English Dub',       // Human-readable
  isIframe: true              // Legacy compat
}
```

---

## 5. Episode Resolution

### 5.1 Mapping Strategy

```
Canonical ID (AniList) → Provider Search → Provider Anime ID → Episode N
                                      │
                                      ▼
                            Cached 24h (animeMapping:{animeId})
```

### 5.2 Handling Discrepancies

| Issue | Strategy |
|-------|----------|
| **Alt titles** | Search with: `title`, `japaneseTitle`, `synonyms[]` (in order) |
| **Numbering offset** | Provider returns episode list; match by `episodeNumber` not index |
| **Specials/OVAs** | Include if `episodeNumber > totalEpisodes` or type='special' |
| **Movies** | Separate `movie` type; not in episode list |
| **Multiple seasons** | Each season = separate AniList entry; resolve independently |
| **Ambiguous mapping** | Reject — require exact match or explicit disambiguation |

### 5.3 Reject Ambiguous Mappings

```javascript
// If search returns multiple candidates with similar scores:
// → Return anime_not_found (do not guess)
// Frontend can request user disambiguation if needed
```

---

## 6. Caching Strategy

### 6.1 Cache Keys & TTLs

| Cache | Key Pattern | TTL | Invalidation |
|-------|-------------|-----|--------------|
| **Stream URL** | `stream:{animeId}:{ep}:{lang}:{qual}:{providerId}` | 10 min | On playback error; provider rotation |
| **Anime Mapping** | `animeMapping:{animeId}` | 24 hr | Manual; provider API change |
| **Episode List** | `episodes:{animeId}` | 1 hr | On season change detection |
| **Provider Health** | `health:{providerName}` | 5 min | Auto-refresh on healthCheck |

### 6.2 Signed/Expiring URL Handling

- **Detection**: URLs with `expires=`, `token=`, `signature=` query params
- **TTL Adjustment**: Cache TTL = min(10 min, URL expiry - 2 min buffer)
- **Revalidation**: On cache hit, HEAD probe URL; if 403/401 → invalidate + refetch
- **No Prefetch**: Don't cache URLs not yet requested

### 6.3 Cache Isolation

- **Per-provider**: Stream cache key includes `providerId`
- **Per-language**: Separate entries for sub/dub/hindi
- **Per-quality**: If provider offers quality variants
- **No Cross-Contamination**: Failed provider result never cached as success

---

## 7. API Contract

### 7.1 Stream Response (Success)

```json
{
  "success": true,
  "animeId": "16498",
  "episodeNumber": 1,
  "provider": "embeds",
  "language": "sub",
  "url": "https://vidlink.pro/anime/16498/1/sub",
  "type": "iframe",
  "isIframe": true,
  "sources": [
    { "url": "https://vidlink.pro/anime/16498/1/sub", "isM3U8": false }
  ],
  "servers": [
    {
      "providerId": "vidlink",
      "type": "iframe",
      "url": "https://vidlink.pro/anime/16498/1/sub",
      "audioLanguage": "sub",
      "label": "Japanese (Sub)"
    },
    {
      "providerId": "vidlink",
      "type": "iframe",
      "url": "https://vidlink.pro/anime/16498/1/dub",
      "audioLanguage": "dub",
      "label": "English Dub"
    },
    {
      "providerId": "vidlink",
      "type": "iframe",
      "url": "https://vidlink.pro/anime/16498/1/hindi",
      "audioLanguage": "hindi",
      "label": "Hindi Dub"
    }
  ],
  "subtitles": {},
  "attemptedProviders": [
    { "provider": "embeds", "status": "ok" }
  ]
}
```

### 7.2 Stream Response (Failure)

```json
{
  "success": false,
  "error": {
    "code": "ALL_PROVIDERS_FAILED",
    "message": "Unable to resolve playable stream for Episode 1.",
    "animeId": "16498",
    "episode": 1
  },
  "attemptedProviders": [
    { "provider": "embeds", "status": "invalid_stream" },
    { "provider": "animeworld", "status": "anime_not_found" },
    { "provider": "aniwixi", "status": "anime_not_found" }
  ]
}
```

### 7.3 Error Codes

| Code | Meaning | Retryable |
|------|---------|-----------|
| `ALL_PROVIDERS_FAILED` | No provider returned valid stream | Yes (cache expired) |
| `ANIME_NOT_FOUND` | No provider could map the anime | No (data issue) |
| `INVALID_STREAM` | Provider returned URL but validation failed | Yes |
| `PROVIDER_TIMEOUT` | Provider exceeded timeout | Yes |
| `PROVIDER_ERROR` | Provider threw unexpected error | Yes |
| `RATE_LIMITED` | Too many requests from client | Yes (backoff) |

---

## 8. Frontend Integration

### 8.1 Player Lifecycle (Episode Isolation)

```
User selects Episode N
       │
       ▼
Cancel ALL pending stream requests for other episodes
       │
       ▼
Destroy current player instance (if any)
       │
       ▼
Request stream for Episode N
       │
       ▼
On response: Create NEW player instance
       │
       ▼
Register cleanup handlers:
  - onEpisodeChange → destroy player
  - onUnmount → destroy player
  - onError → invalidate cache + try next server
```

### 8.2 Server Switching

- Frontend receives `servers[]` array
- User sees grouped by `audioLanguage` (Sub / Dub / Hindi)
- Click server → load in player → 12s watchdog
- On watchdog timeout → auto-advance to next server in same language group
- On manual switch → immediate load, no watchdog delay

### 8.3 No-Cache Headers

All `/api/provider/stream/*` responses include:
```
Cache-Control: no-cache, no-store, must-revalidate
Pragma: no-cache
Expires: 0
```

---

## 9. Testing Strategy

### 9.1 Unit Tests (Backend)

| Test File | Coverage |
|-----------|----------|
| `provider-capabilities.test.js` | Capability filtering, hasCapability() |
| `tmdb-credential.test.js` | No hardcoded keys; env var usage |
| `no-cache-headers.test.js` | Stream responses have no-cache headers |
| `provider-mapping.test.js` | Alt titles, numbering, specials, ambiguous rejection |
| `provider-failover.test.js` | Parallel probe, sequential fallback, partial failure |
| `stream-validation.test.js` | HLS manifest, iframe error markers, blocklist |
| `cache-isolation.test.js` | Per-provider, per-language, per-quality keys |
| `episode-switching.test.js` | Cancel pending, cleanup, no stale responses |
| `concurrency.test.js` | Bounded concurrency, deduplication, timeout enforcement |

### 9.2 Integration Tests

- **Diagnostic Route**: `/api/provider/test/:animeId/:ep?language=` (dev only)
- **Breadth**: Top 50 anime × 3 languages nightly
- **Episode Switch**: 1→2→3→1 verified per language
- **Cache Behavior**: Hit/miss, invalidation, TTL expiry

### 9.3 Playback Verification (Manual)

| Level | Method | Automated |
|-------|--------|-----------|
| Resolved | Diagnostic returns URL | ✅ |
| Validated | Server probe passes | ✅ |
| Playback | iframe loads + 12s watchdog | Frontend |
| Audio-Verified | Human confirms language | ❌ |

---

## 10. Implementation Roadmap

### Phase A: Provider Rotation Cleanup (Current Sprint)
- [ ] Remove AnimeStreamingBoostAdapter, AnimeWorldIndiaAdapter imports
- [ ] Demote AnimeWorld, Aniwixi, FetchStream, AnimeVerse to P6+
- [ ] Move Nekosia to metadata-only service (remove from stream resolution)
- [ ] Update ProviderManager.js active adapter list

### Phase B: Simplified Language Handling (Current Sprint)
- [ ] Remove language-based provider filtering in `resolveStream()`
- [ ] Update server contract: `audioLanguage: 'unknown'` default (not `'sub'`)
- [ ] Preserve provider-reported language; never fabricate
- [ ] Update EmbedAnimeAdapter to return `'unknown'` for 2embed/vidsrc

### Phase C: Provider Orchestrator Enhancement (Next Sprint)
- [ ] Implement bounded concurrency (MAX_CONCURRENT = 3)
- [ ] Add provider-specific timeout configuration
- [ ] Enhance health state machine (DEGRADED, COOLDOWN, DISABLED)
- [ ] Add per-language success rate tracking

### Phase D: Episode Resolution Hardening (Next Sprint)
- [ ] Implement alt-title search ordering
- [ ] Add episode numbering verification via provider episode list
- [ ] Reject ambiguous mappings with `ANIME_NOT_FOUND`
- [ ] Handle specials/OVAs/movies as separate types

### Phase E: Validation & Reliability (Next Sprint)
- [ ] HLS manifest validation (#EXTM3U + segment check)
- [ ] DASH manifest validation
- [ ] Expired URL detection (query param parsing)
- [ ] Retry limits with exponential backoff

### Phase F: Testing & Documentation (Ongoing)
- [ ] Add 9 new test files (see Section 9.1)
- [ ] Create `docs/playback-test-report.md` with manual verification results
- [ ] Update `docs/api-contract.md` with new server schema
- [ ] Update `docs/provider-comparison.md` with new classifications

---

## 11. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| **vidlink.pro single point of failure** | External monitoring (5-min); HLS CDN fallback template; alert on 3 failures |
| **Provider URL structure changes** | Defensive parsing; adapter version logging; quick hotfix path |
| **Bot-wall blocks server probes** | Iframe validation treats 403 as unknown (not failure); frontend is ultimate test |
| **Stale cache serves dead URLs** | No-cache headers; cache TTL 10 min; invalidation on playback error |
| **Episode switch race conditions** | Request deduplication + cancellation; player lifecycle guards |
| **Rate limiting abuse** | express-rate-limit: 60 req/min/IP on /stream; 10 req/min on /test |

---

## 12. Appendix: File Map

```
kizora-backend/
├── src/
│   ├── providers/
│   │   ├── ProviderManager.js          # Core orchestrator
│   │   ├── BaseAdapter.js              # Base class + capabilities
│   │   ├── embedBlocklist.js           # Dead host families
│   │   └── adapters/
│   │       ├── EmbedAnimeAdapter.js    # VERIFIED (vidlink, 2embed, vidsrc)
│   │       ├── AnimeWorldAdapter.js    # UNVERIFIED (demoted)
│   │       ├── AniwixiAdapter.js       # UNVERIFIED (demoted)
│   │       ├── FetchStreamAdapter.js   # UNVERIFIED (demoted)
│   │       ├── AnimeVerseAdapter.js    # UNVERIFIED (demoted)
│   │       ├── NekosiaAdapter.js       # DEPRECATED (metadata only)
│   │       ├── DirectCdnAdapter.js     # DISABLED
│   │       └── AnimeStreamingBoostAdapter.js  # REMOVED
│   └── controllers/
│       └── stream.controller.js        # No-cache headers
├── tests/
│   ├── provider-capabilities.test.js
│   ├── tmdb-credential.test.js
│   ├── no-cache-headers.test.js
│   ├── provider-mapping.test.js        # NEW
│   ├── provider-failover.test.js       # NEW
│   ├── stream-validation.test.js       # NEW
│   ├── cache-isolation.test.js         # NEW
│   ├── episode-switching.test.js       # NEW
│   └── concurrency.test.js             # NEW
└── scripts/
    └── verify-production.js            # 13 checks

docs/
├── streaming-architecture.md           # THIS FILE
├── provider-research.md
├── provider-comparison.md
├── implementation-plan.md
├── provider-role-audit.md
├── credential-security-audit.md
├── stream-cache-validation.md
├── backend-audit.md
└── api-contract.md
```
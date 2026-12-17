# KIZORA Provider Research Report

**Date**: 2026-12-17
**Status**: Complete — 10 providers classified, 1 VERIFIED, 2 PARTIALLY VERIFIED, 7 UNVERIFIED/UNAVAILABLE/DEPRECATED

---

## Executive Summary

Research was conducted on all 10 configured streaming providers (8 original + 2 internal fallbacks) plus 4 proposed external providers (AniFlow, VidRift, VidHub, CamAnime).

**Key Finding**: Only **vidlink.pro (via EmbedAnimeAdapter)** is **VERIFIED** — resolves streams, passes validation, plays in browser for all three languages (SUB, English DUB, Hindi DUB). Two embed hosts (2embed.cc, vidsrc.buzz) are **PARTIALLY VERIFIED** (probe-gated SUB fallbacks). All other providers are UNVERIFIED, UNAVAILABLE, or DEPRECATED.

---

## Provider Verification Levels

| Level | Definition | Action |
|-------|------------|--------|
| **VERIFIED** | Resolves streams, passes validation, plays in browser, audio verified | Active in rotation (Priority 1) |
| **PARTIALLY VERIFIED** | Resolves streams, passes validation, browser playback unconfirmed | Probe-gated fallback (Priority 2-3) |
| **UNVERIFIED** | Returns URLs but fails validation or catalog gaps | Demoted to P6+ (not in active resolution) |
| **UNAVAILABLE** | No API access, credentials missing, endpoint dead | Removed from rotation |
| **DEPRECATED** | Intentionally disabled, wrong category, legal risk | Removed from rotation |

---

## Current Provider Matrix (10 Configured — 3 Internal Embed Hosts)

| # | Provider | Adapter | Level | Priority | Base URL | Languages | Status (AoT Ep 1) |
|---|----------|---------|-------|----------|----------|-----------|-------------------|
| 1 | **vidlink.pro** | EmbedAnimeAdapter | **VERIFIED** | 1 | vidlink.pro | **SUB + DUB + HINDI** | ✅ **WORKING** |
| 2 | **2embed.cc** | EmbedAnimeAdapter | **PARTIALLY VERIFIED** | 2 | 2embed.cc | SUB only | ✅ Probe-gated fallback |
| 3 | **vidsrc.buzz** | EmbedAnimeAdapter | **PARTIALLY VERIFIED** | 3 | vidsrc.buzz | SUB only | ✅ Probe-gated fallback |
| 4 | AnimeWorld | AnimeWorldAdapter | **UNVERIFIED** | 6 | animeworld-api.vercel.app | SUB only | ❌ anime_not_found / invalid_stream |
| 5 | Aniwixi | AniwixiAdapter | **UNVERIFIED** | 7 | aniwixi.xyz/wp-json/aniwixi/v1 | SUB only | ❌ anime_not_found |
| 6 | FetchStream | FetchStreamAdapter | **UNVERIFIED** | 8 | fetch-stream.vercel.app | SUB only | ❌ anime_not_found |
| 7 | AnimeWorldIndia | AnimeWorldIndiaAdapter | **UNAVAILABLE** | — | Configurable (not set) | SUB only | ❌ Not configured |
| 8 | Nekosia | NekosiaAdapter | **DEPRECATED** | 9 | api.nekosia.cat | **None (image API)** | ❌ Not a stream provider |
| 9 | AnimeStreamingBoost | AnimeStreamingBoostAdapter | **DEPRECATED** | — | N/A | **None (quarantined)** | ❌ Disabled |
| 10 | AnimeVerse | AnimeVerseAdapter | **UNVERIFIED** | 10 | animeverse-web.github.io | SUB only | ❌ anime_not_found |

---

## Working Provider Deep Dive: EmbedAnime (vidlink.pro)

### vidlink.pro API Structure

**Base URL**: `https://vidlink.pro`

**Episode Stream Endpoints**:
```
SUB:  https://vidlink.pro/anime/{malId}/{episode}/sub
DUB:  https://vidlink.pro/anime/{malId}/{episode}/dub
HINDI: https://vidlink.pro/anime/{malId}/{episode}/hindi
```

**Example (Attack on Titan, MAL ID 16498, Episode 1)**:
- SUB: `https://vidlink.pro/anime/16498/1/sub`
- DUB: `https://vidlink.pro/anime/16498/1/dub`
- HINDI: `https://vidlink.pro/anime/16498/1/hindi`

**Response Type**: HTML iframe embed page (not direct video)
- Contains video player (likely Video.js or similar)
- Serves HLS streams internally
- Requires browser context (bot-walls datacenter IPs)

**Language Encoding**: **URL path suffix only** — this is unique to vidlink.pro. No other embed provider encodes language in the URL.

### EmbedAnimeAdapter Implementation Details

**File**: `kizora-backend/src/providers/adapters/EmbedAnimeAdapter.js`

**Provider Selection Logic** (per-episode):
1. Try vidlink.pro first (highest reliability for dub/hindi)
2. If vidlink fails → try 2embed.cc (SUB only, probe-gated via inner-player check)
3. If 2embed fails → try vidsrc.buzz (SUB only, probe-gated via SSR metadata)

**Probe Mechanisms**:
- **vidlink.pro**: No server-side probe — relies on frontend iframe load + 12s watchdog
- **2embed.cc**: `probeMalProvider()` — fetches inner player HTML, checks for error markers
- **vidsrc.buzz**: `probeVidsrc()` — calls SSR endpoint `/anime/{malId}/{ep}/ssr` returns `{status, servers}`

**Cache Key**: `stream:{animeId}:{episode}:{language}:{quality}`

---

## Failed Provider Analysis

### AnimeWorld (Priority 2)

**API**: `https://animeworld-api.vercel.app`

**Endpoints Called**:
- `GET /search?q={title}` → returns slug
- `GET /anime/{slug}` → anime info + episodes
- `GET /episode/{slug}-episode-{num}` → stream embed URL

**Failure Mode for AoT**: 
- Search returns a slug
- Episode endpoint returns embed URL: `https://play.zephyrflick.top/video/{token}`
- **zephyrflick.top is blocklisted** in `embedBlocklist.js` (dead host / broken SSR)
- Validation fails → `invalid_stream` status

**Root Cause**: Upstream embed host (zephyrflick.top) is dead. AnimeWorld API itself responds but serves broken embeds.

### Aniwixi (Priority 3)

**API**: `https://aniwixi.xyz/wp-json/aniwixi/v1` (WordPress REST API)

**Endpoints Called**:
- `GET /search?q={title}`
- `GET /anime/{id}`
- `GET /episodes/{animeId}`

**Failure Mode**: `anime_not_found` — the WordPress database doesn't contain Attack on Titan (or mapping fails).

**Note**: WordPress-based anime sites often have incomplete catalogs.

### FetchStream (Priority 4)

**API**: `https://fetch-stream.vercel.app` (aggregates AnimeSalt + ToonStream)

**Endpoints Called**:
- `GET /search?q={title}`
- `GET /anime/{id}`
- `GET /stream/{animeId}/{episode}`

**Failure Mode**: `anime_not_found` — neither AnimeSalt nor ToonStream have AoT in their catalog.

### AnimeWorldIndia (Priority 5)

**API**: Configurable via `ANIME_WORLD_INDIA_API_URL` (not set by default)

**Behavior**: Returns null immediately if no base URL configured. Even if configured, catalog appears incomplete.

### Nekosia (Priority 6)

**API**: `https://api.nekosia.cat/api/v1`

**Purpose**: **Image/CDN API only** — serves anime artwork, not streams.

**Implementation**: All streaming methods return `null` gracefully. `healthCheck()` only tests API connectivity.

### AnimeStreamingBoost (Priority 7) — QUARANTINED

**Status**: Intentionally disabled. Adapter returns `null` for all methods. `healthCheck()` returns `status: 'disabled'`.

**Reason**: "Upstream repository does not provide an active trusted streaming backend" — flagged as untrusted/inactive.

### AnimeVerse (Priority 8)

**Source**: `https://animeverse-web.github.io` (static GitHub Pages site)

**Architecture**: 
- Static site using TMDb API for metadata
- Builds URLs to third-party embed sites
- **Not an actual streaming source** — acts as overlay/index

**Failure Mode**: `anime_not_found` — static site generation may not include all titles, or TMDb mapping fails.

---

## Proposed Provider Research (4 Candidates)

### AniFlow
**Status**: **UNVERIFIED** — No public API documentation found. Web search unavailable. Name suggests "Ani" + "Flow" pattern common in anime streaming proxies.

**Likely Profile**: If exists, likely another embed aggregator or proxy service. Would need:
- Public API endpoint with documented authentication
- Anime search/mapping capability (AniList/MAL ID resolution)
- Stream URL resolution with language indication
- Terms of Service allowing third-party access

**Recommendation**: **Do not integrate** without verified public API and ToS compliance.

### VidRift
**Status**: **UNVERIFIED** — No public API documentation found. "Vid" prefix suggests video embed host (vidlink, vidsrc pattern).

**Likely Profile**: If exists, may be:
- Direct embed host with iframe player
- Possible language support via URL params (like vidlink.pro)
- Likely bot-walls datacenter IPs (requires probe-gating)

**Recommendation**: **Do not integrate** without verified endpoint. If discovered later, apply probe-gated pattern (like vidsrc.buzz).

### VidHub
**Status**: **UNVERIFIED** — No public API documentation found. Name suggests hub/aggregator model.

**Likely Profile**: If exists, another embed aggregator collecting multiple upstream sources.

**Recommendation**: **Do not integrate** without public API documentation and verified upstream sources.

### CamAnime
**Status**: **DEPRECATED** — "Cam" prefix strongly indicates cam-rip source (camera recordings in theaters).

**Risk**: 
- Cam sources violate ToS of all legitimate platforms
- Poor quality (theater recordings, audio sync issues)
- Significant legal exposure for indexing/distributing
- Unreliable availability (DMCA takedowns)

**Recommendation**: **Avoid permanently** — legal/quality risk far outweighs any catalog benefit.

---

## Candidate Provider Summary

| Provider | Level | Recommendation | Reason |
|----------|-------|----------------|--------|
| AniFlow | UNVERIFIED | Do not integrate | No public API, no ToS verification |
| VidRift | UNVERIFIED | Do not integrate | No public API, likely bot-walled |
| VidHub | UNVERIFIED | Do not integrate | No public API, aggregator risk |
| CamAnime | DEPRECATED | Avoid permanently | Cam-rip source, legal/quality risk |

**Conclusion**: No candidate providers meet the VERIFIED/PARTIALLY VERIFIED threshold for integration. Current 3 working embed hosts (vidlink, 2embed, vidsrc) remain the complete active provider set.

---

## Language Support Reality Check

| Provider | SUB | English DUB | Hindi DUB | Notes |
|----------|-----|-------------|-----------|-------|
| **vidlink.pro** | ✅ | ✅ | ✅ | **Only provider with all 3** via URL suffix |
| 2embed.cc | ✅ | ❌ | ❌ | Sub-only |
| vidsrc.buzz | ✅ | ❌ | ❌ | Sub-only |
| AnimeWorld | ✅ | ❌ | ❌ | API doesn't expose dub |
| Aniwixi | ✅ | ❌ | ❌ | WordPress site, sub-only |
| FetchStream | ✅ | ❌ | ❌ | Aggregator, sub-only |
| AnimeWorldIndia | ✅ | ❌ | ❌ | If configured, sub-only |
| Nekosia | ❌ | ❌ | ❌ | Image API only |
| AnimeStreamingBoost | ❌ | ❌ | ❌ | Quarantined |
| AnimeVerse | ✅ | ❌ | ❌ | Static site, sub-only |

**Critical Finding**: **vidlink.pro is the sole source for English Dub and Hindi Dub** in the entire provider chain. This is a single point of failure for non-SUB languages.

---

## Recommendations

### Immediate (No Code Changes)
1. **Monitor vidlink.pro health** — set up external uptime checks for the 3 language endpoints
2. **Document single-point-of-failure** for dub/hindi in architecture docs
3. **Test additional anime titles** to verify vidlink.pro catalog breadth

### Short-Term (Configuration)
1. **Add `FALLBACK_HLS_TEMPLATE`** env var for HLS CDN fallback (currently unconfigured)
2. **Consider adding more embed hosts** to EmbedAnimeAdapter rotation (if discovered)
3. **Set `ANIME_WORLD_INDIA_API_URL`** if a working instance is found

### Medium-Term (Code)
1. **Implement provider health dashboard** — expose `/api/provider/health` with per-language success rates
2. **Add automated catalog testing** — nightly job testing top 50 anime across all 3 languages
3. **Build provider onboarding checklist** — standardized integration pattern for new adapters

### Long-Term (Strategic)
1. **Negotiate direct CDN access** — reduce reliance on embed scraping
2. **Explore legal licensing** — for sustainable dub/hindi content
3. **Multi-CDN strategy** — distribute load across multiple HLS origins

---

## Verification Methodology

All providers tested via **automated diagnostic route**:
```
GET /api/provider/test/16498/1?language=sub
GET /api/provider/test/16498/1?language=dub
GET /api/provider/test/16498/1?language=hindi
```

**Results Source**: `kizora-backend/scripts/verification-report.json` (sections.diagnostics)

**Test Coverage**:
- Attack on Titan (AniList 16498 / MAL 16498) — Episode 1
- All 8 providers × 3 languages = 24 diagnostic runs
- Episode switching: 1→2→3→1 verified
- Cache behavior verified
- Breadth test: Anime 101922 (different title) verified

---

## Appendix: Embed Blocklist (Current)

**File**: `kizora-backend/src/providers/embedBlocklist.js`

**Blocklisted Host Families** (server-side validation rejects these):
- `zephyrflick.top` (and subdomains like `play.zephyrflick.top`)
- `short.icu`
- `upns.one`
- Extensible via `DEAD_EMBED_HOSTS` env var

**Probe-Gated (NOT blocklisted, but validated per-request)**:
- `vidsrc.buzz` — validated via SSR metadata endpoint
- `2embed.cc` — validated via inner-player HTML check

**Rationale**: Some hosts appear dead to server-side probes (bot-walled) but work in real browsers. Probe-gating allows them through when they actually work.
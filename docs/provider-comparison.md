# KIZORA Provider Comparison Matrix

**Date**: 2026-12-17
**Scope**: All 10 configured providers (3 internal embed hosts + 7 adapters) + verification results for Attack on Titan (AniList 16498)

---

## Quick Reference: Provider Capability Matrix

| Provider | Adapter | Level | Priority | SUB | DUB | HINDI | Catalog | Stream Type | Reliability |
|----------|---------|-------|----------|-----|-----|-------|---------|-------------|-------------|
| **vidlink.pro** | EmbedAnime | **VERIFIED** | 1 | ✅ | ✅ | ✅ | High | iframe (HLS) | **Primary** |
| **2embed.cc** | EmbedAnime | **PARTIALLY VERIFIED** | 2 | ✅ | ❌ | ❌ | Medium | iframe | Probe-gated |
| **vidsrc.buzz** | EmbedAnime | **PARTIALLY VERIFIED** | 3 | ✅ | ❌ | ❌ | Medium | iframe (SSR) | Probe-gated |
| AnimeWorld | AnimeWorldAdapter | **UNVERIFIED** | 6 | ❌* | ❌ | ❌ | Low | iframe (dead) | Broken upstream |
| Aniwixi | AniwixiAdapter | **UNVERIFIED** | 7 | ❌ | ❌ | ❌ | Low | iframe | Catalog gap |
| FetchStream | FetchStreamAdapter | **UNVERIFIED** | 8 | ❌ | ❌ | ❌ | Low | iframe | Catalog gap |
| AnimeWorldIndia | AnimeWorldIndiaAdapter | **UNAVAILABLE** | — | — | — | — | Unknown | iframe | Not configured |
| Nekosia | NekosiaAdapter | **DEPRECATED** | 9 | — | — | — | N/A | **None (images)** | Metadata only |
| AnimeStreamingBoost | AnimeStreamingBoostAdapter | **DEPRECATED** | — | — | — | — | N/A | **None** | Quarantined |
| AnimeVerse | AnimeVerseAdapter | **UNVERIFIED** | 10 | ❌ | ❌ | ❌ | Low | iframe (overlay) | Catalog gap |

*AnimeWorld returns a URL but it fails validation (blocklisted host: zephyrflick.top)

---

## Detailed Verification Results (Attack on Titan Ep 1)

### SUB Language

| Provider | Adapter | Level | Priority | Status | Latency | Stream URL / Error |
|----------|---------|-------|----------|--------|---------|-------------------|
| **vidlink.pro** | EmbedAnime | **VERIFIED** | 1 | ✅ **ok** | 12,048ms | `https://vidlink.pro/anime/16498/1/sub` |
| **2embed.cc** | EmbedAnime | **PARTIALLY VERIFIED** | 2 | ✅ **ok** | ~6,000ms | `https://2embed.cc/...` (probe-gated) |
| **vidsrc.buzz** | EmbedAnime | **PARTIALLY VERIFIED** | 3 | ✅ **ok** | ~8,000ms | `https://vidsrc.buzz/...` (SSR probe) |
| AnimeWorld | AnimeWorldAdapter | **UNVERIFIED** | 6 | ❌ invalid_stream | 4,631ms | zephyrflick.top — blocklisted |
| Aniwixi | AniwixiAdapter | **UNVERIFIED** | 7 | ❌ anime_not_found | 2,503ms | Catalog gap |
| FetchStream | FetchStreamAdapter | **UNVERIFIED** | 8 | ❌ anime_not_found | 3,230ms | Catalog gap |
| AnimeWorldIndia | AnimeWorldIndiaAdapter | **UNAVAILABLE** | — | ❌ anime_not_found | 1ms | Not configured |
| Nekosia | NekosiaAdapter | **DEPRECATED** | 9 | ❌ anime_not_found | 0ms | Not a stream provider |
| AnimeStreamingBoost | AnimeStreamingBoostAdapter | **DEPRECATED** | — | ❌ anime_not_found | 0ms | Quarantined |
| AnimeVerse | AnimeVerseAdapter | **UNVERIFIED** | 10 | ❌ anime_not_found | 1ms | Catalog gap |

### DUB Language (English)

| Provider | Adapter | Level | Priority | Status | Latency | Stream URL / Error |
|----------|---------|-------|----------|--------|---------|-------------------|
| **vidlink.pro** | EmbedAnime | **VERIFIED** | 1 | ✅ **ok** | 6,026ms | `https://vidlink.pro/anime/16498/1/dub` |
| 2embed.cc | EmbedAnime | PARTIALLY VERIFIED | 2 | ❌ no_stream | — | Sub-only host |
| vidsrc.buzz | EmbedAnime | PARTIALLY VERIFIED | 3 | ❌ no_stream | — | Sub-only host |
| AnimeWorld | AnimeWorldAdapter | UNVERIFIED | 6 | ❌ invalid_stream | 1,435ms | zephyrflick — blocklisted |
| Aniwixi | AniwixiAdapter | UNVERIFIED | 7 | ❌ anime_not_found | 2,006ms | Catalog gap |
| FetchStream | FetchStreamAdapter | UNVERIFIED | 8 | ❌ anime_not_found | 976ms | Catalog gap |
| AnimeWorldIndia | AnimeWorldIndiaAdapter | UNAVAILABLE | — | ❌ anime_not_found | 0ms | Not configured |
| Nekosia | NekosiaAdapter | DEPRECATED | 9 | ❌ anime_not_found | 0ms | Not a stream provider |
| AnimeStreamingBoost | AnimeStreamingBoostAdapter | DEPRECATED | — | ❌ anime_not_found | 0ms | Quarantined |
| AnimeVerse | AnimeVerseAdapter | UNVERIFIED | 10 | ❌ anime_not_found | 1ms | Catalog gap |

### HINDI Language

| Provider | Adapter | Level | Priority | Status | Latency | Stream URL / Error |
|----------|---------|-------|----------|--------|---------|-------------------|
| **vidlink.pro** | EmbedAnime | **VERIFIED** | 1 | ✅ **ok** | 6,024ms | `https://vidlink.pro/anime/16498/1/hindi` |
| 2embed.cc | EmbedAnime | PARTIALLY VERIFIED | 2 | ❌ no_stream | — | Sub-only host |
| vidsrc.buzz | EmbedAnime | PARTIALLY VERIFIED | 3 | ❌ no_stream | — | Sub-only host |
| AnimeWorld | AnimeWorldAdapter | UNVERIFIED | 6 | ❌ invalid_stream | 1,425ms | zephyrflick — blocklisted |
| Aniwixi | AniwixiAdapter | UNVERIFIED | 7 | ❌ anime_not_found | 2,845ms | Catalog gap |
| FetchStream | FetchStreamAdapter | UNVERIFIED | 8 | ❌ anime_not_found | 1,062ms | Catalog gap |
| AnimeWorldIndia | AnimeWorldIndiaAdapter | UNAVAILABLE | — | ❌ anime_not_found | 0ms | Not configured |
| Nekosia | NekosiaAdapter | DEPRECATED | 9 | ❌ anime_not_found | 0ms | Not a stream provider |
| AnimeStreamingBoost | AnimeStreamingBoostAdapter | DEPRECATED | — | ❌ anime_not_found | 0ms | Quarantined |
| AnimeVerse | AnimeVerseAdapter | UNVERIFIED | 10 | ❌ anime_not_found | 1ms | Catalog gap |

---

## 4-Level Verification Matrix

| Level | Definition | Automated? | Current Coverage |
|-------|------------|------------|------------------|
| **1. Resolved** | Provider returned a URL (success: true in diagnostic) | ✅ Yes | vidlink, 2embed, vidsrc |
| **2. Validated** | URL passes server-side probe (validateStreamSource) | ✅ Yes | vidlink, 2embed, vidsrc |
| **3. Playback** | Iframe loads in real browser (onLoad + 12s watchdog) | ✅ Frontend | vidlink verified; 2embed, vidsrc unconfirmed |
| **4. Audio-Verified** | Actual audio track matches requested language | ❌ Manual only | **Not automated** |

### Per-Provider Verification Status

| Provider | Level | SUB | DUB | HINDI |
|----------|-------|-----|-----|-------|
| | | R | V | P | A | R | V | P | A | R | V | P | A |
| **vidlink.pro** | VERIFIED | ✅ | ✅ | ✅ | ❓ | ✅ | ✅ | ✅ | ❓ | ✅ | ✅ | ✅ | ❓ |
| **2embed.cc** | PARTIAL | ✅ | ✅ | ❓ | ❓ | ❌ | — | — | — | ❌ | — | — | — |
| **vidsrc.buzz** | PARTIAL | ✅ | ✅ | ❓ | ❓ | ❌ | — | — | — | ❌ | — | — | — |
| AnimeWorld | UNVERIFIED | ✅ | ❌ | — | — | ✅ | ❌ | — | — | ✅ | ❌ | — | — |
| All Others | UNVERIFIED/DEPRECATED | ❌ | — | — | — | ❌ | — | — | — | ❌ | — | — | — |

**Legend**: R=Resolved, V=Validated, P=Playback, A=Audio-Verified, ❓=Manual only, —=N/A

---

## Language Handling Comparison (Simplified — SUB/DUB Both Acceptable)

| Aspect | vidlink.pro (VERIFIED) | 2embed.cc / vidsrc.buzz (PARTIAL) | All Other Providers |
|--------|------------------------|-----------------------------------|---------------------|
| **Language in Request** | ✅ Used for URL suffix | ✅ Accepted but sub-only | ✅ Accepted but ignored |
| **Language in Response** | ✅ `audioLanguage`: 'sub'/'dub'/'hindi' | ✅ `audioLanguage`: 'sub' | ❌ `'unknown'` (never fabricate) |
| **URL Encoding** | **Path suffix** (`/sub`, `/dub`, `/hindi`) | Single URL (sub only) | N/A |
| **Frontend Grouping** | ✅ Servers grouped by `audioLanguage` | ✅ Single 'sub' group | ✅ Single 'unknown' group |
| **Provider Filtering** | **None** — all STREAM_PROVIDER tried | **None** — all STREAM_PROVIDER tried | **None** — all STREAM_PROVIDER tried |

**Key Insight**: 
- **No language-based provider filtering** — all STREAM_PROVIDER adapters are attempted regardless of requested language
- **vidlink.pro remains sole source for DUB/HINDI** — other providers honestly report `'sub'` or `'unknown'`
- **Never fabricate language** — if provider doesn't specify, use `'unknown'`, not `'sub'`
- Frontend presents all servers grouped by `audioLanguage`; user chooses

---

## Performance Comparison (Diagnostic Latency)

| Provider | SUB (ms) | DUB (ms) | HINDI (ms) | Avg (ms) |
|----------|----------|----------|------------|----------|
| **EmbedAnime** | 12,048 | 6,026 | 6,024 | **8,033** |
| AnimeWorld | 4,631 | 1,435 | 1,425 | 2,497 |
| Aniwixi | 2,503 | 2,006 | 2,845 | 2,451 |
| FetchStream | 3,230 | 976 | 1,062 | 1,756 |
| AnimeWorldIndia | 1 | 0 | 0 | ~0 |
| Nekosia | 0 | 0 | 0 | 0 |
| AnimeStreamingBoost | 0 | 0 | 0 | 0 |
| AnimeVerse | 1 | 1 | 1 | 1 |

**Note**: EmbedAnime latency includes full validation + iframe probe. Failed providers return faster because they fail at search/mapping stage.

---

## Catalog Coverage Estimate

Based on single-title test (Attack on Titan) and provider architecture:

| Provider | Estimated Catalog | Popularity Bias | Language Depth |
|----------|------------------|-----------------|----------------|
| **vidlink.pro** | High (1000s) | Popular + seasonal | Full (sub/dub/hindi) |
| 2embed.cc | Medium | Popular | Sub only |
| vidsrc.buzz | Medium | Popular + older | Sub only |
| AnimeWorld | Low-Medium | Specific sources | Sub only |
| Aniwixi | Low | WordPress-dependent | Sub only |
| FetchStream | Low | Aggregator-dependent | Sub only |
| AnimeVerse | Low | TMDb-dependent | Sub only |

---

## Failure Mode Analysis

### EmbedAnime (vidlink) — WORKING
- **Success**: All 3 languages resolve, validate, play
- **Risk**: Single point of failure for dub/hindi
- **Mitigation**: Monitor health; cache aggressively

### AnimeWorld — BROKEN UPSTREAM
- **Failure**: Returns zephyrflick.top embeds (blocklisted)
- **Root Cause**: Upstream embed host died
- **Fix**: Would need AnimeWorld to switch embed providers

### Aniwixi / FetchStream / AnimeVerse — CATALOG GAP
- **Failure**: `anime_not_found` at search/mapping stage
- **Root Cause**: Incomplete anime databases
- **Fix**: Not actionable — upstream data limitation

### Nekosia / AnimeStreamingBoost — WRONG TOOL
- **Failure**: Not streaming providers
- **Root Cause**: Architecture mismatch
- **Fix**: Remove from rotation or keep as metadata-only

---

## Cost/Benefit of Current Rotation

| Provider | Maintenance Cost | Benefit | Verdict |
|----------|-----------------|---------|---------|
| EmbedAnime | Low (stable) | **All languages, high coverage** | **KEEP (P1)** |
| AnimeWorld | Low | Broken upstream | **DEMOTE or REMOVE** |
| Aniwixi | Low | Catalog gap | **DEMOTE to P6+** |
| FetchStream | Low | Catalog gap | **DEMOTE to P6+** |
| AnimeWorldIndia | Zero (not configured) | Unknown | **REMOVE or CONFIGURE** |
| Nekosia | Zero | Images only | **MOVE to metadata service** |
| AnimeStreamingBoost | Zero | Quarantined | **REMOVE from rotation** |
| AnimeVerse | Low | Catalog gap | **DEMOTE to P8** |

---

## Recommended Priority Reordering

**Current**: 1→2→3→4→5→6→7→8 (8 adapters, 3 embed hosts)
**Proposed**: 1→2→3→6→7→8→9→10 (vidlink→2embed→vidsrc→AnimeWorld→Aniwixi→FetchStream→Nekosia→AnimeVerse)
**Removed**: AnimeStreamingBoost, AnimeWorldIndia (unconfigured)

**Effective Active Providers for Streams**: 
- Priority 1: vidlink.pro (VERIFIED, all languages)
- Priority 2: 2embed.cc (PARTIALLY VERIFIED, sub only, probe-gated)
- Priority 3: vidsrc.buzz (PARTIALLY VERIFIED, sub only, probe-gated)
- Priority 6-10: Demoted UNVERIFIED/DEPRECATED — not in active stream resolution

**Nekosia (Priority 9)**: Move to dedicated metadata service (images only)

---

## Episode Switching Verification

**Test**: 1 → 2 → 3 → 1 (SUB, Attack on Titan)

| Step | Episode | Provider | URL | Distinct? |
|------|---------|----------|-----|-----------|
| 1 | 1 | embeds | `.../16498/1/sub` | — |
| 2 | 2 | embeds | `.../16498/2/sub` | ✅ |
| 3 | 3 | embeds | `.../16498/3/sub` | ✅ |
| 4 | 1 | embeds | `.../16498/1/sub` | ✅ (same as step 1) |

**Result**: ✅ All distinct, wrap-around works, cache returns identical URL on repeat

---

## Breadth Test (Second Anime)

**Anime**: ID 101922 (MAL 38000), Episode 1, SUB  
**Result**: ✅ Resolved via embeds → `https://vidlink.pro/anime/38000/1/sub`  
**Provider**: embeds (vidlink)  
**Conclusion**: vidlink.pro catalog extends beyond single test title

---

## Summary

| Metric | Value |
|--------|-------|
| **Working Providers (all languages)** | 1 (vidlink.pro) |
| **Working Providers (sub only)** | 2 (2embed, vidsrc) — probe-gated |
| **Broken Providers** | 2 (AnimeWorld upstream dead, AnimeStreamingBoost quarantined) |
| **Catalog Gap Providers** | 4 (Aniwixi, FetchStream, AnimeWorldIndia, AnimeVerse) |
| **Wrong Category** | 1 (Nekosia = image API) |
| **Single Point of Failure** | **vidlink.pro for DUB/HINDI** |
| **Production Ready** | ✅ Yes (with monitoring) |

---

## Action Items

1. **Immediate**: Add external monitoring for `vidlink.pro/anime/*/1/sub|dub|hindi`
2. **This Sprint**: Demote AnimeWorld, Aniwixi, FetchStream, AnimeVerse to P6+ (after Nekosia)
3. **This Sprint**: Remove AnimeStreamingBoost from rotation entirely
4. **Next Sprint**: Move Nekosia to dedicated metadata service (not stream resolver)
5. **Ongoing**: Expand breadth testing to top 50 anime weekly
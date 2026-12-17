# Provider Role Audit Report
**Date**: 2026-12-17
**Status**: ✅ VERIFIED

## Executive Summary
Six adapters have been classified with explicit capabilities. Only STREAM_PROVIDER adapters participate in stream resolution.

---

## Adapter Capability Classification

| Adapter | Status | Capabilities | Stream Capable |
|---------|--------|--------------|----------------|
| **EmbedAnime** | Active (P1) | `STREAM_PROVIDER`, `ANIME_INDEX_PROVIDER` | ✅ Yes |
| **AnimeWorld** | Active (P2) | `STREAM_PROVIDER`, `ANIME_INDEX_PROVIDER` | ✅ Yes |
| **Aniwixi** | Active (P3) | `STREAM_PROVIDER`, `ANIME_INDEX_PROVIDER` | ✅ Yes |
| **FetchStream** | Active (P4, Demoted) | `STREAM_PROVIDER`, `ANIME_INDEX_PROVIDER` | ✅ Yes |
| **AnimeVerse** | Active (P5) | `STREAM_PROVIDER`, `ANIME_INDEX_PROVIDER`, `METADATA_PROVIDER` | ✅ Yes |
| **Nekosia** | Active (P6, Demoted) | `IMAGE_PROVIDER`, `METADATA_PROVIDER` | ❌ No |
| **DirectCdn** | DISABLED | `STREAM_PROVIDER` (theoretical) | ❌ No (omitted from rotation) |
| **AnimeWorldIndia** | REMOVED | `STREAM_PROVIDER`, `ANIME_INDEX_PROVIDER` | ❌ No (not in rotation) |
| **AnimeStreamingBoost** | QUARANTINED | `[]` (empty) | ❌ No |

---

## Provider Rotation (Current State)

```
Active Adapters: 6
──────────────────
1. embed-anime (P1)     → STREAM_PROVIDER
2. animeworld (P2)      → STREAM_PROVIDER
3. aniwixi (P3)         → STREAM_PROVIDER
4. fetch-stream (P4)    → STREAM_PROVIDER
5. animeverse (P5)      → STREAM_PROVIDER
6. nekosia (P6)         → NOT STREAM_PROVIDER (filtered out)
```

---

## Verification Details

### STREAM_PROVIDER Filtering
**File**: `ProviderManager.js` (line 378-381)
```javascript
let providers = this.getSortedProviders();
// Filter to only stream-capable providers (PHASE: provider role classification)
providers = providers.filter(p => p.hasCapability('STREAM_PROVIDER'));
```

This ensures that `nekosia` and any future non-stream adapters will never attempt stream resolution.

### Capability Check Implementation
**File**: `BaseAdapter.js`
```javascript
getCapabilities() {
  return this.capabilities || [];
}

hasCapability(capability) {
  return this.getCapabilities().includes(capability);
}
```

### Language-Specific Provider
Only `vidlink.pro` (via `EmbedAnimeAdapter`) encodes language in URL suffix (`/sub`, `/dub`, `/hindi`). All other providers are sub-only.

---

## Conclusion
✅ All STREAM_PROVIDER adapters are correctly classified
✅ Non-stream adapters are properly filtered from stream resolution
✅ Capability system is operational and testable
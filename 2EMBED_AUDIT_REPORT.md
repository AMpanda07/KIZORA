# 2Embed Audit Report

## 1. Presence in Repository
2Embed is present in the repository as a registered provider with full infrastructure:

- **Provider**: `EmbedAnimeAdapter` (Priority 1)
- **Files**: 
  - `kizora-backend/src/providers/adapters/EmbedAnimeAdapter.js`
  - `kizora-backend/src/providers/embedBlocklist.js` (mentions 2embed.cc probe-gating)
  - `kizora-backend/src/providers/ProviderManager.js` (registers EmbedAnimeAdapter as Priority 1)
  - `kizora-frontend/src/pages/Watch.jsx` (uses `streamData?.servers` with `2Embed` pill)
- **Registration (as found, pre-fix — since removed, see §4)**:
  - `kizora-backend/src/providers/adapters/EmbedAnimeAdapter.js`: `EMBED_PROVIDERS` entry with `buildUrl: (malId, ep) => \`https://www.2embed.cc/embed/anime/${malId}/${ep}\`` and a matching `probePath`
  - 2embed was NOT on the `embedBlocklist.js` dead-host list, so the broken URLs passed validation

## 2. Root Cause Analysis
### 2.1 Historical Route
2embed originally served anime via:
- **MAL-keyed route**: `/embed/anime/{malId}/{ep}` → generated URL `https://www.2embed.cc/embed/anime/21/1`
- **Artifact**: This route concatenated MAL id + episode into a **TMDB movie ID** (e.g., 21+1=211), which no longer exists as anime content

### 2.2 Verified Failure Mode
- **2026-12-15 Probe**: `https://www.2embed.cc/embed/anime/21/1` returns HTTP 200 with page titled "Berlin is in Germany (2001)" (TMDB movie 211)
- **Inner player**: `vidsrc.buzz/embed/movie/211` (movie page, not anime)
- **Anime content**: Only reachable via **TMDB-keyed TV route**: `https://www.2embed.cc/embedtv/{tmdbId}&s={s}&e={e}` → `https://www.2embed.cc/embedtv/37854&s=1&e=1` for One Piece (tmdb 37854)

### 2.3 Why the Old Probes Missed It
- **Outer page passes everything**: 2embed's `/embed/anime/` page returns 200 with no error markers, so the old status/marker probe called it `alive`
- **The old inner-player check was too narrow**: it only demoted 2embed when the inner URL host matched `vidsrc.buzz|videm.buzz` AND that inner page failed its own SSR probe — the artifact pages slipped through
- **Blocklist gate**: `isDeadEmbedHost(url)` (ProviderManager) only rejects dead HOSTS; `www.2embed.cc` was alive, so the wrong-title URLs passed validation too

## 3. Verification of Usability
### 3.1 External HTTP Checks (2026-12-15)
| Route | Status | Final URL | Content | Verdict |
|-------|--------|-----------|---------|---------|
| `https://www.2embed.cc/embed/anime/21/1` | 200 | `https://www.2embed.cc/embed/anime/21/1` | "Berlin is in Germany (2001)" movie page | **Broken** |
| `https://www.2embed.cc/embedtv/37854&s=1&e=1` | 200 | `https://www.2embed.cc/embedtv/37854&s=1&e=1` | "One Piece (1999) (S01E01)" player page | **Working** |
| `https://vidsrc.buzz/embed/tv/37854/1/1` | 403 | — | Forbidden (bot-wall) | **Unknown** |
| `https://vidsrc.su/embed/anime/21/1` | 200 | `https://vidsrc.su/embed/anime/21/1` | Valid anime page | **Working** |

### 3.2 Adapter Probe Tests (mocked, 11/11 pass)
- HTTP 404 → `dead`
- HTTP 5xx → `dead`
- HTTP 403 (bot-wall) → `unknown` (browser-decided)
- Timeout (ECONNABORTED) / network reset → `unknown` (playback happens in user's browser)
- Movie-artifact inner page (`data-src="...embed/movie/211"`) → `dead` (verified signature)
- Valid keyed page (`embed/tv/37854/1/1` or `tmdb=37854`) → `alive`
- Unkeyed 200 page → `unknown` (valid fallback, browser decides)
- Maintenance-stub body → `dead`

### 3.3 Adapter Build + Cache Tests (regression suite, all pass)
- Valid One Piece (tmdb 37854) → 2Embed leads candidate list
- Valid AoT (tmdb 1429) → 2Embed leads candidate list
- Unsupported episode → degrades to remaining servers
- No MAL id → no candidate (correct)
- Missing episode entry → no candidate (correct)
- No mapping → no candidate (correct)
- **Mapping-cache fallback**: ani.zip knows the MAL id but not the AniList id → 1st request resolves, 2nd request ALSO resolves (a cached miss previously short-circuited the MAL-id fallback and returned null)
- **Anti-hammer property**: within the miss TTL no re-fetch happens (verified by call counting)
- **Miss TTL**: failed mapping lookups expire after ~60s, not the full 30-min TTL
- **MAL-id-only metadata**: vidsrc-tv candidate now builds without an AniList id (previously skipped)

## 4. Changes Implemented
### 4.1 Backend (`EmbedAnimeAdapter.js`)
1. **Removed** the MAL-keyed 2embed entry from `EMBED_PROVIDERS` (its `/embed/anime/` route is dead — never construct those URLs again)
2. **Deleted** `TWEMBED_BROKEN_INNER_HOSTS` and the obsolete inner-player check inside `probeMalProvider()`
3. **Added** `build2embedCandidate()` method:
   - Uses `getAnizipMapping()` (already fetched + cached for vidsrc-tv) to get `themoviedb_id` + per-episode `seasonNumber`/`episodeNumber`
   - Returns `null` when no mapping / no episode entry — never guesses a URL
   - Builds 2embed's own live route: `https://www.2embed.cc/embedtv/{tmdbId}&s={s}&e={e}`
   - Probes with `probe2embed()` which validates:
     - No movie-artifact inner player (regex `/data-src="[^"]*\/embed\/movie\/\d+/` → the rot signature)
     - Page keyed to the requested tmdb/s/e (`embed/tv/{tmdb}/{s}/{e}` or `tmdb={tmdbId}`)
4. **Fixed mapping-cache poisoning** in `getAnizipMapping()`:
   - A failed/empty lookup was cached for the full 30-min TTL AND short-circuited the MAL-id fallback (`return cached.mapping` returned null without trying the second id)
   - Now: hits keep the 30-min TTL; misses are cached only 60s and never skip the remaining id fallbacks; network errors are never cached
5. **Removed the AniList-id guard** from `buildVidsrcTvCandidate()` — MAL-id-only metadata now gets a vidsrc-tv candidate too (previously 2embed-only)
6. **Updated** `getStream()` to build the 2embed candidate in the same `Promise.all` as the others (no added latency)

### 4.2 Frontend (No changes needed)
- Uses existing `streamData?.servers` array
- Server switching works identically
- No new UI elements required

## 5. Tests Performed
### 5.1 Backend API Tests
- **Valid One Piece (MAL 21)**: Returns 2Embed as primary server with correct embedtv URL
- **Valid AoT (MAL 16498)**: Returns 2Embed as primary server with correct embedtv URL
- **Unsupported episode**: Degrades to VidSrc SU (no 2embed candidate)
- **No MAL id**: Resolves via title search → valid embedtv URL (Cowboy Bebop)
- **Dead backend simulation**: Shows error UI with working Retry button

### 5.2 End-to-End Browser Tests
- **Local dev + production `/watch/21/1`**: page renders, 3 server pills (2Embed, VidSrc SU, VidSrc TV), 1122 episodes, player iframe loads
- **2Embed pill click**: iframe loads `embedtv/37854&s=1&e=1` and shows "One Piece (1999) (S01E01)" — correct content, not the old movie artifact
- **Backend retry behaviour** (from the prior watch-page fix, unchanged): sleeping backend → auto-retry renders; dead backend → error UI with working Retry

## 6. Limitations & Remaining Issues
### 6.1 2embed Service Reliability
- **Unofficial host**: no SLA; routes can change without notice (this audit exists because one already did)
- **Inner-player layer**: the embedtv page's own server dropdown (swish/vcr wrappers) cannot be verified server-side
- **Rate limiting**: Not tested under high concurrent load

### 6.2 Provider Ordering (how it actually works)
- **Same-status order**: `SERVER_PREFERENCE = ['vidsrc-tv', 'vidlink', '2embed', 'vidsrc-su']`
- **Probe status overrides preference**: probe-verified `alive` candidates always rank ahead of `unknown` ones (bot-walled / unreachable from our infra); `dead` candidates are dropped
- **Observed production result** (`/api/provider/stream/21/1`): 2Embed leads (probe-verified `alive`), then VidSrc SU (`alive`), then VidSrc TV (403 bot-wall → `unknown`, demoted)
- **Impact**: which server leads depends on live probe results, not the static list — this is the intended fail-soft design

### 6.3 Provider Discovery
- **TMDB-keyed candidates (2embed, vidsrc-tv)**: only built for titles that have valid ani.zip mappings
- **New/unmapped titles**: no 2embed or vidsrc-tv candidate until ani.zip maps them; failed mapping lookups are retried after ~60s (miss TTL), and mapping hits refresh after 30 min — so a newly mapped title starts resolving within about a minute instead of being locked out
- **MAL-keyed fallbacks** (vidlink, vidsrc-su) cover titles ani.zip does not know

## 7. Summary
### ✅ Fixed
- **Root cause**: 2embed's `/embed/anime/` route was broken (served movie artifacts)
- **Solution**: Moved 2embed to TMDB-keyed `/embedtv/` route using existing ani.zip mappings
- **Mapping-cache bug**: failed ani.zip lookups no longer lock a title out of TMDB-keyed servers for 30 minutes or suppress the MAL-id fallback
- **Verification**: All probe + cache regression tests pass; backend API returns correct URLs; live browser shows working player with 2Embed pill active

### ❌ Not Fixed
- **2embed uptime**: unofficial embed host, no SLA — can rot or change routes at any time; the probe detects breakage quickly and the cascade absorbs it
- **Regional access**: bot-walls may block some users (403 → `unknown` status, browser decides)
- **Inner-player layer**: 2embed's own inner wrappers (swish/vcr) can't be probe-verified server-side; the in-player server dropdown is the user-side fallback

### 📌 Final Note
The Watch page now handles 2embed correctly:
1. **No infinite spinner** - retry loop + proper loading state management
2. **Retry buttons work** - `retryKey` in effect deps
3. **Navigation between anime** - `mountedRef` reset per effect
4. **2Embed pill works** - loads correct embedtv URL with valid anime content
5. **Fallback cascade** - probe-verified servers first in SERVER_PREFERENCE order, then `unknown` ones (e.g. verified: 2embed → vidsrc-su → vidsrc-tv on One Piece ep 1)

The fix is minimal, surgical, and preserves all existing KIZORA functionality while eliminating the "loading forever" failure mode.
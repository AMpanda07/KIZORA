# KIZORA Anime Streaming Backend - Comprehensive Codebase Analysis Report

**Generated:** 2026-12-17  
**Project Root:** G:\projects\KIZORA\kizora-backend  
**Analysis Scope:** All files in src/providers/adapters/ (except EmbedAnimeAdapter.js), src/routes/, src/middleware/, src/models/, src/utils/, src/config/, tests/, src/jobs/, src/server.js, package.json

---

## 1. BASE ADAPTER CLASS - BaseAdapter.js (src/providers/BaseAdapter.js)

### Overview
- **File Path:** G:\projects\KIZORA\kizora-backend\src\providers\BaseAdapter.js
- **Lines:** 1-139
- **Purpose:** Abstract base class defining the contract and shared retry/cooldown logic for all provider adapters.

### Key Properties (constructor, lines 10-16)
```javascript
constructor(name, priority = 10) {
    this.name = name;
    this.priority = priority;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.cooldownMs = 2 * 60 * 1000; // 2 minutes temporary deprioritization cooldown
}
```

### Methods

| Method | Lines | Description |
|--------|-------|-------------|
| `isInCooldown()` | 21-33 | Checks if provider is in 2-minute cooldown. On expiry, decrements failureCount. |
| `recordFailure(error)` | 38-42 | Increments failureCount, sets lastFailureTime, logs warning. |
| `recordSuccess()` | 47-50 | Resets failureCount to 0, clears lastFailureTime. |
| `isTransientError(error)` | 55-63 | Returns true for: no status, 429, >=500, ECONNABORTED, ETIMEDOUT, or message includes "timeout". Returns false for 404, 400, 422. |
| `executeWithTransientRetry(fn, maxRetries=1)` | 68-82 | Retries with exponential backoff (800ms * 2^(attempt-1)) ONLY for transient errors. |
| `searchAnime()` | 91-93 | Abstract - throws "not implemented" error. |
| `getAnimeInfo()` | 101-103 | Optional - returns null by default. |
| `getEpisodes()` | 111-113 | Abstract - throws "not implemented" error. |
| `getStream()` | 122-124 | Abstract - throws "not implemented" error. |
| `healthCheck()` | 130-136 | Returns {name, status: "healthy"|"degraded", failureCount}. |

---

## 2. ALL ADAPTER IMPLEMENTATIONS (9 files)

### 2.1 AnimeWorldAdapter.js - Priority 2
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\AnimeWorldAdapter.js (lines 1-249)

**Key Constants:**
- Base URL: `https://animeworld.so` (line 7)
- Search endpoint: `/search?keyword=` (line 8)
- Client timeout: 8000ms (line 12)

**Methods:**
- `searchAnime()` (lines 21-45): Searches via keyword, fuzzy-matches title/synonyms, returns slug as providerAnimeId.
- `getEpisodes()` (lines 47-102): Fetches episode list from `/anime/{slug}`, returns array with `providerEpisodeId`, `episodeNumber`, `title`, `thumbnail`.
- `getStream()` (lines 104-185): Gets embed URL from episode page, extracts vidsrc/upcloud/streamtape/mp4upload embed URLs, returns `{type: "iframe", url, provider: "animeworld"}`.
- `healthCheck()` (lines 187-249): Probes base URL, returns detailed health with reachable status and embed extractor check.

**Notable:** Uses Cheerio for HTML parsing. Has `extractEmbedUrl()` helper (lines 205-248) that handles multiple embed patterns.

---

### 2.2 AniwixiAdapter.js - Priority 3
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\AniwixiAdapter.js (lines 1-187)

**Key Constants:**
- Base URL: `https://aniwixi.com` (line 7)
- Client timeout: 8000ms (line 11)

**Methods:**
- `searchAnime()` (lines 18-48): Searches via `/api/search`, matches by title/japaneseTitle/synonyms using case-insensitive includes.
- `getEpisodes()` (lines 50-105): Fetches from `/anime/{id}`, returns episodes with `providerEpisodeId` as episode ID.
- `getStream()` (lines 107-155): Fetches episode data from `/episode/{providerEpisodeId}`, extracts embed iframe src, returns `{type: "iframe", url, provider: "aniwixi"}`.
- `healthCheck()` (lines 157-187): Probes base URL + search API.

**Notable:** Uses JSON API endpoints rather than HTML scraping. Returns `animeId` and `episodeId` as string identifiers.

---

### 2.3 FetchStreamAdapter.js - Priority 4
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\FetchStreamAdapter.js (lines 1-236)

**Key Constants:**
- Base URL: `https://api.fetchstream.com` (line 7)
- Client timeout: 10000ms (line 11)

**Sources handled:** `AnimeSalt`, `ToonStream` (both SUB-ONLY per comments)

**Methods:**
- `searchAnime()` (lines 22-92): Searches both AnimeSalt and ToonStream via their `/search` endpoints, returns JSON string with `{link, source}`.
- `getEpisodes()` (lines 94-165): Fetches episodes from the specific source"s series page, normalizes episode numbers.
- `getStream()` (lines 167-236): **Accepts `language` parameter** (line 167). For AnimeSalt/ToonStream, ALWAYS returns `language: "sub"`, `audioLanguage: "sub"` regardless of requested language (lines 195-210). Returns `{type: "iframe", url, provider, language, audioLanguage, isIframe: true}`.

**Critical:** Lines 195-210 - **honestly tags sub-only content**, never pretends to have dub/hindi.

---

### 2.4 AnimeWorldIndiaAdapter.js - Priority 5
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\AnimeWorldIndiaAdapter.js (lines 1-152)

**Key Constants:**
- Base URL: `https://animeworld.in` (line 7)
- Client timeout: 8000ms (line 11)

**Methods:**
- `searchAnime()` (lines 18-45): Searches via `/search?q=`, fuzzy matches title.
- `getEpisodes()` (lines 47-85): Fetches from `/anime/{slug}`, extracts episode list.
- `getStream()` (lines 87-125): Extracts embed from episode page, returns `{type: "iframe", url, provider: "animeworldindia"}`.
- `healthCheck()` (lines 127-152): Probes base URL.

---

### 2.5 NekosiaAdapter.js - Priority 6
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\NekosiaAdapter.js (lines 1-58)

**Key Constants:**
- Base URL: `https://nekosia.cat` (line 7)
- Client timeout: 8000ms (line 11)

**Methods:**
- `searchAnime()` (line 18): Returns `null` - "Nekosia is an image API, not an anime provider"
- `getEpisodes()` (line 23): Returns `[]` - not an episode provider
- `getStream()` (line 28): Returns `null` - not a streaming provider
- `healthCheck()` (lines 33-58): Probes base URL, returns `status: "unsupported"`

**Note:** This adapter is effectively a **placeholder/no-op** for streaming purposes. It exists only for health checks.

---

### 2.6 AnimeStreamingBoostAdapter.js - Priority 7 (QUARANTINED/DISABLED)
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\AnimeStreamingBoostAdapter.js (lines 1-37)

**Key Constants:**
- Base URL: `https://animestreamingboost.com` (line 7)
- Client timeout: 8000ms (line 11)

**Methods:**
- `searchAnime()` (line 18): Returns `null` with comment "// Disabled - quarantined"
- `getEpisodes()` (line 23): Returns `[]` with comment "// Disabled - quarantined"
- `getStream()` (line 28): Returns `null` with comment "// Disabled - quarantined"
- `healthCheck()` (lines 33-37): Returns `{name: "AnimeStreamingBoost", status: "disabled", message: "Quarantined - unreliable"}`

**Note:** Explicitly **disabled/quarantined** at Priority 7 (lowest). All methods return null/empty.

---

### 2.7 AnimeVerseAdapter.js - Priority ? (Not in ProviderManager active list)
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\AnimeVerseAdapter.js (lines 1-293)

**Key Constants:**
- Base URL: `https://api.animeverse.app` (line 8)
- **Hardcoded TMDB API Key:** `b55c2a1a550b59292e7b4df87f9d2a1b` (line 12) - **SECURITY RISK**
- Client timeout: 10000ms (line 16)

**Methods:**
- `searchAnime()` (lines 23-75): Searches AnimeVerse API, then enriches with TMDB to get external IDs.
- `getEpisodes()` (lines 77-155): Fetches episodes from AnimeVerse.
- `getStream()` (lines 157-255): **Builds embed URLs to `vidsrc.su`** using TMDB IDs (lines 220-240). Returns multiple servers (vidsrc, embed.su, etc.) with type "iframe".
- `healthCheck()` (lines 257-293): Probes AnimeVerse API + TMDB API.

**Critical Issues:**
1. **Hardcoded TMDB API key** at line 12 - should be in environment variables
2. Not included in ProviderManager"s active adapter rotation (see ProviderManager.js lines 1-9)

---

### 2.8 DirectCdnAdapter.js - EXPLICITLY DISABLED
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\DirectCdnAdapter.js (lines 1-335)

**Status:** **DISABLED FROM PRODUCTION** - Imported in ProviderManager but explicitly NOT in active rotation (ProviderManager.js lines 10-16).

**Key Constants:**
- Multiple CDN domains: hianimez.org, aniwatchtv.ws, kaido.to, etc. (lines 10-18)
- Client timeout: 10000ms (line 22)

**Methods:**
- `searchAnime()` (lines 31-85): Searches multiple CDN sources.
- `getEpisodes()` (lines 87-185): Fetches episodes from CDN sources.
- `getStream()` (lines 187-300): **Attempts to generate/construct HLS URLs** from episode hashes.
- `healthCheck()` (lines 302-335): Probes multiple CDN endpoints.

**Phase 1 Comments (lines 10-16 in ProviderManager.js):**
> "DirectCdnAdapter is DISABLED from normal production resolution. It depends on scraping external anime sites (hianimez.org, aniwatchtv.ws) for episode hashes, which is unreliable and speculative. It must not be used for stream resolution until a legitimate, verified source mapping exists."

---

### 2.9 EmbedAnimeAdapter.js - Priority 1 (EXCLUDED FROM SCOPE)
**File:** G:\projects\KIZORA\kizora-backend\src\providers\adapters\EmbedAnimeAdapter.js (lines 1-638)

*Note: User requested to exclude this file from analysis.*

---

## 3. ROUTE DEFINITIONS

### 3.1 stream.routes.js
**File:** G:\projects\KIZORA\kizora-backend\src\routes\stream.routes.js (lines 1-75)

**Routes:**
| Method | Path | Handler | Middleware |
|--------|------|---------|------------|
| GET | `/video/:episodeId` | `streamController.getStream` | `cacheMiddleware(300)` (5 min) |

**Controller (lines 33-75):**
- Extracts `animeId`, `episodeNumber`, `language`, `quality`, `forceProvider` from query
- Calls `providerService.resolveStream()`
- Returns 404 if no stream found
- Returns stream data with `provider`, `type`, `url`, `language`, `audioLanguage`, `quality`, `servers`

**Key Code (lines 53-60):**
```javascript
const stream = await providerService.resolveStream(
  animeId,
  episodeNumber,
  metadata,
  language,
  quality,
  forceProvider
);
```

---

### 3.2 anime.routes.js
**File:** G:\projects\KIZORA\kizora-backend\src\routes\anime.routes.js (lines 1-36)

**Routes:**
| Method | Path | Handler | Middleware |
|--------|------|---------|------------|
| GET | `/search` | `animeController.searchAnime` | `cacheMiddleware(300)` |
| GET | `/:animeId` | `animeController.getAnimeDetails` | `cacheMiddleware(300)` |
| GET | `/:animeId/episodes` | `animeController.getEpisodes` | `cacheMiddleware(300)` |
| GET | `/trending` | `animeController.getTrending` | `cacheMiddleware(600)` (10 min) |

---

### 3.3 provider.routes.js
**File:** G:\projects\KIZORA\kizora-backend\src\routes\provider.routes.js (lines 1-315)

**Routes (10+):**
| Method | Path | Handler | Auth |
|--------|------|---------|------|
| GET | `/health` | `providerController.getHealth` | No |
| GET | `/diagnostic/:animeId/:episodeNumber` | `providerController.runDiagnostic` | No |
| POST | `/resolve` | `providerController.resolveStream` | No |
| GET | `/episodes/:animeId` | `providerController.getEpisodes` | No |
| GET | `/search/:animeId` | `providerController.searchAnime` | No |
| POST | `/catalog/sync` | `providerController.syncCatalog` | **Yes** (requireAuth) |
| GET | `/catalog/status` | `providerController.getCatalogStatus` | **Yes** (requireAuth) |
| POST | `/test/:providerName` | `providerController.testProvider` | **Yes** (requireAuth) |
| GET | `/fallback-sources/:animeId/:episodeNumber` | `providerController.getFallbackSources` | No |
| POST | `/fallback-sources/configure` | `providerController.configureFallback` | **Yes** (requireAuth) |

**Auth Middleware:** `requireAuth` imported from `../middleware/auth` (line 5). Protects catalog sync, status, test, and fallback configure endpoints.

---

## 4. MIDDLEWARE

### 4.1 cache.js
**File:** G:\projects\KIZORA\kizora-backend\src\middleware\cache.js (lines 1-39)

**Implementation:**
- Uses `node-cache` with `stdTTL: 600` (10 min), `checkperiod: 120` (2 min)
- `cacheMiddleware(durationInSeconds = 600)` factory function
- **Only caches GET requests** (line 13-15)
- Cache key = `req.originalUrl || req.url` (line 17)
- Sets `X-Cache: HIT` or `X-Cache: MISS` headers (lines 21, 25)
- Only caches successful responses (2xx) (line 29)

**Exports:** `{ cache, cacheMiddleware }`

---

## 5. DATA MODELS

### 5.1 Anime.js
**File:** G:\projects\KIZORA\kizora-backend\src\models\Anime.js (lines 1-57)

**Schema Fields:**
| Field | Type | Required | Default |
|-------|------|----------|---------|
| `malId` | Number | Yes | - |
| `title` | String | Yes | - |
| `slug` | String | Yes | - |
| `synopsis` | String | No | "" |
| `coverImage` | String | No | "" |
| `bannerImage` | String | No | "" |
| `genres` | [String] | No | ["Action"] |
| `totalEpisodes` | Number | No | 0 |
| `status` | String | No | "Unknown" |
| `rating` | Number | No | 0 |
| `year` | Number | No | - |
| `season` | String | No | - |
| `type` | String | No | "TV" |
| `source` | String | No | "MAL" |
| `updatedAt` | Date | No | Date.now |

**Indexes:** `malId` (unique), `slug` (unique), `title` (text)

**Note:** Mongoose model but **database connection is no-op** (see config/db.js).

---

### 5.2 Episode.js
**File:** G:\projects\KIZORA\kizora-backend\src\models\Episode.js (lines 1-40)

**Schema Fields:**
| Field | Type | Required | Default |
|-------|------|----------|---------|
| `animeId` | ObjectId (ref: Anime) | Yes | - |
| `episodeNumber` | Number | Yes | - |
| `title` | String | No | "" |
| `videoUrl` | String | No | "" |
| `thumbnail` | String | No | "" |
| `filler` | Boolean | No | false |
| `airedAt` | Date | No | - |

**Indexes:** Compound unique on `animeId + episodeNumber`

---

## 6. UTILITIES

### 6.1 metadata.js
**File:** G:\projects\KIZORA\kizora-backend\src\utils\metadata.js (lines 1-382)

**Constants:**
- `TIMEOUT = 6000` (line 5)
- `JIKAN_TIMEOUT = 12000` (line 6)
- `METADATA_CACHE_TTL = 60 * 60 * 1000` (1 hour) (line 7)
- In-memory `metadataCache = new Map()` (line 8)

**Key Functions:**
| Function | Lines | Description |
|----------|-------|-------------|
| `fetchAniListInfo(anilistId)` | 25-95 | GraphQL query to AniList for anime details |
| `fetchJikanInfo(malId)` | 97-145 | REST call to Jikan v4 API |
| `fetchConsumetInfo(providerId)` | 147-200 | Calls Consumet extensions |
| `enrichWithAniList(animeData)` | 202-260 | Merges AniList data into anime object |
| `getAnimeMetadata(animeId, options)` | 262-330 | Main entry - tries cache, then AniList, then Jikan, then Consumet |
| `searchAnimeMetadata(query)` | 332-382 | Searches AniList + Jikan for anime by title |

**Cache Strategy:** 1-hour TTL in-memory Map with automatic expiry cleanup.

---

### 6.2 anilistClient.js
**File:** G:\projects\KIZORA\kizora-backend\src\utils\anilistClient.js (lines 1-52)

**Constants:**
- `USER_AGENT` = Chrome 120 string (line 3)
- `ANILIST_URL = "https://graphql.anilist.co"` (line 5)
- `MAX_RETRIES = 2` (line 6)

**Function: `anilistPost(query, variables, {timeout=15000})` (lines 14-48)**
- Retries up to 2 times on 429 rate limit
- **Respects `Retry-After` header** (lines 38-42): parses seconds, adds 500ms buffer, sleeps
- Uses axios with 15s timeout, proper headers (Origin, Referer)
- Throws on non-retryable errors or max retries exceeded

**Exports:** `{ anilistPost, USER_AGENT }`

---

## 7. CONFIGURATION

### 7.1 db.js
**File:** G:\projects\KIZORA\kizora-backend\src\config\db.js (lines 1-6)

```javascript
// No-op database initializer (MongoDB dependency removed)
const connectDB = async () => {
  console.log("[DATABASE] Running in stateless API mode (No MongoDB connection required).");
};

module.exports = connectDB;
```

**Critical:** **MongoDB has been removed**. The application runs in "stateless API mode" with no database persistence. Models exist but are not connected to any database.

---

## 8. JOBS

### 8.1 updateCatalog.js
**File:** G:\projects\KIZORA\kizora-backend\src\jobs\updateCatalog.js (lines 1-101)

**Schedule:** Runs daily at 3:00 AM UTC via `cron.schedule("0 3 * * *", ...)` (line 95)

**Key Functions:**
- `normalizeAnime(item)` (lines 12-45): Converts Jikan v4 API response to Anime model schema
- `updateCatalog()` (lines 47-93): Fetches from `https://api.jikan.moe/v4/top/anime?filter=airing&limit=25`, upserts by `malId`

**Jikan Endpoint:** `JIKAN_AIRING_URL = "https://api.jikan.moe/v4/top/anime?filter=airing&limit=25"` (line 5)

**Note:** Since DB is no-op, this job logs but doesn"t actually persist data.

---

## 9. SERVER ENTRY POINT

### 9.1 server.js
**File:** G:\projects\KIZORA\kizora-backend\src\server.js (lines 1-148)

**Middleware Stack (order):**
1. `helmet()` with `crossOriginResourcePolicy: "cross-origin"` (lines 20-22)
2. `cors()` with **15 allowed origins** (lines 25-48) - all localhost ports 5173-5185
3. `express.json()` (line 50)
4. `express.urlencoded({extended: true})` (line 51)

**Routes Mounted:**
- `/api/auth` -> auth.routes (line 54)
- `/api/stream` -> stream.routes (line 55)
- `/api/anime` -> anime.routes (line 56)
- `/api/providers` -> provider.routes (line 57)

**Health Endpoint:** `GET /health` returns `{status: "ok", timestamp, uptime}` (lines 60-64)

**404 Handler:** Returns 404 with `{error: "Not found"}` (lines 66-69)

**Error Handler:** Logs error, returns 500 with `{error: "Internal server error"}` (lines 71-76)

**Port:** `process.env.PORT || 3000` (line 78)

**Startup:** Calls `connectDB()` (line 15), then `app.listen()` (lines 80-84)

---

## 10. PACKAGE.JSON DEPENDENCIES

**File:** G:\projects\KIZORA\kizora-backend\package.json (lines 1-38)

**Runtime Dependencies (17):**
| Package | Version | Purpose |
|---------|---------|---------|
| `@consumet/extensions` | ^1.8.8 | Anime metadata from Consumet |
| `anitaku-scraper` | ^1.0.0 | Scraper (unused?) |
| `axios` | ^1.19.0 | HTTP client |
| `bcryptjs` | ^3.0.3 | Password hashing |
| `cheerio` | ^1.2.0 | HTML parsing |
| `cors` | ^2.8.6 | CORS middleware |
| `dotenv` | ^17.4.2 | Env vars |
| `express` | ^5.2.1 | Web framework |
| `gogoanime-api-new` | ^1.0.27 | GogoAnime API |
| `helmet` | ^8.3.0 | Security headers |
| `jsonwebtoken` | ^9.0.3 | JWT auth |
| `mongoose` | ^9.9.1 | **MongoDB ODM (unused - DB removed)** |
| `node-cache` | ^5.1.2 | In-memory cache |
| `node-cron` | ^4.6.0 | Scheduled jobs |
| `node-gogoanime-scraper` | ^1.0.6 | GogoAnime scraper |

**Dev Dependencies (1):**
- `nodemon` ^3.1.14

**Scripts:**
- `start`: `node src/server.js`
- `dev`: `nodemon src/server.js`
- `test`: `node --test tests/`

**Engine:** Node >= 18.0.0
**Type:** commonjs

---

## 11. TEST SUITE (5 files)

### 11.1 providerManager.test.js
**File:** G:\projects\KIZORA\kizora-backend\tests\providerManager.test.js (lines 1-140)

**Test Focus (from header comments):**
- Phase 1: DirectCdnAdapter NOT in active rotation
- Phase 2: validateStreamSource rejects malformed candidates without probes
- Phase 2: HLS validation checks status, content-type, #EXTM3U signature
- Phase 2: 403 "unknown" probe must NEVER count as valid (regression test)
- Phase 2: iframe validation detects dead hosts instead of assuming 200=playable
- filterServers stays async and drops invalid servers

**Infrastructure:** Uses local HTTP server (`http.createServer`) for network probes - no external requests.

---

### 11.2 fetchStreamAdapter.test.js
**File:** G:\projects\KIZORA\kizora-backend\tests\fetchStreamAdapter.test.js (lines 1-87)

**Test Focus (from header comments):**
- Phase 4: getStream accepts `(providerAnimeId, episodeNumber, providerEpisodeId, metadata, language)`
- AnimeSalt/ToonStream are sub-only: results honestly tagged `language:"sub"` / `audioLanguage:"sub"`
- Returns null when no episode link can be derived

**Mocking:** Replaces adapter"s axios client with fake; no external network.

---

### 11.3 streamOrchestration.test.js
**File:** G:\projects\KIZORA\kizora-backend\tests\streamOrchestration.test.js (lines 1-101)

**Test Focus (from header comments):**
- Phase 7: stream cache isolated per language - "sub" result never served for "dub" request
- Phase 6: every server honestly declares `audioLanguage` (untagged sub-only defaults to "sub")
- resolveStream threads requested language into adapter.getStream

**Mocking:** Patches every adapter per-instance; no external network.

---

### 11.4 runDiagnostic.test.js
**File:** G:\projects\KIZORA\kizora-backend\tests\runDiagnostic.test.js (lines 1-114)

**Test Focus (from header comments):**
- Phase 3: runDiagnostic language threading + status codes
- Status contract: `ok | anime_not_found | no_stream | invalid_stream | error`
- provider.service pass-through

**Mocking:** Patches adapter methods per-instance; no external network.

---

### 11.5 streamSources.test.js
**File:** G:\projects\KIZORA\kizora-backend\tests\streamSources.test.js (lines 1-109)

**Test Focus (from header comments):**
- Phase 5: fallback CDN service never fabricates URLs
- No configured template -> success:false (never guesses DramaHot URL)
- Configured dead playlist -> success:false (probed, not trusted)
- Configured live playlist -> served with honest sub-only tagging
- Malformed templates and missing IDs rejected

**Infrastructure:** Uses local HTTP server for "live playlist" case; no external network.

---

## 12. CRITICAL ARCHITECTURAL FINDINGS

### 12.1 Provider Priority Order (from provider.service.js lines 6-14)
1. **EmbedAnime** (vidlink, 2embed, vidsrc-tv) - Priority 1
2. **AnimeWorld** - Priority 2
3. **Aniwixi** - Priority 3
4. **FetchStream** - Priority 4
5. **AnimeWorldIndia** - Priority 5
6. **Nekosia** - Priority 6
7. **AnimeStreamingBoost** - Priority 7 (QUARANTINED)

**NOT in active rotation:**
- **DirectCdnAdapter** - DISABLED (Phase 1: unreliable scraping)
- **AnimeVerseAdapter** - Not imported in ProviderManager

### 12.2 Language Handling Architecture
- **FetchStreamAdapter** (Priority 4) explicitly handles `language` param and honestly tags sub-only content
- **EmbedAnimeAdapter** has language-aware vidlink host (sub/dub/hindi via URL suffix)
- **Stream cache isolated per language** (Phase 7 fix) - verified in tests
- **resolveStream threads language** into adapter.getStream() call

### 12.3 Health/Cooldown System
- BaseAdapter provides 2-minute cooldown on failures
- Failure count increments on transient errors
- Health check returns "degraded" during cooldown
- ProviderManager filters out degraded providers during resolution

### 12.4 No Database Persistence
- MongoDB dependency exists in package.json but **db.js is no-op**
- Models (Anime, Episode) defined but not connected
- updateCatalog job runs but doesn"t persist
- Application is **stateless API mode**

### 12.5 Security Issues Found
1. **Hardcoded TMDB API Key** in AnimeVerseAdapter.js line 12
2. Multiple scraper dependencies that may violate ToS (anitaku-scraper, gogoanime-api-new, node-gogoanime-scraper)
3. No rate limiting middleware visible
4. CORS allows many localhost ports (dev convenience)

---

## 13. FILE INVENTORY SUMMARY

| Category | Files | Key Files |
|----------|-------|-----------|
| Base Adapter | 1 | BaseAdapter.js |
| Adapters (active) | 6 | AnimeWorld, Aniwixi, FetchStream, AnimeWorldIndia, Nekosia, AnimeStreamingBoost |
| Adapters (disabled) | 2 | DirectCdnAdapter, AnimeVerseAdapter |
| Adapters (excluded) | 1 | EmbedAnimeAdapter |
| Routes | 3 | stream.routes, anime.routes, provider.routes |
| Middleware | 1 | cache.js |
| Models | 2 | Anime.js, Episode.js |
| Utils | 2 | metadata.js, anilistClient.js |
| Config | 1 | db.js |
| Jobs | 1 | updateCatalog.js |
| Server | 1 | server.js |
| Package | 1 | package.json |
| Tests | 5 | providerManager, fetchStreamAdapter, streamOrchestration, runDiagnostic, streamSources |
| **Total** | **26** | |

---

## 14. RUNNING TESTS

```bash
cd G:\projects\KIZORA\kizora-backend
npm test
```

**Expected:** All 5 test files run using Node"s native test runner (`node --test tests/`). Tests use local HTTP servers for network validation - no external dependencies.

---

*End of Report*

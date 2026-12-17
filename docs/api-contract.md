# KIZORA API Contract

**Date**: 2026-12-16  
**Version**: 1.0  
**Base URL**: `/api/provider` (production: `https://kizora-9eku.onrender.com/api/provider`)  
**Auth**: Public (no auth required for stream endpoints)

---

## Endpoints Overview

| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/health` | GET | Service health check | Public |
| `/stream/:animeId/:episodeNumber` | GET | Resolve stream sources for episode | Public |
| `/servers/:animeId/:episodeNumber` | GET | List available servers for episode | Public |
| `/invalidate/:animeId/:episodeNumber` | POST | Invalidate stream cache | Public |
| `/info/:animeId` | GET | Anime metadata + episodes | Public |
| `/search` | GET | Search anime by query | Public |
| `/trending` | GET | Trending/recommendations | Public |
| `/schedule` | GET | Weekly airing schedule | Public |
| `/test/:animeId/:episodeNumber` | GET | **Dev only** — Provider diagnostic | Public (dev) |
| `/catalog/sync` | POST | Sync anime catalog from AniList | **Protected** |

---

## Core Stream Endpoints

### 1. Resolve Stream Sources

**Endpoint**: `GET /api/provider/stream/:animeId/:episodeNumber`

**Description**: Resolves playable stream sources for a specific episode across all providers with sequential fallback.

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `animeId` | string | Yes | AniList ID (e.g., `16498`) |
| `episodeNumber` | integer | Yes | Episode number (1-based, >= 1) |

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `language` | string | No | `sub` | Audio language: `sub`, `dub`, `hindi` |
| `server` | string | No | — | Force specific provider (e.g., `embeds`) |

**Response (Success — 200)**:
```json
{
  "success": true,
  "animeId": "16498",
  "episodeNumber": 1,
  "provider": "embeds",
  "language": "dub",
  "url": "https://vidlink.pro/anime/16498/1/dub",
  "type": "iframe",
  "isIframe": true,
  "sources": [
    { "url": "https://vidlink.pro/anime/16498/1/dub", "isM3U8": false }
  ],
  "servers": [
    {
      "id": "vidlink",
      "name": "Vidlink",
      "url": "https://vidlink.pro/anime/16498/1/dub",
      "type": "iframe",
      "isIframe": true,
      "audioLanguage": "dub"
    },
    {
      "id": "2embed",
      "name": "2Embed",
      "url": "https://2embed.cc/embed/...",
      "type": "iframe",
      "isIframe": true,
      "audioLanguage": "sub"
    }
  ],
  "subtitles": {
    "en": "https://example.com/subs/en.vtt",
    "es": "https://example.com/subs/es.vtt"
  }
}
```

**Response Fields**:
| Field | Type | Description |
|-------|------|-------------|
| `success` | boolean | Always `true` on 200 |
| `animeId` | string | Echo of requested animeId |
| `episodeNumber` | integer | Echo of requested episode |
| `provider` | string | Provider that resolved the stream |
| `language` | string | Resolved language (may differ from requested if fallback) |
| `url` | string | Primary playable URL |
| `type` | string | `iframe`, `hls`, `mp4`, `video`, `direct` |
| `isIframe` | boolean | True if embed iframe, false for direct video/HLS |
| `sources` | array | Alternate sources (HLS playlists, etc.) |
| `servers` | array | All available servers for manual switching |
| `subtitles` | object | Language → VTT URL mapping |

**Server Object**:
| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Internal identifier |
| `name` | string | Display name |
| `url` | string | Stream URL |
| `type` | string | `iframe`, `hls`, `mp4` |
| `isIframe` | boolean | Embed flag |
| `audioLanguage` | string | `sub`, `dub`, `hindi` |

**Error Responses**:

| Status | Code | Message | Cause |
|--------|------|---------|-------|
| 400 | `INVALID_EPISODE_NUMBER` | Invalid episode number: X | Non-numeric or < 1 |
| 404 | `EPISODE_STREAM_UNAVAILABLE` | No playable stream available... | All providers + HLS failed |
| 500 | `SERVER_ERROR` | Internal server error | Unexpected exception |

**Example Error (404)**:
```json
{
  "success": false,
  "error": {
    "code": "EPISODE_STREAM_UNAVAILABLE",
    "message": "No playable stream available for Episode 1 of \"Attack on Titan\".",
    "animeId": "16498",
    "episodeNumber": 1
  },
  "attempted": [
    { "provider": "embeds", "status": "invalid_stream" },
    { "provider": "animeworld", "status": "anime_not_found" },
    { "provider": "hls-cdn", "status": "fallback-attempted" }
  ]
}
```

---

### 2. List Available Servers

**Endpoint**: `GET /api/provider/servers/:animeId/:episodeNumber`

**Description**: Lightweight check returning only providers that successfully resolve the episode (language-aware).

**Path Parameters**: Same as stream endpoint.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `language` | string | No | `sub` | Filter servers by audio language |

**Response (200)**:
```json
{
  "success": true,
  "animeId": "16498",
  "episodeNumber": 1,
  "servers": [
    {
      "id": "embeds",
      "name": "Embeds",
      "available": true,
      "priority": 1
    }
  ]
}
```

**Note**: Runs diagnostic internally but returns only successful providers. Used by frontend for server picker.

---

### 3. Invalidate Stream Cache

**Endpoint**: `POST /api/provider/invalidate/:animeId/:episodeNumber`

**Description**: Clears cached stream resolution for a specific episode/language.

**Path Parameters**: Same as stream endpoint.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `language` | string | No | `sub` | Language cache key to invalidate |

**Response (200)**:
```json
{
  "success": true,
  "message": "Cache invalidated for anime 16498 Ep 1 lang dub"
}
```

---

## Metadata Endpoints

### 4. Anime Info

**Endpoint**: `GET /api/provider/info/:animeId`

**Description**: Returns anime metadata from AniList with Jikan/Consumet fallbacks.

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `animeId` | string | Yes | AniList ID |

**Response (200)**:
```json
{
  "id": "16498",
  "malId": 16498,
  "title": "Attack on Titan",
  "japaneseTitle": "進撃の巨人",
  "synopsis": "Several hundred years ago...",
  "coverImage": "https://s4.anilist.co/file/...",
  "bannerImage": "https://s4.anilist.co/file/...",
  "genres": ["Action", "Drama", "Fantasy"],
  "totalEpisodes": 87,
  "status": "FINISHED",
  "format": "TV",
  "score": 89,
  "season": "WINTER",
  "seasonYear": 2013,
  "episodes": [
    { "id": "1", "number": 1, "title": "To You, in 2000 Years" },
    { "id": "2", "number": 2, "title": "That Day" }
  ]
}
```

**Caching**: 1-hour in-memory cache in `metadata.js`. Cached per animeId.

---

### 5. Search Anime

**Endpoint**: `GET /api/provider/search`

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` | string | Yes | Search query (min 2 chars) |

**Response (200)**:
```json
{
  "success": true,
  "results": [
    {
      "id": "16498",
      "title": "Attack on Titan",
      "coverImage": "https://...",
      "year": 2013,
      "format": "TV",
      "status": "FINISHED"
    }
  ]
}
```

---

### 6. Trending / Recommendations

**Endpoint**: `GET /api/provider/trending`

**Response (200)**:
```json
{
  "success": true,
  "results": [
    { "id": "16498", "title": "Attack on Titan", "coverImage": "...", "score": 89 },
    { "id": "21", "title": "One Piece", "coverImage": "...", "score": 90 }
  ]
}
```

---

### 7. Weekly Schedule

**Endpoint**: `GET /api/provider/schedule`

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `weekOffset` | integer | No | 0 | Weeks from current (negative = past) |

**Response (200)**:
```json
{
  "success": true,
  "week": "2026-12-14 to 2026-12-20",
  "schedule": {
    "Monday": [
      { "id": "123", "title": "Solo Leveling S2", "episode": 12, "time": "17:00" }
    ],
    "Tuesday": [...]
  }
}
```

---

## Dev-Only Diagnostic Endpoint

### 8. Provider Diagnostic

**Endpoint**: `GET /api/provider/test/:animeId/:episodeNumber`

**Description**: Runs full provider rotation for a single episode/language and returns detailed results per provider. **Returns 404 in production** (`NODE_ENV === 'production'`).

**Path Parameters**: Same as stream endpoint.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `language` | string | No | `sub` | Language to test |

**Response (200)**:
```json
{
  "animeId": "16498",
  "episodeNumber": 1,
  "language": "dub",
  "results": [
    {
      "provider": "embeds",
      "priority": 1,
      "success": true,
      "status": "ok",
      "latencyMs": 6026,
      "language": "dub",
      "streamUrl": "https://vidlink.pro/anime/16498/1/dub",
      "error": null
    },
    {
      "provider": "animeworld",
      "priority": 2,
      "success": false,
      "status": "invalid_stream",
      "latencyMs": 1435,
      "language": "dub",
      "streamUrl": "https://play.zephyrflick.top/video/...",
      "error": "Stream candidate failed validation"
    },
    {
      "provider": "aniwixi",
      "priority": 3,
      "success": false,
      "status": "anime_not_found",
      "latencyMs": 2006,
      "language": "dub",
      "streamUrl": null,
      "error": "Provider could not map this anime"
    }
  ]
}
```

**Result Status Values**:
| Status | Meaning |
|--------|---------|
| `ok` | Provider resolved and validated successfully |
| `invalid_stream` | Provider returned URL but validation failed |
| `anime_not_found` | Provider could not map the anime ID |
| `no_stream` | Provider mapped anime but no stream for episode |
| `error` | Provider threw exception |

---

## Protected Endpoints (Auth Required)

### 9. Catalog Sync

**Endpoint**: `POST /api/provider/catalog/sync`

**Headers**: `Authorization: Bearer <token>`

**Description**: Triggers full anime catalog sync from AniList (top airing). Currently writes to in-memory cache only (MongoDB removed).

**Response (200)**:
```json
{
  "success": true,
  "synced": 25,
  "message": "Catalog synced from AniList (top 25 airing)"
}
```

---

### 10. Fallback HLS Config

**Endpoint**: `GET /api/provider/fallback/config`  
**Endpoint**: `POST /api/provider/fallback/config`

**Headers**: `Authorization: Bearer <token>`

**Description**: Manage HLS CDN fallback template.

**GET Response (200)**:
```json
{
  "success": true,
  "template": "https://cdn.example.com/anilist/{animeId}/{episode}.m3u8",
  "configured": true
}
```

**POST Body**:
```json
{
  "template": "https://cdn.example.com/anilist/{animeId}/{episode}.m3u8"
}
```

**Template Placeholders**: `{animeId}`, `{episode}`

---

## Health Check

### 11. Service Health

**Endpoint**: `GET /health` (also available at `/api/provider/health` via provider routes)

**Response (200)**:
```json
{
  "status": "ok",
  "service": "KIZORA API",
  "timestamp": "2026-12-16T20:11:32.252Z"
}
```

**Properties**:
- Always returns 200 (no dependencies)
- Used by Render for liveness probes
- No auth required

---

## Rate Limiting

**Current**: None implemented at API level.  
**Provider-level**: Cooldown-based (5 min default) in ProviderManager.  
**Recommended**: Add per-IP rate limiting for `/stream` and `/test` endpoints in production.

---

## CORS Policy

**Allowed Origins**:
- `http://localhost:5173`, `5176`, `5178`, `5182`, `5183`, `5185` (and 127.0.0.1 equivalents)
- `https://kizora-zeta.vercel.app`
- **Any `*.vercel.app` origin** (dynamic check: `origin.endsWith('.vercel.app')`)
- Configurable via `FRONTEND_URL` env var (comma-separated)

**Credentials**: Enabled (`credentials: true`)

---

## Response Headers

| Header | Value |
|--------|-------|
| `Content-Type` | `application/json` |
| `X-Content-Type-Options` | `nosniff` (via Vercel) |
| `X-Frame-Options` | `DENY` (via Vercel) |
| `X-XSS-Protection` | `1; mode=block` (via Vercel) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` (via Vercel) |
| `Cache-Control` | **Not set** on stream endpoints (SW caches indefinitely) |

---

## Versioning

**Current**: No URL versioning (`/api/provider/...`).  
**Strategy**: Backward-compatible additions only. Breaking changes → new endpoint.

---

## Client Integration Guide

### Frontend Fetch Pattern (Watch.jsx)

```javascript
const apiUrl = '/api/provider';
const epNum = Math.max(1, parseInt(episodeId, 10) || 1);
const streamUrl = `${apiUrl}/stream/${animeId}/${epNum}?language=${audioLanguage}`;

const response = await fetch(streamUrl, {
  headers: { 'Accept': 'application/json' },
  signal: controller.signal  // 12s timeout via AbortController
});

if (!response.ok) throw new Error(`Failed to fetch stream: ${response.status}`);
const data = await response.json();
if (!data.success) throw new Error(data.error?.message || 'No stream available');
```

### Retry Logic (Implemented in Watch.jsx)

- 3 attempts max
- 12s timeout per attempt (`AbortController`)
- 2s delay on `AbortError` (Render cold start)
- `retryKey` state forces full re-fetch on manual retry

### Language Switching

```javascript
// User selects dub/hindi
setAudioLanguage('dub');  // Triggers Effect 2 re-fetch with ?language=dub
```

### Server Switching

```javascript
// Manual server pick (disables auto-fallback)
handleServerSwitch(server);  // Updates streamData.url → key={videoUrl} changes → player remounts
```

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-12-16 | Initial contract documentation |

---

## OpenAPI / Swagger

Not currently generated. Recommended: add `@asteasolutions/zod-to-openapi` + `swagger-ui-express` for interactive docs.
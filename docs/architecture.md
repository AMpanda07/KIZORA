# KIZORA System Architecture

**Date**: 2026-12-16  
**Version**: 1.0  
**Status**: Production-deployed

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT (Browser)                                    │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                    React 18 + Vite SPA (kizora-frontend)                 │   │
│  │  • Watch.jsx — Player page (iframe/HLS/video, episode switching)        │   │
│  │  • HlsPlayer.jsx — hls.js wrapper (bounded retries, cleanup)            │   │
│  │  • EpisodeSelector — Virtualized episode list (50-ep chunks)             │   │
│  │  • SettingsProvider — localStorage persistence (theme, theater, subs)    │   │
│  │  • Service Worker (sw.js) — Static + API caching (network-first)        │   │
│  └────────────────────────────────┬────────────────────────────────────────┘   │
│                                   │ HTTPS                                        │
│                                   ▼                                              │
└─────────────────────────────────────────────────────────────────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    ▼                             ▼
          ┌───────────────────┐          ┌───────────────────┐
          │   VERCEL (CDN)    │          │   RENDER (API)    │
          │  kizora-frontend  │          │  kizora-backend   │
          │  Static Build     │          │  Node.js/Express  │
          │  vercel.json      │          │  server.js        │
          └───────────────────┘          └───────────────────┘
                                                │
                    ┌───────────────────────────┼───────────────────────────┐
                    ▼                           ▼                           ▼
          ┌───────────────────┐      ┌───────────────────┐      ┌───────────────────┐
          │   AniList GraphQL │      │  Embed Providers  │      │   HLS CDN (opt)   │
          │   (Metadata)      │      │  (vidlink, etc.)  │      │   FALLBACK_HLS    │
          └───────────────────┘      └───────────────────┘      └───────────────────┘
```

---

## Backend Architecture (kizora-backend)

### Module Structure

```
kizora-backend/
├── src/
│   ├── server.js                 # Express app, CORS, routes, health
│   ├── config/
│   │   └── db.js                 # MongoDB connection (catalog only)
│   ├── controllers/
│   │   └── stream.controller.js  # Stream resolution, validation, fallback
│   ├── middleware/
│   │   └── cache.js              # Express cache middleware
│   ├── models/
│   │   ├── Anime.js              # MongoDB catalog model
│   │   └── Episode.js            # MongoDB episode model
│   ├── providers/
│   │   ├── ProviderManager.js    # Orchestration, rotation, cache, health
│   │   ├── BaseAdapter.js        # Base class: health, retry, cooldown
│   │   ├── embedBlocklist.js     # Shared dead-host blocklist
│   │   └── adapters/
│   │       ├── EmbedAnimeAdapter.js       # P1 - vidlink, 2embed, vidsrc
│   │       ├── AnimeWorldAdapter.js       # P2 - animeworld-api.vercel.app
│   │       ├── AniwixiAdapter.js          # P3 - aniwixi.xyz WP REST
│   │       ├── FetchStreamAdapter.js      # P4 - fetch-stream.vercel.app
│   │       ├── AnimeWorldIndiaAdapter.js  # P5 - configurable
│   │       ├── NekosiaAdapter.js          # P6 - image API only
│   │       ├── AnimeStreamingBoostAdapter.js # P7 - quarantined
│   │       └── AnimeVerseAdapter.js       # P8 - static site overlay
│   ├── routes/
│   │   ├── provider.routes.js    # /api/provider/* (stream, diagnostic, info)
│   │   ├── stream.routes.js      # /api/stream/video/:id (local video)
│   │   ├── anime.routes.js       # /api/anime/* (MongoDB catalog)
│   │   └── auth.routes.js        # /api/auth/* (auth)
│   ├── services/
│   │   ├── provider.service.js   # Thin delegation to ProviderManager
│   │   └── streamSources.js      # HLS CDN fallback logic
│   ├── utils/
│   │   ├── anilistClient.js      # AniList GraphQL client
│   │   └── metadata.js           # Anime info with fallback
│   └── scripts/
│       ├── verify-production.js  # 13-check verification harness
│       └── verification-report.json # Latest run results
├── tests/
│   ├── providerManager.test.js
│   ├── streamOrchestration.test.js
│   ├── runDiagnostic.test.js
│   ├── fetchStreamAdapter.test.js
│   └── streamSources.test.js
├── package.json
└── vercel.json                   # Vercel deployment config
```

### Request Flow: Stream Resolution

```
GET /api/provider/stream/16498/1?language=dub
         │
         ▼
┌────────────────────────────────────────────┐
│ StreamController.getLiveStreamSources()    │
│  1. Validate params (animeId, episodeNum)  │
│  2. Fetch anime metadata (AniList)         │
│  3. providerService.resolveStream()        │
└────────────────────┬───────────────────────┘
                     │
                     ▼
┌────────────────────────────────────────────┐
│ ProviderManager.resolveStream()            │
│  1. Check cache: stream:16498:1:dub:default │
│  2. If miss: iterate adapters by priority  │
│     For each adapter:                      │
│       a. adapter.getStream(animeId, ep,    │
│              providerEpId, language)       │
│       b. Validate returned URL             │
│       c. If valid → cache & return         │
│       d. If invalid → next adapter         │
│  3. If all fail → return failure           │
└────────────────────┬───────────────────────┘
                     │
         ┌───────────┴───────────┐
         ▼                       ▼
   ┌──────────┐            ┌──────────┐
   │ SUCCESS  │            │  FAIL    │
   └────┬─────┘            └────┬─────┘
        │                       │
        ▼                       ▼
┌───────────────┐       ┌───────────────┐
│ Validate URL  │       │ HLS CDN       │
│ vs blocklist  │       │ Fallback      │
│ Promote valid │       │ (getStream    │
│ server from   │       │  Source)      │
│ servers[]     │       └───────┬───────┘
└───────┬───────┘               │
        │                       ▼
        │               ┌───────────────┐
        │               │ Success?      │
        │               └───────┬───────┘
        │                       │
        └───────────┬───────────┘
                    ▼
         ┌────────────────────┐
         │ JSON Response      │
         │ { success, url,   │
         │   type, servers,  │
         │   subtitles, ...} │
         └────────────────────┘
```

### Provider Manager — Core Orchestration

**File**: `kizora-backend/src/providers/ProviderManager.js`

**Key Responsibilities**:
1. **Adapter Registration** — Singleton instances, priority-sorted
2. **Cache Management** — Per-episode, per-language, per-quality
3. **Health State Machine** — HEALTHY → DEGRADED → UNAVAILABLE → DISABLED
4. **Cooldown Logic** — Failed providers cooled down (default 5 min)
5. **Stale-Response Guard** — Validates before caching
6. **Diagnostic Runner** — Powers `/api/provider/test/:animeId/:ep`

**Cache Key Schema**: `stream:{animeId}:{episodeNumber}:{language}:{quality}`

**Health States**:
| State | Trigger | Recovery |
|-------|---------|----------|
| HEALTHY | Successful resolution | — |
| DEGRADED | 1+ failures, cooldown active | Auto after cooldown |
| UNAVAILABLE | Repeated failures | Manual or extended cooldown |
| DISABLED | Explicit (e.g., AnimeStreamingBoost) | Code change |
| UNKNOWN | Not yet tested | First request |

---

## Frontend Architecture (kizora-frontend)

### Module Structure

```
kizora-frontend/
├── public/
│   ├── sw.js              # Service Worker (static + API caching)
│   ├── manifest.json      # PWA manifest
│   ├── kizora.css         # Global styles (copied to dist)
│   └── icons/             # PWA icons
├── src/
│   ├── main.jsx           # Entry, providers, router
│   ├── App.jsx            # Routes + layout
│   ├── pages/
│   │   ├── Watch.jsx      # **Main player page** (719 lines)
│   │   ├── AnimeDetails.jsx
│   │   ├── Home.jsx
│   │   ├── Search.jsx
│   │   ├── Schedule.jsx
│   │   └── ...
│   ├── components/
│   │   ├── common/
│   │   │   ├── HlsPlayer.jsx      # hls.js wrapper
│   │   │   ├── Spinner.jsx
│   │   │   └── ErrorState.jsx
│   │   ├── domain/
│   │   │   └── EpisodeList.jsx    # EpisodeSelector (virtualized)
│   │   └── ui/                    # Reusable UI primitives
│   ├── providers/
│   │   ├── SettingsProvider.jsx   # localStorage settings
│   │   └── ThemeProvider.jsx      # Dark/light theme
│   ├── hooks/
│   │   ├── useAnime.js            # Generic API hook
│   │   └── ...
│   ├── utils/
│   │   ├── progress.js            # Watch progress (localStorage)
│   │   └── ...
│   ├── styles/
│   │   └── globals.css
│   └── vite-env.d.ts
├── vite.config.js          # Dev proxy: /api → localhost:5000
├── vercel.json             # Vercel rewrites: /api → Render
├── package.json
└── index.html
```

### Watch.jsx — Player Page Architecture

**State Machine**:
```
┌─────────────┐
│   MOUNT     │ → fetch anime info (Effect 1)
└──────┬──────┘
       │
       ▼
┌─────────────┐     episodeId/audioLanguage/retryKey change
│  FETCHING   │ ──────────────────────────────────────────►
│  (stream)   │  (Effect 2: abort previous, 3×12s retries)
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│   PLAYING           │ ← handleServerSwitch, handleRetryStream,
│  (iframe/HLS/video) │   language change, episode change
└─────────┬───────────┘
       │
       ▼ (error/stall)
┌─────────────────────┐
│   AUTO-FALLBACK     │ → next compatible server (same language)
│   (handleStreamErr) │ → if dub/hindi exhausted → sub with notice
└─────────┬───────────┘
       │
       ▼ (all exhausted)
┌─────────────────────┐
│   ERROR OVERLAY     │ → Retry / Open Directly / Switch Server
└─────────────────────┘
```

**Key Guards**:
| Guard | Location | Purpose |
|-------|----------|---------|
| `mountedRef` | Lines 32-39 | Prevent state updates after unmount |
| `cancelled` flag | Effect 2 cleanup | Abort in-flight fetch on dep change |
| `AbortController` | Per attempt (12s) | Timeout individual fetch attempts |
| `retryKey` | Line 28, 162 | Force full re-fetch on manual retry |
| `manualSelectionRef` | Line 57, 69, 143 | Disable auto-fallback when user picks server |
| `iframeWatchdogRef` | Lines 168, 172-186 | 12s timeout if iframe never loads |

**Player Rendering Decision Tree**:
```
videoUrl exists?
  │
  ├─No→ Placeholder + Retry button
  │
  └─Yes→ isHls? (type===hls OR .m3u8 URL)
         │
         ├─Yes→ <HlsPlayer key={videoUrl} ... />
         │
         └─No→ isDirectVideo? (type mp4/video/direct OR .mp4/.webm/.ogg)
               │
               ├─Yes→ <video key={videoUrl} src={videoUrl} controls ... />
               │
               └─No→ isIframe? (default true)
                     │
                     ├─Yes→ <iframe key={videoUrl} src={videoUrl} onLoad=... />
                     │
                     └─No→ (should not happen) → Placeholder
```

**`key={videoUrl}` Critical**: Changing `videoUrl` (via server switch, language change, episode change, auto-fallback) **unmounts old player, mounts new one** — ensures clean iframe/HLS/video cleanup.

---

## Data Flow: Episode Switch

```
User clicks Episode 2 in EpisodeSelector
         │
         ▼
handleSelectEpisode(ep) → navigate('/watch/16498/2')
         │
         ▼
URL changes → useParams updates episodeId="2"
         │
         ▼
Effect 2 cleanup: cancelled=true (aborts Ep 1 fetch if in-flight)
         │
         ▼
Effect 2 re-runs (episodeId in deps) → fetchStream()
         │
         ▼
GET /api/provider/stream/16498/2?language=sub
         │
         ▼
Backend: ProviderManager resolves Ep 2 (cache miss → vidlink)
         │
         ▼
Response: { url: "https://vidlink.pro/anime/16498/2/sub", ... }
         │
         ▼
setStreamData(data) → videoUrl changes
         │
         ▼
React re-renders: key={videoUrl} changed → old iframe unmounted, new mounted
         │
         ▼
New iframe onLoad → handleIframeLoad → iframeReady=true
```

---

## Caching Strategy

### Backend Cache (ProviderManager)

| Layer | Scope | TTL | Invalidation |
|-------|-------|-----|--------------|
| In-memory Map | Per anime/ep/lang/quality | Session (process lifetime) | `invalidateStreamCache()` or process restart |
| Key: `stream:{animeId}:{ep}:{lang}:{quality}` | | | |

**Cache Behavior**:
- Separate keys per language (sub/dub/hindi never collide)
- Stale-response guard validates before storing
- `invalidateStreamCache(animeId, ep, lang)` deletes single key

### Frontend Cache (Service Worker)

**File**: `public/sw.js`

| Cache | Strategy | TTL | Risk |
|-------|----------|-----|------|
| Static (`kizora-static-v2`) | Install-time, cache-first | Forever (until version bump) | Low |
| API (`kizora-api-v2`) | **Network-first, fallback to cache** | **None enforced** (5min const unused) | **HIGH** — stale stream URLs |

**SW Fetch Handler** (lines 46-66):
```javascript
if (url.pathname.startsWith('/api/')) {
  // Network-first
  fetch(request).then(response => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => cache.match(request)); // Fallback
}
```

**Critical Issue**: `/api/provider/stream/...` responses cached indefinitely. If backend rotates providers, frontend may serve dead URL until SW update.

**Mitigation**: 
- Add `Cache-Control: no-cache` to stream endpoints
- Or version API cache (`kizora-api-v3`) on deploy
- Or remove `/api/stream` from SW caching

---

## Deployment Architecture

### Vercel (Frontend) — `kizora-frontend/vercel.json`

```json
{
  "rewrites": [
    { "source": "/health", "destination": "https://kizora-9eku.onrender.com/health" },
    { "source": "/api/(.*)", "destination": "https://kizora-9eku.onrender.com/api/$1" },
    { "source": "/((?!assets/|icons/|manifest\\.json|sw\\.js|favicon\\.svg|kizora\\.css).*)", "destination": "/index.html" }
  ]
}
```

**Flow**: Browser → Vercel CDN → Static files (or) → Rewrite `/api/*` → Render backend

### Render (Backend) — Root `vercel.json` (for reference)

```json
{
  "builds": [
    { "src": "kizora-frontend/package.json", "use": "@vercel/static-build", "config": { "distDir": "dist" } },
    { "src": "kizora-backend/src/server.js", "use": "@vercel/node", "config": { "includeFiles": ["kizora-backend/src/**/*", "kizora-backend/package.json"] } }
  ],
  "routes": [
    { "src": "/health", "dest": "/kizora-backend/src/server.js" },
    { "src": "/api/(.*)", "dest": "/kizora-backend/src/server.js" },
    { "handle": "filesystem" },
    { "src": "/(.*)", "dest": "/index.html" }
  ],
  "functions": { "kizora-backend/src/server.js": { "maxDuration": 30, "memory": 512 } }
}
```

**Note**: Root `vercel.json` deploys both frontend + backend to Vercel. Frontend `vercel.json` rewrites API to Render. **Current production uses Render for backend** (free tier, spins down).

### CORS Configuration (Backend)

**File**: `server.js` lines 25-53

```javascript
const allowedOrigins = [
  'http://localhost:5173', 'http://localhost:5176', ... // dev ports
  'https://kizora-zeta.vercel.app'  // production frontend
];
// Dynamic: ANY *.vercel.app origin allowed
if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) 
  return callback(null, true);
```

### Environment Variables

| Component | Variable | Required | Default |
|-----------|----------|----------|---------|
| Backend | `NODE_ENV` | No | development |
| Backend | `PORT` | No | 5000 |
| Backend | `FRONTEND_URL` | No | — |
| Backend | `DEAD_EMBED_HOSTS` | No | — |
| Backend | `ANIMEWORLD_API_URL` | No | animeworld-api.vercel.app |
| Backend | `FETCH_STREAM_API_URL` | No | fetch-stream.vercel.app |
| Backend | `ANIME_WORLD_INDIA_API_URL` | No | null |
| Backend | `NEKOSIA_API_URL` | No | api.nekosia.cat |
| Backend | `FALLBACK_HLS_TEMPLATE` | No | — |
| Frontend | `VITE_API_URL` | No | http://localhost:5000/api |
| Frontend | `KIZORA_API_TARGET` | No | http://localhost:5000 (Vite proxy) |

---

## Security

### Headers (Vercel `vercel.json` lines 42-58)

```json
"headers": [
  { "source": "/(.*)", "headers": [
    { "key": "X-Content-Type-Options", "value": "nosniff" },
    { "key": "X-Frame-Options", "value": "DENY" },
    { "key": "X-XSS-Protection", "value": "1; mode=block" },
    { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
    { "key": "Permissions-Policy", "value": "geolocation=(), microphone=(), camera=()" }
  ]}
]
```

### Helmet (Backend `server.js` lines 20-22)
```javascript
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
```

### Rate Limiting
- **None implemented** — rely on provider cooldowns and Render/Vercel DDoS protection
- Consider adding for `/api/provider/stream` in production

---

## Monitoring & Observability

### Health Endpoint
- `GET /health` → `{ status: 'ok', service: 'KIZORA API', timestamp }`
- Used by Render for liveness probes
- **No dependencies** — always returns 200

### Diagnostic Route (Dev Only)
- `GET /api/provider/test/:animeId/:episodeNumber?language=X`
- Returns full provider rotation results
- **Returns 404 in production** (`NODE_ENV === 'production'`)

### Logging
- Console logs with prefixes: `[SERVER]`, `[STREAM CONTROLLER]`, `[FALLBACK]`, `[WATCH]`, `[CACHE INVALIDATED]`
- No structured logging / aggregation yet

---

## Scaling Considerations

| Bottleneck | Current | Mitigation |
|------------|---------|------------|
| Provider latency (12s vidlink) | Sequential per episode | Parallel probe + cache |
| Single provider for dub/hindi | vidlink.pro only | Monitor + alert |
| SW stale API cache | Indefinite TTL | Version cache or no-cache header |
| Render cold start | 12-30s wake-up | Frontend 3×12s retry loop |
| No rate limiting | Open | Add per-IP limits |
| In-memory cache | Process lifetime | Redis for multi-instance |

---

## Technology Stack Summary

| Layer | Technology | Version |
|-------|------------|---------|
| Frontend Framework | React | 18.x |
| Build Tool | Vite | 5.x |
| Routing | React Router | 6.x |
| State | React Context + useState | — |
| Video (HLS) | hls.js | 1.x |
| Styling | CSS Custom Properties + Utility Classes | — |
| Backend Runtime | Node.js | 20.x |
| Framework | Express | 4.x |
| Database | MongoDB (Mongoose) | 8.x |
| HTTP Client | Axios | 1.x |
| CORS | cors | 2.x |
| Security | Helmet | 7.x |
| Deployment (FE) | Vercel | — |
| Deployment (BE) | Render | — |
| Testing | Node.js native test runner | 20.x |

---

## Diagram: Provider Resolution Sequence

```
Request: GET /api/provider/stream/16498/1?language=dub
                                    │
                                    ▼
                    ┌─────────────────────────────┐
                    │ ProviderManager.resolve()   │
                    │ Check cache: MISS           │
                    └──────────────┬──────────────┘
                                   │
               ┌───────────────────┼───────────────────┐
               ▼                   ▼                   ▼
      ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
      │ EmbedAnime   │    │ AnimeWorld   │    │ Aniwixi      │
      │ Adapter (P1) │    │ Adapter (P2) │    │ Adapter (P3) │
      └──────┬───────┘    └──────┬───────┘    └──────┬───────┘
             │                   │                   │
             ▼                   ▼                   ▼
      getStream()         getStream()         getStream()
      returns vidlink     returns zephyr      returns null
      /dub URL            flick (blocked)     (not found)
             │                   │                   │
             ▼                   ▼                   ▼
      validateStream()   validateStream()    (skipped)
      ✅ PASS            ❌ FAIL (blocked)
             │                   │
             ▼                   ▼
      Cache & Return    Next Adapter
             │                   │
             ▼                   ▼
      ┌──────────────┐    ┌──────────────┐
      │ FetchStream  │    │ ...continue  │
      │ Adapter (P4) │    │ through P8   │
      └──────┬───────┘    └──────────────┘
             │
             ▼
      getStream() → null (not found)
             │
             ▼
      All exhausted → HLS Fallback → 404 if fail
```

---

## Summary

The KIZORA architecture is a **provider-aggregation streaming resolver** with:
- **Clean separation**: Frontend (React/Vite) ↔ Backend (Express) ↔ External providers
- **Explicit language handling**: No silent substitution, per-language cache keys
- **Graceful degradation**: Provider rotation → HLS fallback → 404
- **Production-ready**: 31 tests pass, verification harness 13/13, diagnostic route wired
- **Single critical dependency**: vidlink.pro for all non-SUB languages
- **Known risk**: Service Worker caches `/api/stream` responses indefinitely
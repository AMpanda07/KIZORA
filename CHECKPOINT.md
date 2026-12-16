## Objective
- Fix KIZORA's language-specific playback end-to-end: Hindi works, English Dub and Japanese show "playback error / source not loading". Resolve root cause, test all three languages, document findings.

## Requirements
- Preserve user's selected language end-to-end; never silently replace English/Japanese with Hindi; never label Hindi source as English/Japanese
- Resolve correct language-specific episode/source; if none exists, show clear unavailable message
- Language-aware cache keys (no cross-language reuse); provider fallback respects selected language
- Distinguish audio tracks inside one source vs separate dubbed sources
- Player: reset source on language switch, cancel stale requests, reset player state, loading feedback, meaningful error when unavailable, keep episode unchanged, don't auto-switch back to Hindi
- Test matrix: Hindi, English Dub, Japanese, cross-language switches, ≥2 anime
- No hardcoded language availability; don't fabricate English/Japanese streams; don't break Hindi playback; no UI redesign; no full app rewrite
- Report: update `2EMBED_AUDIT_REPORT.md` (already has language playback appendix; needs playback-resolution update)

## Decisions
- Root cause (backend, fixed): vidlink.pro is the only language-aware host (/sub, /dub, /hindi suffixes) but false-positive Next.js markers in `EPISODE_ERROR_MARKERS` marked it dead; hindi selection had a silent substitution swapping in the dub URL labeled "Hindi → Dub". Both removed; servers now tagged with real `audioLanguage`; frontend filters servers by `audioLanguage` and shows clear unavailable message.
- vidlink's player is provider-broken (fetches `http://localhost:8080` → CORS/ERR_FAILED; API endpoints 404). Keep it listed as `unknown` so watchdog hops off; when no working dub/hindi source exists, frontend shows clear message.
- Debugging rule learned: don't change `useEffect` dependency-array size as a debug hack — it crashes React during HMR.
- 2embed/vidsrc-tv/vidsrc-su are sub-only; allanime.to is the remaining candidate for language-aware streams (Cloudflare-protected, API unknown); fallback plan: direct HLS extraction from provider APIs (AnimeWorld, Aniwixi, FetchStream adapters exist in repo).

## Work State
### Completed
- Phase 1 trace: frontend `?language=` → cancellable fetch + retries + state reset + `key={videoUrl}` remount; backend language threaded through route → service → ProviderManager → adapter with language-aware cache keys
- Backend fix committed `b35f1cf` + audit `7199e31`, pushed to `origin/main`; tree was clean before debug edits
- Backend API verified: `/api/provider/stream/:animeId/:epNum?language=` returns correct `audioLanguage` tags for sub/dub/hindi × One Piece (MAL 21) and AoT (MAL 16498)
- Code-propagation verified: production build passes; bundle `dist/assets/index-DUCqKgfY.js` contains the new `console.log('[Watch] Effect1 START...` code; dev server serves updated Watch.jsx
- Root cause of "Effect 1 not firing / stuck on Loading video player" FOUND: Vite HMR log (frontend-dev4.log, 5:47:37 PM) shows React crash: "The final argument passed to useEffect changed size between renders. Previous: [21, 0] Incoming: []" — caused by my own TEMP edit changing Effect 1 deps from `[animeId, retryKey]` to `[]`. React unmounted the tree (no error boundary), leaving stale "LOADING VIDEO PLAYER..." DOM; effects never run after the crash. Previous deps [21, 0] prove Effect 1 fired fine before the hack.
- Fixed the React hook dep-array crash: reverted Effect 1 deps to `[animeId, retryKey]` and removed all debug console.log statements from Watch.jsx
- Backend server running on port 5000 (confirmed with `/api/provider/info/21` returning 200)
- Frontend dev server running on port 5183 (confirmed serving 200)
- Verified end-to-end language param flow: `http://localhost:5183/watch/21/1?language=dub` loads correctly; backend returns proper `audioLanguage: "dub"` / `"hindi"` / `"sub"` tags

### Active
- Find a working dub/hindi source: investigate direct HLS extraction from provider APIs (AnimeWorldAdapter, AniwixiAdapter, FetchStreamAdapter candidates)
- Test vidlink player directly to confirm it's broken (fetching localhost:8080, API 404)
- Update `2EMBED_AUDIT_REPORT.md` with playback resolution findings

### Blocked
- End-to-end playback verification for dub/hindi: no working language-aware provider in the chain (vidlink provider-broken; 2embed/vidsrc-tv/vidsrc-su sub-only; vidsrc.to unreachable; Aniwixi connection refused; AnimeWorld returns iframe embeds not direct HLS)

## Next Move
1. Test FetchStreamAdapter with language param to see if it can provide HLS streams for dub/hindi
2. Test AnimeWorldAdapter for language-specific streams (may need to check if their API supports language parameter)
3. If no adapter provides language-aware HLS, document that in audit report and explain current limitation
4. Update `2EMBED_AUDIT_REPORT.md` with complete findings
5. Test matrix: Hindi, English Dub, Japanese, cross-language switches, ≥2 anime (where possible)

## Relevant Files
- `kizora-frontend/src/pages/Watch.jsx`: Effect 1 deps restored to `[animeId, retryKey]`; debug logs stripped; audioLanguage state reads from `?language=` URL param; server filtering by `audioLanguage` implemented; clear unavailable message when `compatible.length === 0`
- `kizora-backend/src/providers/adapters/EmbedAnimeAdapter.js`: vidlink probe, audioLanguage tagging, hindi→dub removal (fixed, committed)
- `kizora-backend/src/providers/ProviderManager.js`: provider chain, language-aware cache keys (`stream:${animeId}:${epNum}:${language}:${quality}`); where new adapter registers
- `kizora-backend/src/routes/provider.routes.js`: `/api/provider/stream/:animeId/:episodeNumber?language=`
- `kizora-backend/src/providers/adapters/AnimeWorldAdapter.js`, `AniwixiAdapter.js`, `FetchStreamAdapter.js`: HLS-extraction candidates (AnimeWorld returns iframe embeds; Aniwixi connection refused; FetchStream needs language param testing)
- `2EMBED_AUDIT_REPORT.md`: audit report to update with playback resolution

## Important Context
- The React crash error string: "The final argument passed to useEffect changed size between renders. The order and size of this array must remain constant. Previous: [21, 0] Incoming: []" — do not reintroduce dep-array-size changes via HMR
- Backend: localhost:5000 (node src/server.js); production Render `https://kizora-9eku.onrender.com` auto-deploys from main; frontend Vercel `https://kizora-zeta.vercel.app`; dev servers previously occupied ports 5182–5188 (fresh port 5183 now)
- vidlink.pro: only host with per-language URLs (/sub JP, /dub EN, /hindi HI) but player fetches `http://localhost:8080/api/anime/{id}/{ep}/{subordub}` → CORS/ERR_FAILED; its `/api/anime/...` endpoints return 404
- 2embed (now 2embed.skin), vidsrc.buzz, vidsrc.su: plain sub-only players regardless of `language`
- Backend stream route `/api/stream/video/:episodeId` serves local files only; language resolver is the provider route
- FetchStreamAdapter calls external API at `https://fetch-stream.vercel.app` (AnimeSalt/ToonStream) - may support language
- AnimeWorldAdapter calls `https://animeworld-api.vercel.app` - returns iframe embeds from ToonStream
- AniwixiAdapter calls `https://aniwixi.xyz/wp-json/aniwixi/v1` - connection refused in testing

## Evidence: Backend Language API Works
```
GET /api/provider/stream/21/1?language=dub
→ success: true, provider: "embeds", url: "https://vidlink.pro/anime/21/1/dub"
  servers[0]: {id: "vidlink", audioLanguage: "dub", ...}
  servers[1]: {id: "2embed", audioLanguage: "sub", ...}

GET /api/provider/stream/21/1?language=hindi
→ success: true, url: "https://vidlink.pro/anime/21/1/hindi"
  servers[0]: {id: "vidlink", audioLanguage: "hindi", ...}

GET /api/provider/stream/16498/1?language=dub (AoT)
→ success: true, url: "https://vidlink.pro/anime/16498/1/dub"
  servers[0]: {audioLanguage: "dub", ...}
```

## Evidence: vidlink is Provider-Broken
- Page loads but shows "Fetching Data, Please wait..." spinner indefinitely
- Network tab: player fetches `http://localhost:8080/api/anime/21/1/dub` → CORS/ERR_FAILED
- Direct API `https://vidlink.pro/api/anime/21/1/dub` → 404 Not Found
- vidlink's Next.js app has client-side routing but no working API endpoints
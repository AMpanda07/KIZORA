# KIZORA Daily Development Changelog

## 2026-12-10 - Development Day 1: useAnime Hook & HomeNew Enhancement

### Commits Made (6 commits)

1. **Commit a84beae** - `docs: add CHANGES.md update with useAnime hook documentation`
2. **Commit 7eb24eb** - `feat: add useAnime hook for anime data fetching`
3. **Commit 32103d6** - `refactor: update HomeNew.jsx with useAnime hook and KIZORA branding`
4. **Commit 8771f28** - `docs: add commit details to CHANGES.md for historical tracking`
5. **Commit 955df6f** - `feat: add loading state to Watchlist with PageSpinner component`
6. **Commit 8234417** - `feat: add ErrorState component and improve Watch.jsx error handling`

### Work Summary

#### Frontend: Created `useAnime.js` Hook (NEW FILE)
- Created `src/hooks/useAnime.js` custom React hook for data fetching
- Handles loading states, error recovery, and timeout handling
- Reusable across multiple components
- Supports cleanup on component unmount via isCancelled flag

#### Updated `HomeNew.jsx` with UseAnime Hook
- Refactored to use the new `useAnime` hook for data fetching
- Added proper error handling with user-friendly error messages
- Improved KIZORA branding with gradient logo banner
- Better code organization with useMemo for data transformation
- Removed redundant local state and fetch logic

#### Enhanced `Watchlist.jsx` with Loading State
- Added `PageSpinner` import for loading indicator
- Implemented async loading with proper state management
- Better UX with loading feedback before showing content

#### New `ErrorState.jsx` Component (NEW FILE)
- Created accessible error display component with proper ARIA attributes
- Supports variants (default, warning, info) with appropriate styling
- Includes retry and reset actions with proper labels
- Proper heading structure (h1 for main title) for accessibility

#### Improved `Watch.jsx` Error Handling
- Added `ErrorState` integration for graceful error display
- Replaced hard reload with state-based retry mechanism (retryKey pattern)
- Added proper HTTP error checking with status codes
- Better user feedback on stream loading failures

#### Deployment Update (2026-12-10 Evening)
- **Frontend deployed to Vercel**: https://kizora-zeta.vercel.app (HTTP 200)
- **Backend API verified**: https://kizora-9eku.onrender.com/api/provider/health (HTTP 200)
- Both deployments successful and live

#### CSS Fix (2026-12-10 Evening)
- **Problem**: Tailwind CSS not loading in production - `src/index.css` (imports Tailwind) was not imported in `main.jsx`
- **Solution**: Added `import './index.css'` to `src/main.jsx`
- **Result**: CSS bundle now generated (61KB) and loaded correctly on production

#### API Proxy Fix (2026-12-10 Evening)
- **Problem**: Frontend couldn't fetch API data - Vercel wasn't proxying `/api/*` requests to Render backend
- **Error**: "Unexpected token '<'" - HTML error page returned instead of JSON
- **Solution**: Added API rewrite rule to `vercel.json`:
  ```json
  { "source": "/api/(.*)", "destination": "https://kizora-9eku.onrender.com/api/$1" }
  ```
- **Result**: All API endpoints now working via Vercel proxy (tested: popular, trending, spotlight, search, health)

#### AniList Rate-Limit Retry Fix (2026-12-10 Evening)
- **Problem**: Spotlight (429) and Schedule (500) endpoints failing intermittently - AniList rate limits requests with no retry logic
- **Solution**: Created shared `kizora-backend/src/utils/anilistClient.js`:
  - `anilistPost()` helper with automatic 429 retry (2 retries, respects `Retry-After` header, clamped to 10s max)
  - Refactored all 3 AniList call sites to use it: `provider.routes.js`, `schedule.controller.js`, `utils/metadata.js`
- **Frontend**: Fixed `useAnime` hook wrapping backend error payloads as `[data]` anime cards - now throws proper errors
- **Result**: spotlight (6 items), schedule (7 days), popular, trending, search, info, genres - all HTTP 200
- **Deploy note**: `kizora` Vercel project is a monorepo (Root Directory = `kizora-frontend`), must deploy from repo root; separate `kizora-frontend` project also exists on Vercel

---

## 2026-12-06 - Backend API Fix, Directory Cleanup & Maintenance

### Project Directory Cleanup

#### Deleted Redundant Test & Scratch Files (`kizora-backend/`)
- Removed `ep.html`, `info.json`, `search.json` (debug JSON/HTML dumps)
- Removed `scratch.js`, `scratch2.js`, and `scratch/` directory
- Removed `test-api.js`, `test_anilist.js`, `test_schedule.js`, `test_schedule2.js`, `test_schedule3.js`, `test_schedule4.js`

#### Directory & Artifact Cleanup
- Removed redundant `kizora-backend/src/provider/` directory (routes consolidated into `src/routes/provider.routes.js`)
- Removed `kizora-frontend/generate_files.js` (unneeded file generator script)
- Removed `kizora-frontend/dist/` build output
- Removed `original_routes.txt` backup file from project root

---

### Backend Fixes (`kizora-backend/`)

#### 1. Fixed Provider Routes (`src/routes/provider.routes.js`)
- **Problem**: Jikan API `/top/anime?filter=favorite` endpoint no longer exists (returns 400 Bad Request)
- **Solution**: Rewrote all endpoints to use AniList GraphQL as primary provider API
- **Endpoints updated**:
  - `/popular` - Uses `POPULARITY_DESC` sort in AniList
  - `/search?q=...` - Uses AniList `SEARCH_MATCH` sort
  - `/trending` - Uses AniList `TRENDING_DESC` sort
  - `/recent` - Uses AniList `START_DATE_DESC` sort
  - `/recommendations` - Uses AniList `SCORE_DESC` sort
  - `/spotlight` - Uses AniList `POPULARITY_DESC` sort
  - `/genres` - Falls back to default genres if Jikan fails
  - `/health` - Returns current AniList API status

#### 2. Fixed Schedule Controller (`src/controllers/schedule.controller.js`)
- **Problem**: `endSec` calculation mixed milliseconds and seconds:
  ```javascript
  // BUG: Added milliseconds then added seconds
  const endSec = Math.floor((monDate.getTime() + (7 * 24 * 3600 * 1000))) + (12 * 3600);
  ```
- **Solution**: Properly converted to seconds before adding offset:
  ```javascript
  // FIXED: Convert total milliseconds to seconds
  const endSec = Math.floor((monDate.getTime() + (7 * 24 * 3600 * 1000)) / 1000) + (12 * 3600);
  ```

#### 3. Stateless Mode (MongoDB Optional)
- Server configured to run in "stateless API mode" - no MongoDB connection required (`db.js` set to noop)

---

### Frontend Fixes (`kizora-frontend/`)

#### 4. Accessibility Fixes (`src/components/domain/VideoPlayer.jsx`)
- Added `aria-label` attributes to icon buttons
- Added `aria-hidden="true"` to decorative elements

#### 5. Heading Order Fix (`src/components/common/ErrorState.jsx`)
- Fixed semantic heading structure (h2 → h1 for main heading)

#### 6. Error Handling Fix (`src/pages/Watch.jsx`)
- Replaced `window.location.reload()` with state-based retry mechanism
- Added retry key counter for proper error recovery

#### 7. Missing Import Fix (`src/pages/Watchlist.jsx`)
- Added missing `Spinner` component import

#### 8. SEO Fix (`public/robots.txt`)
- Added `robots.txt` file for proper crawler indexing

#### 9. Removed Obsolete File
- Deleted `src/components/OldVideoPlayer.jsx` (binary file causing linting errors)

---

### New Features

#### 10. One Piece Streaming Spec (`src/data/onePieceStreamSpec.js`)
- Added HLS master playlist configuration
- Configured VTT subtitles
- Set up CDN failover hosts:
  - Primary: `https://hls.dramahot.top`
  - Failover: `https://hls1.drama1.cfd`

#### 11. New Home Page (`src/pages/HomeNew.jsx`)
- HiAnime-style UI with KIZORA branding
- Features carousel, trending section, search functionality

#### 12. New Navbar (`src/components/layout/KizoraNavbar.jsx`)
- KIZORA-branded navigation component

#### 13. Data Fetching Hook (`src/hooks/useAnime.js`)
- Custom React hook for anime data fetching
- Handles loading states and error recovery

#### 14. API Service Update (`src/services/api.js`)
- Added `fetchEpisodeStream` function for stream resolution

---

### Verification Summary

All backend API endpoints verified functional on `http://localhost:5000`:
- ✅ `/api/provider/popular` (200 OK - returns 12 items)
- ✅ `/api/provider/trending` (200 OK - returns 12 items)
- ✅ `/api/provider/schedule` (200 OK - returns 7 days)
- ✅ `/api/provider/search?q=naruto` (200 OK - returns search results)
- ✅ `/api/provider/health` (200 OK - AniList GraphQL API status)

---

## 2026-12-06 - Frontend Build & Icon Fix

### Build System Fixes

#### 1. Fixed Lucide React Icon Imports
- **Problem**: Several icons (`TV`, `Playlist`, `TvLite`) referenced in imports don't exist in lucide-react v1.42.0
- **Solution**: 
  - Replaced `TV` with `Film` icon in `AnimeDetails.jsx`
  - Replaced `Playlist as PlaylistAdd` with `Music` icon in `WatchlistTabs.jsx` and `Watchlist.jsx`

### Frontend Build Verification

#### 2. Build Success
- ✅ `npm run build` completes successfully
- ✅ Build output generated in `dist/` folder
- ✅ All routes compile correctly:
  - `/` - Home page with carousel and sections
  - `/search` - Search with genre/type filters
  - `/schedule` - Weekly release schedule
  - `/watchlist` - User's anime collection with status tabs
  - `/anime/:id` - Anime details page
  - `/watch/:animeId/:episodeId` - Video player with multi-server support
  - `/profile` - User profile page

### API Integration Verification

All frontend API endpoints working correctly:
- ✅ `/api/provider/popular` - Returns anime catalog
- ✅ `/api/provider/trending` - Returns trending anime
- ✅ `/api/provider/recent` - Returns recently added anime
- ✅ `/api/provider/spotlight` - Returns featured carousel items
- ✅ `/api/provider/genres` - Returns genre list
- ✅ `/api/provider/search?q=...` - Returns search results
- ✅ `/api/provider/episodes/:animeId` - Returns episode list
- ✅ `/api/provider/stream/:animeId/:episodeNumber` - Returns stream sources
- ✅ `/api/provider/servers/:animeId/:episodeNumber` - Returns available servers

### Components Verified

- ✅ `HomeNew.jsx` - Hero carousel, genres, trending, recently added, new episodes sections
- ✅ `Watch.jsx` - Multi-server support, episode listing, quality selection, progress tracking
- ✅ `Search.jsx` - Genre/type filters, results grid with AnimeCard
- ✅ `Schedule.jsx` - Day selector, weekly schedule view
- ✅ `Watchlist.jsx` - Status tabs (All, Watching, Plan to Watch, Completed, Dropped)
- ✅ `AnimeDetails.jsx` - Poster sidebar, synopsis, info cards, episode list
- ✅ `KizoraNavbar.jsx` - Navigation with mobile menu
- ✅ `AnimeCard.jsx` - Hianime-style styling
- ✅ `VideoPlayer.jsx` - HLS streaming support with multi-server selection

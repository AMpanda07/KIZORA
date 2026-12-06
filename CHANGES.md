# KIZORA Changes Log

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

# KIZORA Transformation Audit

## Repository Overview

### Current Architecture
- **Frontend**: React 19, Vite, Tailwind CSS 4
- **Backend**: Node.js, Express 5, MongoDB with Mongoose
- **Data Sources**: Jikan (anime), TMDB (movies), consumet/extensions (streaming)
- **Authentication**: Mock/local auth (no real user persistence)
- **Deployment**: Vercel frontend + Render backend

### Working Components (REUSE)
1. **Authentication scaffolding** - register/login routes exist
2. **Anime metadata pipeline** - Jikan → normalize → TMDb enrichment
3. **Anime details flow** - animeId → info → enrichment
4. **Review model** - already has mediaId + mediaType fields
5. **User model** - has watchlist, watchHistory, bookmarkedMedias
6. **Review routes** - POST/create, GET/fetch, POST/like, DELETE/delete
7. **Design system** - CSS variables, color palette, typography
8. **Navigation structure** - desktop + mobile nav exists
9. **Home page skeleton** - hero, sections structure
10. **Schedule page** - week navigation, day selector exists
11. **Search page** - filters, results grid structure
12. **Component library** - Button, Skeleton, Spinner, ErrorState, EmptyState
13. **Domain components** - AnimeCard, EpisodeList, GenrePill, WatchlistTabs
14. **CSS variables** - fully implemented throughout

### Components to Remove (STREAMING INFRASTRUCTURE)
1. **Backend**:
   - `@consumet/extensions` package
   - `anitaku-scraper` package
   - `gogoanime-api-new` package
   - `node-gogoanime-scraper` package
   - `server_output.txt`, `server_error.txt`, `debug-*` files
   - ProviderManager.js and all adapter modules
   - Episode model (replace with simplified schema)
   - Stream routes (`/api/stream/*`, `/api/provider/*`)
   - Stream controller
   - Provider routes

2. **Frontend**:
   - `hls.js` package
   - `HlsPlayer.jsx` component
   - `LiveClock.jsx` component
   - Watch page (`Watch.jsx`)
   - Video player components and HLS player
   - Episode streaming UI
   - Server/quality selector UI
   - Iframe player components

3. **Dependencies to OPTIMIZE**:
   - `consumet` - remove if completely unused after transformation
   - Keep `axios`, `lucide-react`, `react-router-dom`, `mongoose`
   - Keep `bcryptjs` for password hashing (adapt auth)
   - Keep `jsonwebtoken` for JWT (enhance auth)

### Data Migration Risks
- **Existing anime catalog** in MongoDB - preserve where possible, map to new schema
- **User watchlist data** - migrate to new list system (anime statuses + movie lists)
- **Review data** - already structured with mediaId/mediaType, preserve existing
- **Episode data** - discard video URLs, keep metadata (episode counts, release dates)

### New Architecture Roadmap
1. **Backend**: Clean REST API with anime, movie, review, user, schedule, search modules
2. **Frontend**: Feature-based routing with Home, Anime, Movies, Reviews, Schedule, Profile, Search
3. **Database**: Enhanced User, Review, UserList, ReviewVote, Notification models
4. **API Integration**: Jikan (anime) + TMDB (movies) only - no streaming providers
5. **Design**: Premium dark theme with glassmorphism, cinematic aesthetic

### Immediate Action Items
1. Audit all streaming-related code paths
2. Create new database schemas for reviews, lists, votes
3. Implement review creation/update/delete with authentication
4. Build anime discovery with genre/year filters
5. Build movie discovery with TMDB integration
6. Implement weekly anime schedule from Jikan
7. Enhance user profiles with anime/movie statistics
8. Remove all streaming player infrastructure
9. Update deployment configuration
10. Create test suite for new features
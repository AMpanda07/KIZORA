# KIZORA — Codebase Repair & Transformation Audit

**Date:** 2026-12-26  
**Repository:** `https://github.com/AMpanda07/KIZORA.git`  
**Branch:** `main`

---

## 1. Repository & Architecture State

- **Frontend (`kizora-frontend/`):** React 18 (`react-router-dom` v6, Vite 5) using inline styles with dark theme palette (`#0a0a0f`, `#1e1e2e`, `#b5a8ff`, `#e4e4e7`). No Tailwind CSS installed.
- **Backend (`kizora-backend/`):** Restored from commit `f850903` (`restructure` had removed it from `ded7064`). Contains Express 5, Mongoose 9, Axios, `node-cache`, `helmet`, `cors`, `bcryptjs`, `jsonwebtoken`, and 139 backend unit tests.
- **Deployment:** Linked to Vercel (`prj_Vd0wKPSu92jHzMvWgcADE9AAC5Qk`, `team_kWMZwEpizs99Jh8GWP8u3aq6`).

---

## 2. Critical Bugs Identified

### Frontend
1. **`SettingsProvider.jsx` & `ThemeProvider.jsx`**: Missing `useState` imports (`ReferenceError` on app boot); `ThemeProvider.jsx` duplicated `SettingsProvider` and did not persist theme or update `document.documentElement`.
2. **`AuthProvider.jsx`**: Used simulated `setTimeout` login/signup and `loading` defaulted to `true` without resolving; no real JWT/API integration.
3. **`HomeNew.jsx` & `PlatformFilter.jsx`**: Incorrect `useSearchParams()` usage (`const searchParams = useSearchParams()` instead of tuple destructuring), manual `window.history.pushState` instead of `setSearchParams`, invalid `letterSpacing: '1x'`, and non-functional platform filter buttons.
4. **`Search.jsx`**: Invalid object destructuring `const { searchParams, location } = useSearchParams()`, case-sensitive filter mismatches, and broken `navigate(newUrl)` relative URLs.
5. **`Advertisement.jsx`**: Unquoted `height: auto` (`ReferenceError: auto is not defined`); placeholder ad with no real ad integration.
6. **`Watch.jsx` & `App.jsx`**: Obsolete streaming route (`/watch/:animeId`), sample `<video src="/sample-video.mp4">`, missing 404 route, missing `/anime`, `/movies`, `/movie/:id`, `/reviews`, `/reviews/:id` routes, and missing protected routes.
7. **Mock Data**: `HomeNew.jsx`, `TrendingCarousel.jsx`, `DropSearch.jsx`, `Search.jsx`, `AnimeDetails.jsx`, `Schedule.jsx`, `Watchlist.jsx`, and `Profile.jsx` all contained hardcoded placeholder arrays and `/placeholder-*.jpg` images.
8. **Styling**: Heavy inline styles throughout all pages/components without a shared CSS design system or responsive/light-dark theme CSS variables.

### Backend
1. **Obsolete Streaming Infrastructure**: `stream.controller.js`, `stream.routes.js`, `provider.service.js`, `streamSources.js`, `ProviderManager.js`, `BaseAdapter.js`, `embedBlocklist.js`, `providers/adapters/*`, and streaming tests/scripts remain in `kizora-backend`.
2. **`auth.controller.js` & `auth.routes.js`**: Completely mocked (`mockUser`, no `bcrypt` password verification, no MongoDB `User` persistence, no JWT auth middleware, `/me` route commented out).
3. **`review.controller.js` & `Review.js`**:
   - Author stored as raw string instead of `ObjectId` ref + `authorName`, no JWT authentication or ownership enforcement on edit/delete, no `ReviewVote` model (only `likedBy` array, no `helpfulVotes` tracking per user), no sorting options (`newest`, `highest`, `lowest`, `helpful`), no separate KIZORA community rating aggregation endpoint, and `/users/:username/reviews` collided with `GET /:id` route order!
4. **Missing Models & Discovery**:
   - Missing `UserList.js` and `ReviewVote.js` models.
   - Missing dedicated **Jikan** (anime search, details, top, seasonal, upcoming, schedule, studios, genres) and **TMDB** (movie search, details, trending, popular, upcoming, credits, similar) discovery endpoints.
5. **Security & Config**:
   - Missing `.env.example` in root/backend.
   - Missing rate limiting, NoSQL injection sanitization, and input validation middleware.
   - `db.js` used raw `MongoClient` instead of `mongoose` (even though all models use `mongoose.Schema`!).

---

## 3. Target Architecture Plan

- **Remove all streaming** from both frontend and backend (routes, adapters, players, sample video references, streaming tests/docs).
- **Backend (`kizora-backend`)**:
  - `mongoose` connection in `config/db.js`.
  - Models: `User`, `Review`, `UserList`, `ReviewVote`, `Notification`, `Anime`, `Episode` (metadata/airing only).
  - Real JWT + `bcryptjs` auth (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`).
  - Discovery APIs: `/api/discovery/anime/*` (Jikan + AniList), `/api/discovery/movies/*` (TMDB server-side), `/api/discovery/search`, `/api/schedule` (Asia/Kolkata weekly schedule).
  - Community Reviews & Ratings APIs: `/api/reviews/*` with ownership checks, duplicate review prevention (compound unique index), `ReviewVote` (like/helpful), spoiler flags, sorting, and KIZORA community rating aggregation.
  - Watchlist APIs: `/api/lists/*` backed by `UserList` with status (`Planning`, `Watching`, `Completed`, `On Hold`, `Dropped`, `Watched`) and personal rating.
  - Security: `helmet`, `cors`, rate limiter, NoSQL `$`/`.` key sanitizer, centralized error handler, `.env.example`.
- **Frontend (`kizora-frontend`)**:
  - Shared CSS design system (`src/styles/design-system.css`) with dark-first & light theme tokens, responsive grids, editorial typography, and accessible controls.
  - Routes: `/`, `/anime`, `/movies`, `/anime/:id`, `/movie/:id`, `/reviews`, `/reviews/:id`, `/schedule`, `/search`, `/watchlist` (protected), `/profile` (protected), `/login`, `/register`, and `*` (404).

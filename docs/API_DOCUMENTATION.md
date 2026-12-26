# KIZORA API Documentation (v2.0)

Base URL (local dev): `http://localhost:6701`  
Frontend Vite proxy: `/api/*` and `/health` → `http://127.0.0.1:6701`

---

## Health

- `GET /health` — Returns `{ status: "ok", service: "KIZORA API", database: "connected" | "disconnected", timestamp }`.

---

## Authentication (`/api/auth`)

Rate-limited (`40 req / 15 min`). Protected routes require `Authorization: Bearer <token>`.

- `POST /api/auth/register` — Body: `{ username, email, password, displayName? }`. Returns `201` `{ success, token, user }`.
- `POST /api/auth/login` — Body: `{ email | username, password }`. Returns `200` `{ success, token, user }`.
- `GET /api/auth/me` *(Protected)* — Returns current user profile + `{ stats: { reviewCount, listCount } }`.
- `PUT /api/auth/profile` *(Protected)* — Updates `{ displayName?, bio?, avatar?, preferences?: { theme, timezone, hideSpoilers } }`.

---

## Discovery (`/api/discovery`)

Powered by Jikan v4 (anime) and TMDB v3 (movies, server-side `TMDB_API_KEY`).

- `GET /api/discovery/home` — Returns `{ spotlight, trendingAnime, seasonalAnime, upcomingAnime, trendingMovies, upcomingMovies, latestReviews, tmdbConfigured }`.
- `GET /api/discovery/search?q=&type=all|anime|movie&page=1` — Unified anime + movie search.
- `GET /api/discovery/anime?q=&genre=&season=&year=&format=&status=&min_rating=&sort=popularity|rating|newest&page=1&limit=18`
- `GET /api/discovery/anime/genres` — Returns Jikan anime genre list.
- `GET /api/discovery/anime/:id` — Returns normalized anime details + separate `communityRating: { averageRating, totalRatings }`.
- `GET /api/discovery/movies?q=&genre=&year=&language=&min_rating=&min_runtime=&max_runtime=&sort=popularity|rating|newest&page=1`
- `GET /api/discovery/movies/genres` — Returns TMDB movie genre list.
- `GET /api/discovery/movies/:id` — Returns normalized movie details, cast, crew, trailer, similar movies + separate `communityRating`.

---

## Weekly Schedule (`/api/schedule`)

- `GET /api/schedule?weekOffset=0&timezone=Asia/Kolkata` — Real weekly anime airing schedule from AniList GraphQL grouped Monday–Sunday (`isToday`, `airingTime`, `timeUntilAiring`, `episode`, `coverImage`), cached 15 minutes.

---

## Reviews & Community Ratings (`/api/reviews`)

- `GET /api/reviews?mediaType=&sort=newest|helpful|likes|highest|lowest&page=1&limit=20&userId=` — Paginated community reviews.
- `GET /api/reviews/media/:mediaType/:mediaId?sort=newest` — Reviews for an anime or movie + aggregated KIZORA `communityRating`.
- `GET /api/reviews/:id` — Single review detail.
- `POST /api/reviews` *(Protected)* — Create review (`{ mediaId, mediaType, mediaTitle, mediaPoster?, rating (0.5–10 in 0.5 steps), headline?, content?, containsSpoilers? }`). Enforces 1 review per user per title.
- `PUT /api/reviews/:id` *(Protected, Owner)* — Edit own review.
- `DELETE /api/reviews/:id` *(Protected, Owner)* — Delete own review and associated votes.
- `POST /api/reviews/:id/vote` *(Protected, Non-Owner)* — Toggle `{ voteType: "like" | "helpful" }`.

---

## Personal Watchlist (`/api/lists`)

All endpoints require authentication (`Authorization: Bearer <token>`).

- `GET /api/lists?mediaType=&status=` — Fetch user's saved anime/movies.
- `POST /api/lists` — Upsert `{ mediaId, mediaType, title, poster?, year?, status, personalRating?, episodesWatched?, totalEpisodes?, notes? }`.
- `DELETE /api/lists/:mediaType/:mediaId` — Remove item from watchlist.

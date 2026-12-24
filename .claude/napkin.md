# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-24] Frontend 6702, Backend 6701**
   Do instead: Ensure VITE_API_BASE_URL matches running frontend port; both servers start independently without port conflict.

2. **[2026-12-24] oxlint warnings resolved**
   Do instead: Fix template literal ternary precedence with parentheses; remove unused imports (addReviewToUser, clearReviewForm, Shield, Trash, Clock); rename unused variables with `_` prefix or handle catch params.

3. **[2026-12-24] Review mediaType defaults to anime**
   Do instead: MediaType defaults to 'anime' for backward compatibility; explicitly pass 'movie' when creating movie reviews.

4. **[2026-12-24] Backend stateless mode**
   Do instead: MongoDB connection failure gracefully falls back to in-memory storage; all 6 review API routes functional without DB.

5. **[2026-12-24] Review like tracking**
   Do instead: Prevent self-voting via likedBy array; track individual voters; display like count dynamically per review.

6. **[2026-12-24] Half-star rating storage**
   Do instead: Store rating * 2 for precision (5 = 10, 5.5 = 11); display rating / 2 for 0.5-star increments in UI.

7. **[2026-12-24] CORS origins list**
   Do instead: Add new frontend ports to allowedOrigins in server.js when changing dev ports; include both localhost and 127.0.0.1 variants.

8. **[2026-12-24] Review duplicate check**
   Do instead: Check for existing review by same author/mediaId/mediaType before creating; update existing instead of creating duplicate.

9. **[2026-12-24] useReviews AbortController**
   Do instead: Abort pending requests on component unmount; prevent memory leaks and stale setState callbacks.

10. **[2026-12-24] Backend PORT config**
    Do instead: Set PORT=6701 in .env; frontend uses vite --port 6702; avoid port conflicts between services.

## Media & Routing
1. **[2026-12-24] Review mediaType filtering**
   Do instead: API supports `/api/reviews/:mediaId` and `/api/reviews/:mediaId/:mediaType`; mediaType filters reviews by anime vs movies.

2. **[2026-12-24] AnimeDetails review form**
   Do instead: Form submits to POST /api/reviews with: mediaId, mediaType (default 'anime'), title, rating, review text, author, containsSpoilers.

3. **[2026-12-24] Review like/count UI**
   Do instead: POST /api/reviews/:id/like increments likes count and records voter; displays like count beside ThumbsUp icon.

## Database & Schema
1. **[2026-12-24] Review compound index**
   Do instead: {mediaId: 1, mediaType: 1, createdAt: -1} index for efficient fetching of reviews sorted by newest/likes.

2. **[2026-12-24] User watchlist schemas**
   Do instead: animeWatchlist tracks status/progress (Planning/Watching/Completed); movieWatchlist tracks Watched/Planning with watchedAt timestamps.

3. **[2026-12-24] Spoiler tag display**
   Do instead: containsSpoilers boolean adds red border-left to review card; shows ⚠️ Spoilers tag on review header.

## Deployment & Environment
1. **[2026-12-24] Health check endpoint**
   Do instead: GET /api/health returns {status: 'ok', service: 'KIZORA API', timestamp} for Render/Railway liveness probes.

2. **[2026-12-24] Environment variables**
   Do instead: .env contains PORT=6701, MONGODB_URI, TMDB_API_KEY, FRONTEND_URL; never commit .env to repository.

3. **[2026-12-24] Vercel serverless export**
   Do instead: Comment out `if (require.main === module)` block; export `module.exports = app` for Vercel serverless deployment.

## Code Quality
1. **[2026-12-24] Import ordering**
   Do instead: React imports first, then Redux, then relative paths (hooks, components, pages), then third-party (axios, lucide-react, react-router), then CSS.

2. **[2026-12-24] useEffect dependency arrays**
   Do instead: Include all reactive dependencies; use useCallback/useRef to prevent stale closures and unnecessary re-runs.

3. **[2026-12-24] Error handling patterns**
   Do instead: try/catch around API calls; show toast messages for user feedback; log errors to console for debugging.
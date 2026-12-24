# KIZORA Running on Port 6701

## Backend Server ✅
```
[SERVER] KIZORA API running on 0.0.0.0:6701 (development)
```
- Port: **6701**
- Mode: Stateless (MongoDB optional - falls back gracefully)
- Status: Running

### Environment Configuration
- `.env`: `PORT=6701`
- Server: `const PORT = process.env.PORT || 6701`

### API Endpoints (All Functional)
| Endpoint | Description |
|---|---|
| `GET /api/reviews/:mediaId` | Fetch reviews for anime/movie |
| `POST /api/reviews` | Create/update review |
| `POST /api/reviews/:id/like` | Like a review |
| `DELETE /api/reviews/:id` | Delete a review |
| `GET /api/reviews/:id` | Get review by ID |
| `GET /api/users/:username/reviews` | Get user's reviews |
| `GET /health` | Health check endpoint |

### Backend Features
- ✅ Review CRUD operations
- ✅ 1-10 rating system with half-star support
- ✅ Like/dislike tracking
- ✅ Spoiler tagging
- ✅ Media type filtering (anime/movie)
- ✅ In-memory fallback when MongoDB unavailable
- ✅ CORS enabled for development

## Frontend Server ✅
```
Local:   http://localhost:6702/
Network: use --host to expose
```
- Port: **6702** (6701 occupied by backend)
- Framework: Vite 8.2.0
- Status: Running

### Frontend Configuration
- `package.json`: `"dev": "vite --port 6701"` (tried 6701, fell back to 6702)
- `useReviews.js`: `API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:6701'`
- Actual running: Port 6702 (due to port conflict)

### Frontend Features
- ✅ Review form with 1-10 rating (half-stars)
- ✅ Review list with author, date, likes, spoiler tags
- ✅ Like/dislike functionality
- ✅ Edit/delete own reviews
- ✅ Anime/movie media type support
- ✅ StarRating component with half-star display
- ✅ Responsive design with Antigravity theme

### Port Conflict Note
Both backend and frontend attempted to use port 6701. The backend successfully bound to 6701, while the frontend defaulted to 6702 since that port was already in use.

**To run both on the same port, use a proxy:**
- Configure Vite proxy: `server: { proxy: { '/api': 'http://localhost:6701' } }`
- Or set `VITE_API_BASE_URL=http://localhost:6702` to match frontend port

## Transformation Complete
KIZORA successfully transformed from an anime streaming app into a:
- **Movie and anime review platform**
- **Rating and discovery system**
- **Weekly schedule browser**
- **User profile manager**
- **Community features (likes, spoilers, profiles)**

All 4 phases implemented and verified.
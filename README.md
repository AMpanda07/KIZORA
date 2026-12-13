<div align="center">

<h1>KIZORA</h1>

<p><strong>Premium anime streaming platform with intelligent multi-provider stream resolution</strong></p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite">
</p>

<p>
  <img src="https://img.shields.io/badge/architecture-lazy_episode_resolution-8B5CF6?style=for-the-badge" alt="Architecture">
  <img src="https://img.shields.io/badge/providers-5_fallback_cascade-C026D3?style=for-the-badge" alt="Providers">
  <img src="https://img.shields.io/badge/PWA-Support-blue?style=for-the-badge" alt="PWA">
  <img href="https://img.shields.io/badge/LICENSE-ISC-blue?style=for-the-badge" alt="License">
</p>

</div>

---

## 🎯 Overview

**KIZORA (Keep It Zora)** is a next-generation anime streaming platform built with React 19 and Node.js. It implements a **lazy episode + stream resolution** architecture engineered for minimum external API requests. Instead of eagerly scraping entire episode catalogs, KIZORA resolves only the anime and episode the user actually requests — at the moment they request it.

### 🚀 Quick Start

**Web App**: Visit [kizora.vercel.app](https://kizora.vercel.app)

**Android App**: Download the latest [APK from Releases](https://github.com/AMpanda07/KIZORA/releases)

**PWA Alternative**: Add to Home Screen directly from Chrome on Android

---

## ✨ Features

### Core Platform
- **Lazy Episode & Stream Resolution** — resolves only the requested `Episode N`, not the entire catalog
- **5-Provider Fallback Cascade** — automatic sequential fallback across 5 streaming providers for every episode
- **2-Tier In-Memory Caching** — provider ID mapping cache (24 hr) and stream URL cache (10 min)
- **Request Deduplication** — concurrent in-flight requests for the same episode are deduplicated into a single provider call
- **Provider Cooldown & Transient Retry** — exponential backoff for transient 5xx/timeout errors; instant skip for 404 responses

### PWA & Android App
- **Progressive Web App** — install directly from mobile browser (add to home screen)
- **Android APK** — native-like experience with downloadable APK
- **Offline Caching** — service worker caches static assets and API responses
- **No Store Required** — sideload without Google Play

### UI/UX Features
- **Aniraku-Style Design** — theater mode, lights out, keyboard shortcuts
- **Anime Banner Backgrounds** — blurred backgrounds throughout
- **Dark Mode** — Nights/Crimson theme with smooth transitions
- **Glassmorphism UI** — frosted glass effects with backdrop blur
- **Multi-Server Switching** — switch between ArtPlayer, DPlayer, Ruby, Cloudy, etc.

---

## 🏗️ Architecture

### Lazy Episode + Stream Resolution

The core architectural principle of KIZORA is **load what the user needs, not everything the user might need.**

```
User opens Anime Details Page
    ↓
Canonical metadata only
(title, poster, banner, genres, score, year, status, totalEpisodes)
❌ No episode catalog fetch
❌ No provider scraping

User clicks Episode 25
    ↓
GET /api/provider/stream/:animeId/25
    ↓
Provider 1 (AniWixi)     → Episode 25
       ↓ if fail
Provider 2 (Fetch-Stream) → Episode 25
       ↓ if fail
Provider 3 (AnimeWorldIndia) → Episode 25
       ↓ if fail
Provider 4 (Nekosia)     → Episode 25
       ↓ if fail
Provider 5 (AnimeStreamingBoost) → Episode 25
    ↓
Return stream. STOP.
❌ Episode 26 is NOT requested.
❌ Episode 27 is NOT requested.
```

### 5-Provider Adapter System

All providers implement a common `BaseAdapter` interface and are orchestrated by `ProviderManager`:

| Priority | Provider | Status | Role |
|----------|----------|--------|------|
| 1 | **AniWixi** | Active | Primary — native AniList ID support, direct `/anilist/:id/ep/:epNum` endpoint |
| 2 | **Fetch-Stream** | Active | Secondary — scrapes ToonStream and AnimeSalt, multi-server support |
| 3 | **AnimeWorldIndia** | Local | Tertiary — local daemon service on `http://127.0.0.1:3001` |
| 4 | **Nekosia** | Standby | Image/asset API pass-through |
| 5 | **AnimeStreamingBoost** | Quarantined | Safely disabled, returns null without executing code |

### Caching Strategy

| Cache Type | TTL | Purpose |
|------------|-----|---------|
| animeMapping | 24 hours | Provider ID lookup cached by aniList/MAL ID |
| stream URL | 10 minutes | Successful stream resolution cached |
| API Response | 5 minutes | Trending, popular, schedule data |

---

## 🗺️ Project Structure

```
KIZORA/
├── kizora-backend/                     # Node.js / Express API
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/                     # Mongoose data models
│       ├── providers/                  # Provider adapters
│       ├── routes/
│       ├── services/
│       └── utils/
│
└── kizora-frontend/                    # React 19 + Vite SPA
    └── src/
        ├── components/
        │   ├── common/                 # Spinner, ErrorState, Toaster
        │   ├── domain/                 # AnimeCard, EpisodeList, VideoPlayer
        │   ├── layout/                 # Navbar, AppLayout
        │   └── navigation/           # SideMenu, BottomNav
        ├── pages/                      # All route pages
        ├── providers/                  # Auth, Theme, Watchlist
        ├── hooks/                      # useAnime, useWatchlist, etc.
        ├── services/                   # api.js, animeService.js
        └── assets/
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+
- **MongoDB** (Atlas or local) - *optional for stateless mode*

### Environment Variables

Create `kizora-backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
NODE_ENV=development

# Optional: override provider base URLs
ANIWIXI_API_URL=https://aniwixi.xyz/wp-json/aniwixi/v1
FETCH_STREAM_API_URL=https://fetch-stream.vercel.app
ANIME_WORLD_INDIA_API_URL=http://127.0.0.1:3001/api
```

### Running Locally

**Backend:**
```bash
cd kizora-backend
npm install
npm run dev        # starts on http://localhost:5000
```

**Frontend:**
```bash
cd kizora-frontend
npm install
npm run dev        # starts on http://localhost:5173
```

---

## 📱 Android App

**Status**: ✅ Ready for Release | 🚀 Workflow Configured | 🔧 Local Build Available

KIZORA is available as an Android APK that can be installed on your device:

### ✅ Installation Methods

#### Option 1: Android APK (Native App)

1. **Visit Releases**: Go to [Releases](https://github.com/AMpanda07/KIZORA/releases)
2. **Download APK**: Find the latest release asset (e.g., `kizora-android.apk` or `app-debug.apk`)
3. **Install**:
   - Enable "Install unknown apps" in your device settings
   - Tap the downloaded APK and follow the installation prompts

#### Option 2: Progressive Web App (PWA)

No installation required! Use KIZORA directly in your browser:
1. Open [kizora.vercel.app](https://kizora.vercel.app) in Chrome on Android
2. Tap the ⋮ menu → **"Add to Home screen"**
3. The app will be installed as a PWA with offline support

### AP Build Process

The Android APK is built automatically via GitHub Actions:

| Step | Tool | Purpose |
|------|------|---------|
| 1 | Capacitor @capacitor/core | Wrap web app as native container |
| 2 | Gradle | Build unsigned/debug APK |
| 3 | Signing Keys | Create release keystore for production |
| 4 | GitHub CLI | Publish to GitHub Releases |

**Workflow**: `.github/workflows/android-release.yml`

### APK Features
- Stream anime in HD quality (subbed & dubbed)
- Watchlist support with local persistence
- Episode navigation with progress tracking
- Multi-server switching (ArtPlayer, DPlayer, Ruby, Cloudy)
- Works offline when cached via service worker
- No Google Play Store required - sideload directly

### 🚀 Release Process

**Manual Trigger (Recommended):**
1. Go to Actions → "Build and Release Android APK"
2. Click "Run workflow"
3. Enter version (e.g., `1.0.0`)
4. Click "Run workflow"

**Automatic (via GitHub Release):**
1. Create a new release on GitHub
2. Tag version (e.g., `v1.0.0`)
3. Workflow automatically builds and publishes the APK

### Development: Building the APK Locally

```bash
cd kizora-frontend

# Install Capacitor
npm install @capacitor/core @capacitor/cli

# Initialize (if not done)
npx cap init kizora com.kizora.anime

# Add Android platform
npx cap add android

# Build the web app
npm run build

# Copy built web assets to Android project
npx cap copy android

# Open Android Studio (for building)
npx cap open android
```

In Android Studio:
1. Build → Build Bundle(s) / APK(s) → Build APK(s)
2. Find APK at: `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🏃 GitHub Actions

### Android Release Workflow

The project includes automated APK builds via GitHub Actions:

- **Trigger**: Release published or manual workflow dispatch
- **Build**: Capacitor → Gradle → Signed APK
- **Output**: Uploaded to GitHub Releases

See `.github/workflows/android-release.yml` for details.

---

## 🎨 Design System

### Color Palette

**Light Mode:**
- Background: Light Sand `#E8E3D8`
- Primary: Wine Red `#722F37`
- Text: Wine Red

**Dark Mode:**
- Background: Nights `#0A0B10`
- Primary: Crimson `#DC143C`
- Text: Crimson/Light Sand

**CSS Variables:**
```css
--color-global-primary-bg: Light Sand / Nights
--color-global-text: Wine Red / Crimson
--color-primary-accent: Wine Red / Crimson
--color-global-card: Light Sand card / Nights card
```

### Typography

- **Font Stack**: Outfit, Inter, system-ui, sans-serif
- **Display**: Gradient shimmer effect for headings
- **Body**: Clean, readable with proper line-height

### Key UI Components

- **Hero Section**: Full-width with blurred anime background
- **Anime Cards**: Glass-effect with hover animations
- **Video Player**: HLS.js with server quality selector
- **Navigation**: Mobile menu with safe area support

---

## 🔌 API Reference

### Provider Routes — `/api/provider`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/provider/stream/:animeId/:episodeNumber` | **Lazy single-episode stream resolution** across 5-provider fallback cascade |
| `GET` | `/api/provider/episode/:animeId/:episodeNumber` | Alias for lazy single-episode resolution |
| `GET` | `/api/provider/info/:animeId` | Anime metadata (AniList → Jikan → AniWixi → static catalog fallback) |
| `GET` | `/api/provider/episodes/:animeId` | Lazy episode list from `totalEpisodes` metadata |
| `GET` | `/api/provider/trending` | Trending anime list (cached 30 min) |
| `GET` | `/api/provider/popular` | Popular anime (cached 30 min) |
| `GET` | `/api/provider/recent` | Recently added anime (cached 30 min) |
| `GET` | `/api/provider/health` | Real-time health status of all providers |
| `GET` | `/api/provider/test/:animeId/:episodeNumber` | Diagnostic: test all providers for an episode |
| `GET` | `/api/provider/search` | Search anime by query, genre, or type |
| `GET` | `/api/provider/genres` | Full genre list (cached 24 hr) |
| `GET` | `/api/provider/schedule` | Weekly schedule (cached 1 hr) |

---

## 🧪 Testing Requirements

### Unit Tests Needed
- `fetchEpisodeStream` with various anime IDs
- `fetchAvailableServers` response format
- Provider fallback chain
- Cache hit/miss scenarios

### Integration Tests Needed
- Full watch flow: home → anime details → watch → episode select
- Search with empty, valid, and special character queries
- Episode loading with network failures
- Multiple provider fallback scenarios

### E2E Tests Needed
- User journey: Browse trending → Watch episode → Mark as watching
- Search → Filter by genre → Play anime
- Watchlist flow: Add → Mark as watching → Complete

---

## ⚠️ Risks & Considerations

- **API Rate Limits**: Ensure streaming backend can handle native app traffic
- **CORS**: May need to configure CORS for mobile app origin
- **Storage**: Consider offline download storage limits (Android internal storage)
- **Legal**: Ensure content licensing allows distribution

---

## 📅 Development Timeline

| Phase | Status | Description |
|-------|--------|-------------|
| Phase 1 | ✅ Complete | Audit & Foundation |
| Phase 2 | ✅ Complete | Performance Optimization |
| Phase 3 | ✅ Complete | Dynamic Content & Playback |
| Phase 4 | ✅ Complete | Verification & Testing |
| Phase 5 | ✅ Complete | Aniraku Features (Theater Mode, Keyboard) |
| Phase 6 | ✅ Complete | Final Production Build |
| Android App | ✅ Complete | PWA + APK Release |

---

## 📚 Documentation

- **[design.md](./design.md)** — Design philosophy, color system, page layouts
- **[timeline.md](./timeline.md)** — Implementation timeline and milestones
- **[CHANGES.md](./CHANGES.md)** — Daily development changelog

---

## 🐛 Report Issue

Found a bug or have a feature request? Create an issue in the [Issues](https://github.com/AMpanda07/KIZORA/issues) tab.

---

## 📄 License

ISC © [AMpanda07](https://github.com/AMpanda07)

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 🎯 Roadmap

### ✅ Completed Features
- [x] PWA installation with offline caching
- [x] Android APK build pipeline (GitHub Actions)
- [x] Anime banner backgrounds with blur effect
- [x] Glassmorphism UI with backdrop blur
- [x] Multi-server video player support

### 🚀 In Progress
- [ ] User authentication with persistent watch history
- [ ] Cloud sync for cross-device watchlists

### 📋 Planned Features
- [ ] **Offline episode downloads** — Save episodes for offline viewing
- [ ] **Push notifications** — Alerts for new episode releases
- [ ] **Chromecast / AirPlay support** — Cast to TV screens
- [ ] **Additional language dubs** — Expanded audio options

### 🎨 UI/UX Improvements
- [ ] Theater mode optimization
- [ ] Lights out/dark theme enhancement
- [ ] Keyboard shortcuts refinement
- [ ] Accessibility compliance (WCAG 2.1)

---

## 🔗 Links

- **Website**: [kizora.vercel.app](https://kizora.vercel.app)
- **GitHub**: [github.com/AMpanda07/KIZORA](https://github.com/AMpanda07/KIZORA)
- **Releases**: [APK Downloads](https://github.com/AMpanda07/KIZORA/releases)

---

## 🧭 Navigation

```
/           → Landing page (PWA welcome)
/home       → Main home with trending & recent
/search     → Search results
/schedule   → Weekly episode schedule
/watchlist  → Your saved anime
/profile    → User settings
/anime/:id  → Anime details page
/watch/:id/:ep → Episode player
```
# Kizora → Aniraku Parity Refactor Plan

## Phase 1: Theme & CSS Variables (Foundation)
- [ ] Update `index.css` with Aniraku's CSS custom properties
- [ ] Remove Tailwind `kz-*` classes, use CSS variables directly
- [ ] Add global styles for scrollbar, selection, focus-visible

## Phase 2: Core Components - Accessibility First
- [ ] `Input.jsx` - Add label support, proper ARIA
- [ ] `AnimeCard.jsx` - Add `aria-hidden` to decorative icons
- [ ] `VirtualEpisodeList.jsx` - Add focus-visible, keyboard nav
- [ ] `GenrePill.jsx` - Add focus styles
- [ ] `Button.jsx` - Ensure consistent focus ring
- [ ] `Search.jsx` - Add labels to selects

## Phase 3: VideoPlayer - Complete Rewrite (Modular)
- [ ] Create `components/Watch/VideoPlayer/` directory structure
- [ ] `MediaSource.jsx` - HLS/MP4/Embed abstraction
- [ ] `Controls.jsx` - Control bar with theater/lights
- [ ] `QualityMenu.jsx` - Quality selector popover
- [ ] `ProgressBar.jsx` - Seek bar component
- [ ] `Player.jsx` - Main orchestrator (like Aniraku's Player.tsx)
- [ ] Add keyboard shortcuts (Space, Arrows, F, Shift+T, Shift+L)
- [ ] Add theater mode + lights out
- [ ] Add error boundary integration

## Phase 4: Navbar - Aniraku Feature Parity
- [ ] Add `DropSearch` - Live search dropdown
- [ ] Add Random Anime button (dice)
- [ ] Add Notifications bell with badge
- [ ] Add Support heart button
- [ ] Improve profile dropdown with avatar
- [ ] Add SideMenu component
- [ ] Global shortcut integration (/, ⌘K, Shift+M, Shift+N)

## Phase 5: Watch Page - Full Parity
- [ ] Add `WatchErrorBoundary` component
- [ ] Add theater mode toggle (T key)
- [ ] Add lights out toggle (L key)
- [ ] Add episode navigation shortcuts (Shift+P/N, B/N)
- [ ] Add Sub/Dub language pills with auto-fallback
- [ ] Add server pool sanitization
- [ ] Add episode list auto-scroll to current
- [ ] Add NSFW gate (if needed)
- [ ] Add watch history sync (publishHistoryNow)

## Phase 6: Home Page - Aniraku Style
- [ ] Add trending carousel with Swiper (or CSS scroll-snap)
- [ ] Add "Continue Watching" row
- [ ] Add genre pills section
- [ ] Add seasonal/anime schedule

## Phase 7: Global Systems
- [ ] `useGlobalShortcuts` hook
- [ ] `aniraku:shortcut` event dispatcher
- [ ] Toast/Toaster system (sonner-style)
- [ ] ThemeProvider with CSS variables
- [ ] SettingsProvider

---

## Aniraku CSS Variables Reference

```css
:root {
  --global-primary-bg: #0a0a0f;
  --global-secondary-bg: #11111a;
  --global-tertiary-bg: #181824;
  --global-div: #1e1e2e;
  --global-div-tr: #1e1e2ecc;
  --global-border-color: #2a2a3e;
  --global-text: #e4e4e7;
  --global-text-muted: #7b7b8a;
  --global-accent: #b5a8ff;
  --primary-accent: #b5a8ff;
  --primary-accent-dk: #8b5cf6;
  --primary-accent-dk-tr: #8b5cf640;
  --primary-accent-tr: #b5a8ff40;
  --global-border-radius: 12px;
  --z-index-modal-backdrop: 100;
  --z-index-modal: 101;
  --ep-list-max: 60vh;
}
```

---

## File Structure After Refactor

```
kizora-frontend/src/
├── components/
│   ├── common/
│   │   ├── Button.jsx          ✅ (update focus)
│   │   ├── Input.jsx           🔧 (add label)
│   │   ├── Skeleton.jsx        ✅
│   │   ├── EmptyState.jsx      ✅
│   │   ├── ErrorState.jsx      ✅
│   │   └── Toast.jsx           🆕 (sonner-style)
│   ├── layout/
│   │   ├── KizoraNavbar.jsx    🔧 (major update)
│   │   ├── SideMenu.jsx        🆕
│   │   ├── DropSearch.jsx      🆕
│   │   ├── BottomNav.jsx       ✅ (exists)
│   │   └── AppLayout.jsx       ✅
│   ├── domain/
│   │   ├── AnimeCard.jsx       🔧 (aria-hidden)
│   │   ├── GenrePill.jsx       🔧 (focus)
│   │   └── VirtualEpisodeList.jsx 🔧 (focus, scroll)
│   └── Watch/
│       ├── VideoPlayer/
│       │   ├── Player.jsx           🆕 (main)
│       │   ├── MediaSource.jsx      🆕 (HLS/MP4/Embed)
│       │   ├── Controls.jsx         🆕 (bar + theater/lights)
│       │   ├── QualityMenu.jsx      🆕
│       │   ├── ProgressBar.jsx      🆕
│       │   └── index.js             🆕
│       ├── EpisodeList.jsx          🆕 (virtualized)
│       ├── MediaSource.jsx          🆕 (server picker)
│       ├── WatchAnimeData.jsx       🆕 (info panel)
│       └── WatchErrorBoundary.jsx   🆕
├── hooks/
│   ├── useGlobalShortcuts.js   🆕
│   ├── useStorage.js           ✅
│   ├── useAnime.js             ✅
│   └── useNsfw.js              🆕
├── providers/
│   ├── ThemeProvider.jsx       🆕
│   ├── SettingsProvider.jsx    🆕
│   └── AuthProvider.jsx        🆕 (stub)
├── pages/
│   ├── HomeNew.jsx             🔧 (aniraku style)
│   ├── Search.jsx              🔧 (labels)
│   ├── Watch.jsx               🔧 (major update)
│   ├── Schedule.jsx            ✅
│   ├── Watchlist.jsx           ✅
│   ├── Profile.jsx             ✅
│   └── AnimeDetails.jsx        ✅
├── services/
│   ├── api.js                  ✅
│   └── animeService.js         ✅
├── lib/
│   ├── sync.js                 🆕 (publishHistoryNow)
│   ├── episodeRatings.js       🆕
│   ├── watchEvents.js          🆕
│   ├── audioTracks.js          🆕
│   ├── upcomingMessages.js     🆕
│   ├── displayLanguage.js      🆕
│   └── seo.js                  🆕
├── utils/
│   ├── lazyRetry.js            🆕
│   ├── randomAnime.js          🆕
│   └── shortcuts.js            🆕
├── index.css                   🔧 (CSS variables)
├── App.jsx                     🔧 (providers)
└── main.jsx                    ✅
```
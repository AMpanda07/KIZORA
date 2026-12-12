---
name: Release KIZORA Android App
about: Create downloadable Android APK/PWA for KIZORA anime streaming app
title: 'Release: KIZORA Android App v1.0.0'
labels: enhancement, android, release, pwa
assignees: ''
---

## Summary

Release KIZORA as a downloadable Android application (APK) that allows users to install the app from GitHub Releases and use it like a native Android anime streaming app.

## Current Situation

- KIZORA frontend is built with React/Vite
- App runs as a web app at https://kizora.vercel.app
- No native Android wrapper or APK exists yet
- Users currently need to open the site in mobile browsers
- PWA support has been added but no downloadable APK

## Proposed Implementation

### Option A: Capacitor Android App (Recommended)
Convert the existing React app to a native Android APK using Capacitor:

1. **Install Capacitor**:
   ```bash
   cd kizora-frontend
   npm install @capacitor/core @capacitor/cli
   npx cap init kizora com.kizora.anime
   ```

2. **Add Android Platform**:
   ```bash
   npx cap add android
   ```

3. **Configure Android Build** in `android/App.java` or use Capacitor config:
   ```javascript
   // capacitor.config.ts
   export default {
     appId: 'com.kizora.anime',
     appName: 'KIZORA Anime',
     webDir: 'dist',
     bundledWebRuntime: false
   };
   ```

4. **Build APK**:
   ```bash
   npm run build
   npx cap copy android
   cd android
   ./gradlew assembleRelease
   ```

5. **Sign the APK**: Generate keystore for production signing
   ```bash
   keytool -genkey -v -keystore kizora-release-key.jks -alias kizora-key -keyalg RSA -keysize 2048 -validity 10000
   ```

### Option B: Expo React Native Wrapper
Use Expo to wrap the web app in a native container:
- Create Expo project
- Configure web build target
- Use `expo export --platform android`

## App Specifications

### App Identity
- **Name**: KIZORA Anime
- **Package**: com.kizora.anime
- **Version**: 1.0.0
- **Min SDK**: Android 24 (7.0 Nougat)

### Features to Include
- [x] Main anime library browsing
- [ ] Search functionality  
- [ ] Watch episodes
- [ ] Watchlist
- [ ] User authentication
- [ ] Offline content caching (optional)
- [ ] Push notifications for new episodes (future)

### Store Assets Needed
- [ ] App icon (512x512 PNG)
- [ ] Android launcher icons (mdpi to xxxhdpi - 48dp to 192dp)
- [ ] Feature graphic (1024x500)
- [ ] Screenshots (at least 2 screenshots)

## Technical Tasks

### Phase 1: PWA Enhancement ✅
- [x] Add `/public/manifest.json` with app metadata
- [x] Add service worker (`sw.js`) for caching
- [x] Configure meta tags for mobile
- [x] Test PWA installation on Chrome Android

### Phase 2: Capacitor Setup
- [ ] Install Capacitor dependencies
- [ ] Initialize Capacitor project
- [ ] Add Android platform
- [ ] Configure `capacitor.config.ts`
- [ ] Set up splash screen and icons

### Phase 3: Build & Release
- [ ] Create release workflow in `.github/workflows/android-release.yml`
- [ ] Generate keystore for signing (in GitHub Secrets)
- [ ] Build signed APK using GitHub Actions
- [ ] Upload to GitHub Releases
- [ ] Add download badge to README

## Files Created/Modified

### Created
- `/kizora-frontend/public/manifest.json` - PWA manifest
- `/kizora-frontend/public/sw.js` - Service worker for caching
- `.github/workflows/android-release.yml` - CI/CD for APK builds
- `/ISSUES/release-android-app.md` - This issue template

### Modified
- `index.html` - Added PWA meta tags
- `vite.config.js` - Copy PWA assets during build
- `README.md` - Added Android App section

## Installation Instructions for Users

### Manual APK Installation
1. Download `kizora-android.apk` from GitHub Releases
2. Enable "Install unknown apps" in Settings → Security
3. Tap the downloaded APK to install
4. Open KIZORA and allow permissions

### PWA Installation (Alternative - Already Working)
1. Visit https://kizora.vercel.app on Android Chrome
2. Tap the ⋮ menu → "Install KIZORA"
3. Confirm installation

## Risks & Considerations

- **API Rate Limits**: Ensure streaming backend can handle native app traffic
- **CORS**: May need to configure CORS for mobile app origin
- **Storage**: Consider offline download storage limits (Android internal storage)
- **Legal**: Ensure content licensing allows distribution

## References
- Similar anime apps: Crunchyroll, Funimation, Hulu Anime
- Capacitor docs: https://capacitorjs.com/docs
- PWA builder: https://www.pwabuilder.com/

---

**Labels**: `android`, `release`, `help wanted`
**Priority**: Medium - Users have requested mobile app access
**Status**: Partial - PWA support complete, APK build in progress
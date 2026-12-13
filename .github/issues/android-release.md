---
name: Android App Release
description: Create a downloadable Android APK for KIZORA anime streaming app
title: 'Release: KIZORA Android App v{{ version }}'
labels: enhancement, android, release, pwa
assignees: ''
---

## Summary

Release KIZORA as a downloadable Android APK that allows users to install the app from GitHub Releases and use it like a native Android anime streaming app.

## Current Situation

- KIZORA frontend is built with React/Vite
- App runs as a web app at https://kizora.vercel.app
- PWA support is implemented with manifest.json and sw.js
- Capacitor is configured for Android builds
- GitHub Actions workflow for automated APK builds is ready

## Release Checklist

### Pre-Release Tasks
- [ ] Update `package.json` version to target `1.0.0`
- [ ] Run `npm run build` in `kizora-frontend/` to generate production files
- [ ] Verify build output in `dist/` directory
- [ ] Test PWA functionality on mobile devices

### APK Build Steps
- [ ] Trigger GitHub Actions workflow (Actions → "Build and Release Android APK")
- [ ] Enter version: `1.0.0`
- [ ] Monitor build logs for completion
- [ ] Verify APK size and quality

### Release Steps
- [ ] Create new release on GitHub: `https://github.com/AMpanda07/KIZORA/releases`
- [ ] Tag version: `v1.0.0`
- [ ] Upload APK from workflow artifacts
- [ ] Add release notes:

```markdown
## KIZORA Android App v1.0.0

### What's New
- Native Android APK build using Capacitor
- Offline caching via Service Worker
- Anime banner backgrounds with blur effect
- Dark mode with Nights/Crimson theme
- Multi-server video player support

### Install Instructions
1. Download the APK file below
2. Enable "Install unknown apps" in Settings → Apps → Special access
3. Tap the downloaded APK and follow prompts
```

## APK Files

| Platform | Architecture | Download |
|----------|-------------|----------|
| Android | ARM64 | `app-release-unsigned.apk` (or signed if keystore configured) |

## Verification Steps

After release:
- [ ] Test clean install on Android 11+ device
- [ ] Verify PWA icon appears on home screen
- [ ] Test offline mode (cached content)
- [ ] Verify no console errors in dev tools

## Notes

- APK is self-signed for beta distribution
- Production release requires proper keystore configuration
- PWA is always available at kizora.vercel.app as fallback
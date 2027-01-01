# Music — Apple Music (iOS 26/27 Liquid Glass) for Spotify

A React + TypeScript + Capacitor Android music player styled after Apple Music's **iOS 26/27 Liquid Glass** interface, powered by **Spotify OAuth 2.0 PKCE**, the **Spotify Web API**, and **Spotify Connect** playback control.

Includes a built-in **Demo Mode** so every screen, Liquid Glass surface, animated mesh gradient, synced lyrics view, and queue interaction works immediately before you connect Spotify.

## Features

- **iOS 26/27 Liquid Glass Navigation**: floating translucent tab pill (`Home`, `Library`) with scroll-to-minimize behavior, detached circular Search button, and docked swipeable Mini-Player.
- **Adaptive Light & Dark Mode**: OLED black dark mode, crisp white light mode, or system-aware `Auto` switching.
- **Full-Screen Now Playing Sheet**: dynamic album-art mesh gradient backdrop, spring-scaled artwork, interactive scrubber, volume slider, **Synced Lyrics** (tap any line to seek, powered by LRCLIB), **Playing Next Queue**, and **Spotify Connect Device Picker**.
- **Spotify Premium Library & Playback**: OAuth 2.0 PKCE sign-in with automatic token refresh—browse your Playlists, Albums, Artists, Liked Songs, Recently Played, and Search results, and control playback on any active Spotify Connect device.

## Run Locally (Web Preview)

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. (On desktop screens it renders inside a phone preview frame; on Android phones it runs 100% edge-to-edge.)

## Connect Your Spotify Account

1. Go to [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) and click **Create app**.
2. Enable **Web API** and add both **Redirect URIs**:
   - Web Preview: `http://127.0.0.1:5173/callback`
   - Android APK: `amspotify://callback`
3. Copy your **Client ID**.
4. In the app, tap the top-right **Profile icon → Account & Settings**, paste your Client ID, and tap **Connect with Spotify**.

> **Note:** Remote playback control via Spotify Connect requires **Spotify Premium** and an active Spotify app running on your phone or speaker.

## Build the Android APK

### Option A: Cloud Build via GitHub Actions (No Android Studio Needed)
1. Push this repository to GitHub.
2. Open the **Actions** tab and run **Build Android APK**.
3. Download the `Music-Spotify-Skin-debug-apk` artifact and install `app-debug.apk` on your Android phone.

### Option B: Local Build with Android Studio
1. Install JDK 17+ and Android Studio.
2. Run:
   ```bash
   npm run cap:sync
   npm run cap:open
   ```
3. In Android Studio, click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## Automatic Over-the-Air (OTA) Updates

This app includes offline-cached self-hosted OTA updates powered by `@capgo/capacitor-updater` and **GitHub Pages**:
- After installing the APK once, every push to `main` automatically publishes a new `dist.zip` bundle and `version.json` manifest to GitHub Pages.
- The app silently checks for updates on launch/resume, caches the new bundle locally for offline use, and applies it on the next restart—or tap **Profile → Account & Settings → Check & Install Update** to apply immediately.
- You only need to reinstall the APK if a new native Android plugin or permission is added.

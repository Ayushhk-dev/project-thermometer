<div align="center">

<img src="public/images/icon.png" alt="Thermometer logo" width="88" height="88" />

# Thermometer

**Plan the work. Hold the focus. Make time count.**

A calm, local-first study planning, distraction-free focus, and collaboration workspace for **Web**, **Windows (Tauri 2)**, **Linux (Tauri 2)**, and **Android (Capacitor 8)**.

<p>
  <strong>100% Free</strong> · <strong>No Accounts</strong> · <strong>No Ads</strong> · <strong>Local-First</strong>
</p>

</div>

---

<p align="center">
  <img src="public/images/underwater-hero.jpg" alt="Thermometer atmospheric underwater backdrop" width="100%" />
</p>

> *"Be so deeply immersed in your work that the world disappears, time dissolves, and only creation remains."*

Thermometer is built around a simple idea: focus isn't measured in frantic hours — it's built in quiet, deliberate sessions where time feels yours again.

---

## What's New in v2.0

- **Distraction Blocker & Focus Lock** — Native app blocking on **Windows**, **Android**, and **Linux (X11)** with real app icons, Focus Lock enforcement, and a triggered wait-time overlay (0–100 min) that appears only while an active focus session is running and you open a selected app. *(Wayland and Web truthfully report unsupported status instead of faking protection.)*
- **Study Together** — Private collaborative rooms with room codes, shared focus timer, participant status, chat with emoji reactions, and user-controlled WebRTC microphone, camera, and screen share.
- **Thermometer Sync (No Accounts)** — Pair devices using a QR code (with live camera scanner) or an 8-character single-use pairing code. Supports two-way encrypted sync (`AES-GCM`), offline outbox queueing, deduplication, and device revocation over LAN or a self-hosted relay.
- **Workspaces** — Save reusable focus environments combining tasks, durations, automatic or manual break settings, themes, and sound presets.
- **Global Quick Capture** — Quickly capture tasks, notes, and reminders from anywhere inside the app (`Ctrl + Shift + Alt`).
- **Smart Break System** — Adaptive focus-interval reminders with configurable microbreaks, long breaks, snoozing, guided activity prompts, optional break music transitions, and break analytics.
- **Focus Timeline** — Chronological Day / Week / Month focus-session timeline alongside subject-wise analytics and daily streaks.
- **40 Offline Tracks + 18-Layer Focus Sound Mixer** — Expanded built-in library (Lo-fi, Classical, Nature, Ambient, Frequency-inspired, Atmospheric), custom local audio import (`MP3`, `WAV`, `OGG`, `FLAC`, `M4A/AAC`), playlists, favourites, shuffle/repeat, and mixable ambient sound layers.
- **10 Full Atmospheric Themes** — Expanded from 4 to 10 complete themes (`Abyss`, `Aurora`, `Forest`, `Ember`, `Crimson`, `Obsidian`, `Arctic`, `Sakura`, `Solar`, and `Amethyst`) with instant click-to-apply switching and a translucent theme-tinted sidebar.
- **Linux Desktop Port** — Genuine Tauri 2 + WebKitGTK 4.1 Linux port (`platforms/linux/`) with XDG `.desktop` app discovery, `notify-send` notifications, StatusNotifier tray icon, user-level autostart, X11 EWMH Distraction Blocker, truthful Wayland handling, and automated `.AppImage` / `.deb` / `.rpm` builds via GitHub Actions.
- **First-Install Guided Onboarding** — Interactive walkthrough on native Windows and Android installs covering Distraction Blocker and Study Together.

---

## Core Features

### 1. Focus Timer & Smart Break System
- Timestamp-based countdown engine that stays accurate across tab switches, sleep, page refreshes, and app restarts.
- Clear state machine: **Ready → Running → Paused → Completed** (plus explicit handling for interrupted sessions).
- Configurable focus durations, microbreaks, long breaks, snoozing, guided break prompts, and a distraction-free **Focus Mode**.

### 2. Distraction Blocker & Focus Lock
- Select only the installed apps you want to guard — nothing is blocked automatically.
- Real app icons on Windows and Android, with local usage tracking and override controls.
- The wait-time slider appears **exclusively inside the triggered overlay** during an active normal focus session (`0` = *Use now*, up to `100 min`). Never shown during idle, paused, or break states.
- Requires zero root/admin privileges and never collects keystrokes, screenshots, or browsing history.

### 3. Study Together
- Create or join private rooms with a room code — no account or login required.
- Shared focus sessions, participant list, real-time chat with emoji reactions, and opt-in microphone, camera, and screen sharing.
- Uses a lightweight self-hosted signaling server (`platforms/together-signaling/`).

### 4. Thermometer Sync
- Account-free multi-device sync using cryptographic device identities, QR codes, and single-use 8-character codes (`XXXX-XXXX`).
- End-to-end encrypted payloads with safe CRDT-style merging, offline outbox queue, and redacted diagnostic logs.
- Optional self-hosted relay server included in `platforms/sync-relay/`.

### 5. Workspaces, Smart Scheduling & Quick Capture
- Save dedicated **Workspaces** with task links, durations, themes, and music presets.
- Weekly calendar with day selection, task CRUD, completion states, and direct task linking into the Focus timer.
- **Quick Capture** (`Ctrl + Shift + Alt`) for fast tasks, notes, and reminders.
- Native reminders on Windows (scheduled toast), Android (local alarm channel), and Linux (`notify-send` while running / in tray).

### 6. Ten Complete Atmospheric Themes
Every theme styles the entire interface — backgrounds, surfaces, borders, text hierarchy, controls, and overlays — not just accent colors:

| Theme | Mood |
|---|---|
| **Abyss** | Deep underwater charcoal & muted teal lighting |
| **Forest** | Quiet botanical greens & grounded darkness |
| **Aurora** | Nocturnal indigo & soft violet polar ribbons |
| **Ember** | Warm candlelit charcoal & muted amber glow |
| **Crimson** | Deep velvet dark with restrained scarlet highlights |
| **Obsidian** | Pure `#000000` monochrome black & crisp grayscale |
| **Arctic** | Frozen midnight blue & icy cyan illumination |
| **Sakura** | Deep plum charcoal softened by muted rose accents |
| **Solar** | Dark bronze & warm amber golden highlights |
| **Amethyst** | Deep twilight purple & refined lavender atmosphere |

<p align="center">
  <img src="public/images/theme-forest.png" alt="Forest theme backdrop" width="32%" />
  <img src="public/images/theme-aurora.png" alt="Aurora theme backdrop" width="32%" />
  <img src="public/images/theme-ember.png" alt="Ember theme backdrop" width="32%" />
</p>

### 7. Music Library (40 Offline Tracks) & 18-Layer Sound Mixer
- **40 built-in offline Web Audio tracks** across Lo-fi, Classical, Noise & Nature, Ambient, Frequency-inspired, and Atmospheric categories.
- **18-layer Focus Sound Mixer** to blend rain, wind, fireplace, crickets, brown/pink/white noise, and more simultaneously.
- **Local audio import** (`MP3`, `WAV`, `OGG`, `FLAC`, `M4A/AAC`), custom playlists, favourites, recently played, search, shuffle, and repeat.

### 8. Analytics, Focus Timeline & Data Privacy
- Total focus time, completed sessions, today's focus time, daily streaks, and **Focus Timeline** (Day / Week / Month).
- Break analytics (completed, skipped, snoozed, duration, microbreak vs long break).
- Inline session editing & deletion — derived strictly from real local IndexedDB records.
- Validated **JSON export & import** for full portability and backups.

---

## 100% Free. Always.

- Free forever — no subscriptions or paywalls
- No advertisements or trackers
- No mandatory accounts or sign-ups
- No locked features
- Local-first and privacy-first by design

---

## Platform Support

| Platform | Tech Stack | Distraction Blocker | Native Reminders | Status |
|---|---|---|---|---|
| **Web** | React 19, TypeScript, Vite 8, Tailwind CSS v4 | Not available in browsers | In-app / browser (when open) | Available |
| **Windows (x64)** | Tauri 2 + system tray | Native foreground monitor | Windows scheduled toast | Available |
| **Android** | Capacitor 8 | Usage Access + overlay | Android local notifications | Available |
| **Linux (x64)** | Tauri 2 + WebKitGTK 4.1 | X11 EWMH (Wayland reported unavailable) | `notify-send` while running / in tray | Source ready (CI builds `.AppImage`, `.deb`, `.rpm`) |

---

## Project Structure

```text
project-thermometer/
├── src/                         # Shared React 19 + TypeScript frontend
│   ├── app/                     # Routing & root shell
│   ├── modules/
│   │   ├── landing/             # Public landing page
│   │   ├── download/            # /download page & platform comparison
│   │   ├── legal/               # Privacy & 404 pages
│   │   └── study-app/           # Focus dashboard, themes, 40-track audio, mixer,
│   │                            # blocker, workspaces, timeline, sync & Study Together
│   └── shared/                  # Platform bridges (desktop.ts, android.ts, blockerBridge.ts)
├── public/images/               # Brand icon, hero backdrop, hourglass, theme backgrounds
├── platforms/
│   ├── windows/                 # Tauri 2 Windows desktop shell
│   ├── linux/                   # Tauri 2 Linux desktop shell + build-linux.sh + parity matrix
│   ├── sync-relay/              # Optional self-hosted encrypted Sync WebSocket relay
│   └── together-signaling/      # Optional self-hosted Study Together signaling server
├── android/                     # Capacitor 8 Android project + native blocker service
├── .github/workflows/           # CI builders for Windows (NSIS) & Linux (AppImage/.deb/.rpm)
├── capacitor.config.ts          # Capacitor configuration
└── vite.config.ts               # Vite & Vitest configuration
```

---

## Local Development

```bash
# Install dependencies
npm install

# Run web dev server
npm run dev

# Type-check & run tests
npm run typecheck
npm test

# Production web build (dist/)
npm run build
```

### Windows Desktop Build (Tauri 2)

Requires Rust (`cargo` / `rustc`) and WebView2:

```powershell
npx @tauri-apps/cli@2 build --config platforms/windows/src-tauri/tauri.conf.json
```

### Linux Desktop Build (Tauri 2)

On **Ubuntu 22.04+ / Debian 12+**:

```bash
sudo apt update && sudo apt install -y \
  libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev \
  librsvg2-dev libnotify-bin x11-utils

./platforms/linux/build-linux.sh
```

Or run the **Build Linux Packages (Tauri 2)** workflow directly in GitHub Actions to generate `Thermometer-Linux-x64.AppImage`, `Thermometer-Linux-x64.deb`, and `Thermometer-Linux-x64.rpm`. See [`platforms/linux/README.md`](platforms/linux/README.md) for the full Windows-to-Linux parity matrix and X11/Wayland notes.

### Android APK Build (Capacitor 8)

Requires JDK 21 and the Android SDK (`ANDROID_HOME`):

```powershell
npm run cap:sync:android
cd android
.\gradlew assembleDebug
```

---

<div align="center">
  <sub>Built for quiet, deliberate work.</sub>
</div>

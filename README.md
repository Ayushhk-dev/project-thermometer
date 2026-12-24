<div align="center">

<img src="public/images/icon.png" alt="Thermometer logo" width="84" height="84" />

# Thermometer

**Plan the work. Hold the focus. Make time count.**

A calm, local-first study planning and focus application for **Web**, **Windows (Tauri 2)**, and **Android (Capacitor 8)**.

100% free · No accounts · No ads · No mandatory cloud sync

</div>

---

<p align="center">
  <img src="public/images/underwater-hero.jpg" alt="Thermometer atmospheric underwater backdrop" width="100%" />
</p>

## Features

- **Focus Timer** — Timestamp-based countdown engine that stays accurate across tab switches, sleep, page refreshes, and app restarts.
- **Break Timer** — Dedicated short and long break screen with seamless handoff back to Focus.
- **Schedule** — Weekly calendar with task CRUD, local timezone handling, and native scheduled reminders (**Windows toast** & **Android local notifications**).
- **Analytics & Streaks** — Total focus time, completed sessions, daily/weekly/monthly trends, subject breakdown, and inline session editing — all computed from real local records.
- **Ambient Sounds** — 13 offline Web Audio ambient channels inside a compact floating popover (no streaming URLs required).
- **Four Complete Themes** — `Abyss`, `Aurora`, `Forest`, and `Ember`, persisted locally with theme previews in Settings.
- **Local-First Data & Backup** — Stored in IndexedDB on-device with validated JSON export/import to move data between Web, Windows, and Android.

## Platform Support

| Platform | Tech Stack | Status |
|---|---|---|
| **Web** | React 19, TypeScript, Vite 8, Tailwind CSS v4 | Available |
| **Windows (x64)** | Tauri 2 (shared frontend + native scheduled toast + system tray) | Available |
| **Android** | Capacitor 8 (shared frontend + native scheduled local notifications) | v1.0 |
| **Linux** | Planned | Coming Soon |

## Project Structure

```text
project-thermometer/
├── src/                    # Shared React + TypeScript frontend
│   ├── app/                # Routing & root shell
│   ├── modules/
│   │   ├── landing/        # Public landing page
│   │   ├── download/       # /download comparison & download page
│   │   ├── legal/          # Privacy & 404 pages
│   │   └── study-app/      # Focus dashboard (timer, break, music, analytics, schedule, settings)
│   └── shared/             # Platform bridges (desktop.ts, android.ts), UI primitives, constants
├── public/images/          # Brand icon, hero backdrop, theme backgrounds
├── platforms/windows/      # Tauri 2 Windows desktop shell
├── android/                # Capacitor 8 Android project
├── capacitor.config.ts     # Capacitor configuration
└── vite.config.ts          # Vite & Vitest configuration
```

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
cd platforms/windows/src-tauri
npx @tauri-apps/cli@2 build --bundles nsis
```

### Android APK Build (Capacitor 8)

Requires JDK 21 and the Android SDK (`ANDROID_HOME`):

```powershell
npm run cap:sync:android
cd android
.\gradlew assembleDebug
```

## Privacy

Thermometer stores your tasks, focus history, timer state, and preferences locally on your device. No account, tracking, or backend server is required.

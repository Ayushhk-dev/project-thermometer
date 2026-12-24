<div align="center">

<img src="public/images/icon.png" alt="Thermometer logo" width="88" height="88" />

# Thermometer

**Plan the work. Hold the focus. Make time count.**

A calm, local-first study planning and focus workspace for **Web**, **Windows (Tauri 2)**, and **Android (Capacitor 8)**.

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

## What It Includes

### 1. Focus Timer
- Timestamp-based countdown engine that stays accurate across tab switches, sleep, page refreshes, and app restarts.
- Clear state machine: **Ready → Running → Paused → Completed** (plus explicit handling for interrupted sessions).
- Start, pause, resume, reset, customizable focus & break durations, and a distraction-free **Focus Mode**.

### 2. Break Timer
- Dedicated short and long break screen with a calmer atmosphere.
- Preserves your active focus session label and lets you transition right back into studying.

### 3. Smart Scheduling
- Weekly calendar with day selection, week navigation, task creation, editing, completion, and deletion.
- Link any scheduled task directly into the Focus timer.
- **Native scheduled reminders** on Windows (toast notifications) and Android (local notifications) designed to alert you with *"Let's Begin This Session"* even when the app is closed.

### 4. Atmospheric Themes
Four complete visual environments — not just accent colour swaps — persisted locally across sessions:

| Theme | Mood |
|---|---|
| **Abyss** | Deep underwater charcoal & muted teal lighting |
| **Aurora** | Dark atmospheric blue & soft luminous tones |
| **Forest** | Quiet botanical greens & grounded darkness |
| **Ember** | Warm dark charcoal & restrained amber glow |

<p align="center">
  <img src="public/images/theme-forest.png" alt="Forest theme backdrop" width="32%" />
  <img src="public/images/theme-aurora.png" alt="Aurora theme backdrop" width="32%" />
  <img src="public/images/theme-ember.png" alt="Ember theme backdrop" width="32%" />
</p>

### 5. Focus Sounds
- **13 offline Web Audio ambient channels** inside a compact floating Music popover.
- No external streaming URLs, no accounts, and works completely offline.
- Play/pause, volume control, mute, and quick category filters.

### 6. Analytics & Session History
- Total focus time, completed sessions, today's focus time, and daily streaks.
- Daily, weekly, and monthly chart views with subject-wise distribution.
- Inline session editing & deletion — all derived strictly from real local records (never fabricated data).

### 7. Customization & Data Privacy
- Organized Settings panel: General, Pomodoro, Appearance & Themes, Notifications, Sound & Audio, Focus Behaviour, and Data & Privacy.
- **IndexedDB local-first storage** — your data stays on your device.
- Validated **JSON export & import** so you can back up or move your data between Web, Windows, and Android anytime.

---

## How It Works

1. **Plan** — Set your subject or add tasks to the weekly Schedule.
2. **Focus** — Launch a timed session, turn on ambient sound if helpful, and enter Focus Mode.
3. **Review** — Track streaks, completed sessions, and time distribution in Analytics.

<p align="center">
  <img src="public/images/hourglass.png" alt="Thermometer hourglass visual" width="120" />
</p>

---

## 100% Free. Always.

- Free forever — no subscriptions or paywalls
- No advertisements or trackers
- No mandatory accounts or sign-ups
- No locked features
- Local-first by design

---

## Platform Support

| Platform | Tech Stack | Native Reminders | Status |
|---|---|---|---|
| **Web** | React 19, TypeScript, Vite 8, Tailwind CSS v4 | In-app / browser (when open) | Available |
| **Windows (x64)** | Tauri 2 (shared frontend + system tray) | Windows scheduled toast | Available |
| **Android** | Capacitor 8 (shared frontend) | Android local notifications (`AlarmManager`) | v1.0 |
| **Linux** | Planned | Planned | Coming Soon |

---

## FAQ

**Does Thermometer require an account?**  
No. Open the app and start focusing immediately.

**Does my data sync automatically between the website, Windows, and Android?**  
No. Each platform stores its own local database. Use **Settings → Data & Privacy → Export / Import JSON** to move your data manually.

**Can scheduled reminders fire when the app is closed?**  
- **Web:** Not guaranteed once the tab is closed.  
- **Windows:** Yes, via Windows scheduled toast notifications (PC must be powered on and awake).  
- **Android:** Yes, via native local notifications (subject to Android `POST_NOTIFICATIONS` and exact-alarm permissions).

**Will my data stay on my device?**  
Yes. All tasks, sessions, timer state, and preferences are stored locally in IndexedDB.

---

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
├── public/images/          # Brand icon, hero backdrop, hourglass, theme backgrounds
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

---

<div align="center">
  <sub>Built for quiet, deliberate work.</sub>
</div>

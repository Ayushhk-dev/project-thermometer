# Thermometer v2.0 — Linux Desktop Port (`platforms/linux/`)

Genuine Tauri 2 + WebKitGTK 4.1 Linux desktop application sharing the exact React frontend, themes, 40 offline audio tracks, Sound Mixer, Analytics/Focus Timeline, Schedule, Workspaces, Quick Capture, Study Together, and Thermometer Sync data model with Windows.

## Build Status & Host Limitation Notice

- **Current build host:** Windows (no WSL, no Docker installed).
- **Important:** Tauri 2 cannot compile native Linux WebKitGTK binaries or bundle `.AppImage`, `.deb`, or `.rpm` on Windows. All Linux Rust modules, configs, desktop entries, AppStream metadata, and build scripts are implemented here and ready to compile on **Ubuntu 22.04 LTS** or **Debian 12** (recommended baseline for broad `glibc` compatibility).
- No Linux binary packages have been compiled or runtime-tested on a live Linux session yet.

## Windows-to-Linux Feature Parity Matrix

| Feature | Windows Implementation | Linux Implementation | Native API / Mechanism | Status |
|---|---|---|---|---|
| Focus & break timer | Shared React timer | Shared React timer | Timestamp-based, survives hide/background | Shared (tested) |
| 10 full themes | Shared CSS tokens | Shared CSS tokens | WebKitGTK 4.1 rendering | Shared (tested) |
| 40 offline audio tracks + Mixer | Web Audio API | Web Audio API | Local assets bundled in app | Shared (tested) |
| Analytics, Session History, Timeline | IndexedDB | IndexedDB | Stored in XDG data dir | Shared (tested) |
| Schedule & Tasks | IndexedDB | IndexedDB | Local persistence + JSON export/import | Shared (tested) |
| Notifications | WinRT `ScheduledToastNotification` | `notify-send` (`libnotify-bin`) | Live while running (incl. tray); no universal closed-app daemon | Implemented (Linux test pending) |
| System tray / close-to-tray | Tauri tray icon | Tauri tray icon | StatusNotifier / `libayatana-appindicator3` | Implemented (Linux test pending) |
| Start at login (opt-in) | HKCU `Run` registry key | `~/.config/autostart/app.thermometer.desktop.desktop` | XDG Autostart (user-level, no root) | Implemented (Linux test pending) |
| App discovery | Start Menu `.lnk` + icons | XDG `.desktop` dirs (incl. Flatpak & Snap) | Safe parser, skips `NoDisplay`/`Hidden` | Implemented (Linux test pending) |
| Distraction Blocker (X11) | Win32 `GetForegroundWindow` | `xprop -root _NET_ACTIVE_WINDOW` + `_NET_WM_PID` + `/proc/<pid>/exe` | EWMH X11 (requires `x11-utils`, no root) | Implemented (X11 test pending) |
| Distraction Blocker (Wayland) | N/A | Truthful `not_supported` state | Wayland forbids global window spying by design | Honestly reported as unavailable |
| Safe app launching | `Command::new(exe)` | `Command::new(bin).args(...)` | No shell injection, field codes stripped | Implemented (Linux test pending) |
| XDG Portal probes | N/A | `gdbus introspect org.freedesktop.portal.Desktop` | Probes FileChooser, Background, GlobalShortcuts, ScreenCast | Implemented (Linux test pending) |
| Thermometer Sync | QR + 8-char code + AES-GCM WS | Same shared engine + CSP `ws: wss:` | Shared protocol & data model | Shared (live relay test pending) |
| Study Together | WebRTC + chat | WebRTC + portal ScreenCast/PipeWire | Signaling/TURN server required | Shared (live session test pending) |
| Focus Replay | Not specified in repo | Not implemented | No spec exists; no fake placeholder | Not implemented |
| Packaging | NSIS (`.exe`) | AppImage, `.deb`, `.rpm` | `build-linux.sh` / Tauri 2 CLI | Config ready (Linux build pending) |

## X11 vs Wayland Limitations

- **X11:** Active-window detection uses documented EWMH properties (`_NET_ACTIVE_WINDOW` and `_NET_WM_PID`) plus `/proc/<pid>/exe` (never relies on window titles alone). Requires `x11-utils` (`xprop`). Runs as the normal user — no root/sudo.
- **Wayland (GNOME, KDE Plasma, Sway, Hyprland, etc.):** Wayland blocks global active-window inspection for security. Thermometer **never** installs hidden extensions, scripts, or root daemons and **never** fakes `"Protection active"`. On Wayland it reports `wayland-restricted` / `not_supported` truthfully until an explicit, user-approved compositor-specific extension is optionally added.

## Building on Linux (Ubuntu 22.04+ / Debian 12+)

```bash
sudo apt update && sudo apt install -y \
  libwebkit2gtk-4.1-dev \
  build-essential \
  curl wget file \
  libxdo-dev \
  libssl-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev \
  libnotify-bin \
  x11-utils

./platforms/linux/build-linux.sh
```

Output bundles appear under `platforms/linux/src-tauri/target/release/bundle/`:
- `appimage/` — `.AppImage`
- `deb/` — `.deb`
- `rpm/` — `.rpm`

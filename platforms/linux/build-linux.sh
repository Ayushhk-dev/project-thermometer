#!/usr/bin/env bash
set -euo pipefail

# Reproducible Linux build script for Thermometer v2.0 (Tauri 2).
# Recommended build baseline: Ubuntu 22.04 LTS or Debian 12 (for broad glibc compatibility).

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

echo "==> Checking Linux build prerequisites..."
for pkg in pkg-config node npm cargo; do
  if ! command -v "$pkg" >/dev/null 2>&1; then
    echo "ERROR: Missing required tool: $pkg"
    exit 1
  fi
done

if ! pkg-config --exists webkit2gtk-4.1; then
  echo "ERROR: Missing webkit2gtk-4.1 development headers."
  echo "On Ubuntu 22.04+ / Debian 12+, install:"
  echo "  sudo apt update && sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libnotify-bin x11-utils"
  exit 1
fi

echo "==> Installing npm dependencies..."
npm ci

echo "==> Building shared desktop frontend..."
npm run build:desktop

echo "==> Building Linux Tauri 2 bundles (AppImage, deb, rpm)..."
cd "$ROOT_DIR/platforms/linux"
npx --prefix "$ROOT_DIR" @tauri-apps/cli@2 build --bundles appimage,deb,rpm

echo "==> Done! Check platforms/linux/src-tauri/target/release/bundle/ for .AppImage, .deb, and .rpm artifacts."

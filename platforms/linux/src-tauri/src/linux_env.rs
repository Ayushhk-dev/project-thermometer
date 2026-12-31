use serde::{Deserialize, Serialize};
use std::env;
use std::path::PathBuf;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinuxEnvironmentInfo {
    /// "x11" | "wayland" | "unknown"
    pub session_type: String,
    /// Raw XDG_CURRENT_DESKTOP (e.g. "GNOME", "KDE", "sway", "Hyprland", "XFCE").
    pub desktop: String,
    pub is_flatpak: bool,
    pub is_snap: bool,
    pub has_xprop: bool,
    pub has_notify_send: bool,
    pub has_dbus_send: bool,
    pub xdg_data_home: String,
    pub xdg_config_home: String,
    pub xdg_cache_home: String,
    pub blocker_backend: String,
    pub blocker_supported: bool,
    pub blocker_note: String,
}

fn command_exists(bin: &str) -> bool {
    let Some(path_var) = env::var_os("PATH") else {
        return false;
    };
    for dir in env::split_paths(&path_var) {
        if dir.join(bin).is_file() {
            return true;
        }
    }
    false
}

pub fn xdg_dir(env_key: &str, fallback_suffix: &str) -> PathBuf {
    if let Ok(val) = env::var(env_key) {
        let trimmed = val.trim();
        if !trimmed.is_empty() && trimmed.starts_with('/') {
            return PathBuf::from(trimmed);
        }
    }
    if let Ok(home) = env::var("HOME") {
        return PathBuf::from(home).join(fallback_suffix);
    }
    PathBuf::from(fallback_suffix)
}

pub fn detect_session_type() -> String {
    if let Ok(session) = env::var("XDG_SESSION_TYPE") {
        let lower = session.trim().to_lowercase();
        if lower == "wayland" || lower == "x11" {
            return lower;
        }
    }
    if env::var_os("WAYLAND_DISPLAY").is_some() {
        return "wayland".to_string();
    }
    if env::var_os("DISPLAY").is_some() {
        return "x11".to_string();
    }
    "unknown".to_string()
}

pub fn detect_linux_environment() -> LinuxEnvironmentInfo {
    let session_type = detect_session_type();
    let desktop = env::var("XDG_CURRENT_DESKTOP").unwrap_or_else(|_| "unknown".to_string());
    let is_flatpak = env::var_os("FLATPAK_ID").is_some();
    let is_snap = env::var_os("SNAP").is_some();
    let has_xprop = command_exists("xprop");
    let has_notify_send = command_exists("notify-send");
    let has_dbus_send = command_exists("dbus-send") || command_exists("gdbus");

    let (blocker_backend, blocker_supported, blocker_note) = match session_type.as_str() {
        "x11" if has_xprop => (
            "x11-ewmh".to_string(),
            true,
            "Active window detection uses X11 EWMH (_NET_ACTIVE_WINDOW / _NET_WM_PID). No root required.".to_string(),
        ),
        "x11" => (
            "x11-missing-xprop".to_string(),
            false,
            "Install x11-utils (xprop) to enable native X11 active-window detection.".to_string(),
        ),
        "wayland" => (
            "wayland-restricted".to_string(),
            false,
            "Wayland blocks global active-window inspection by design. Universal app blocking is unavailable without an optional compositor-specific integration (GNOME Shell extension or KWin script).".to_string(),
        ),
        _ => (
            "unknown".to_string(),
            false,
            "Could not verify X11 or Wayland display session. Distraction Blocker monitoring is disabled.".to_string(),
        ),
    };

    LinuxEnvironmentInfo {
        session_type,
        desktop,
        is_flatpak,
        is_snap,
        has_xprop,
        has_notify_send,
        has_dbus_send,
        xdg_data_home: xdg_dir("XDG_DATA_HOME", ".local/share")
            .to_string_lossy()
            .to_string(),
        xdg_config_home: xdg_dir("XDG_CONFIG_HOME", ".config")
            .to_string_lossy()
            .to_string(),
        xdg_cache_home: xdg_dir("XDG_CACHE_HOME", ".cache")
            .to_string_lossy()
            .to_string(),
        blocker_backend,
        blocker_supported,
        blocker_note,
    }
}

pub fn check_portal_interface(interface_name: &str) -> bool {
    let output = Command::new("gdbus")
        .args([
            "introspect",
            "--session",
            "--dest",
            "org.freedesktop.portal.Desktop",
            "--object-path",
            "/org/freedesktop/portal/desktop",
        ])
        .output();

    if let Ok(out) = output {
        if out.status.success() {
            let stdout = String::from_utf8_lossy(&out.stdout);
            return stdout.contains(interface_name);
        }
    }
    false
}

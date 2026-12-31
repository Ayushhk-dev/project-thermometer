use crate::linux_autostart::is_autostart_enabled;
use crate::linux_env::{detect_linux_environment, xdg_dir};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiscoveredLinuxApp {
    pub name: String,
    pub desktop_id: String,
    pub process_name: String,
    pub exec_path: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ForegroundLinuxAppInfo {
    pub process_name: String,
    pub desktop_id: String,
    pub exe_path: String,
    pub timestamp_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinuxBlockerPermissions {
    pub foreground_monitoring: String,
    pub installed_apps: String,
    pub notifications: String,
    pub auto_startup: String,
    pub session_type: String,
    pub desktop: String,
    pub backend: String,
    pub note: String,
    pub requires_admin: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UsageDeltaPayload {
    pub process_name: String,
    pub exe_path: String,
    pub date_key: String,
    pub delta_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BlockerMonitorConfig {
    pub active: bool,
    pub blocked_processes: Vec<String>,
}

#[derive(Default)]
pub struct BlockerRuntimeState {
    pub active: bool,
    pub blocked_processes: HashSet<String>,
    pub last_alert_at_ms: HashMap<String, u64>,
}

const PROTECTED_PROCESSES: &[&str] = &[
    "thermometer",
    "thermometer-linux",
    "gnome-shell",
    "kwin_x11",
    "kwin_wayland",
    "plasmashell",
    "systemd",
    "xorg",
    "xwayland",
    "dbus-daemon",
    "pipewire",
    "wireplumber",
];

fn normalize_name(raw: &str) -> String {
    let base = Path::new(raw)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or(raw);
    base.trim().to_lowercase()
}

pub fn is_protected_process(raw: &str) -> bool {
    let norm = normalize_name(raw);
    norm.is_empty() || PROTECTED_PROCESSES.contains(&norm.as_str())
}

fn now_epoch_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Pure-Rust UTC/date key calculation (zero subprocess spawning per second).
fn current_date_key() -> String {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let z = secs.div_euclid(86_400) + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = if m <= 2 { y + 1 } else { y };
    format!("{:04}-{:02}-{:02}", year, m, d)
}

fn strip_exec_field_codes(raw_exec: &str) -> Vec<String> {
    raw_exec
        .split_whitespace()
        .filter(|tok| !matches!(*tok, "%f" | "%F" | "%u" | "%U" | "%d" | "%D" | "%n" | "%N" | "%i" | "%c" | "%k" | "%v" | "%m"))
        .map(|tok| tok.trim_matches('"').to_string())
        .collect()
}

fn parse_desktop_file(path: &Path) -> Option<DiscoveredLinuxApp> {
    let content = fs::read_to_string(path).ok()?;
    let mut in_entry = false;
    let mut name: Option<String> = None;
    let mut exec_raw: Option<String> = None;
    let mut app_type: Option<String> = None;
    let mut hidden = false;
    let mut no_display = false;

    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if trimmed.starts_with('[') && trimmed.ends_with(']') {
            in_entry = trimmed == "[Desktop Entry]";
            continue;
        }
        if !in_entry {
            continue;
        }
        if let Some((k, v)) = trimmed.split_once('=') {
            match k.trim() {
                "Type" => app_type = Some(v.trim().to_string()),
                "Name" if name.is_none() => name = Some(v.trim().to_string()),
                "Exec" => exec_raw = Some(v.trim().to_string()),
                "Hidden" => hidden = v.trim().eq_ignore_ascii_case("true"),
                "NoDisplay" => no_display = v.trim().eq_ignore_ascii_case("true"),
                _ => {}
            }
        }
    }

    if app_type.as_deref() != Some("Application") || hidden || no_display {
        return None;
    }

    let name = name?;
    let exec_tokens = strip_exec_field_codes(&exec_raw?);
    let first_exec = exec_tokens.first()?.clone();
    let lower_name = name.to_lowercase();
    if lower_name.contains("uninstall") || lower_name.contains("settings") {
        return None;
    }

    let process_name = normalize_name(&first_exec);
    if is_protected_process(&process_name) {
        return None;
    }

    let desktop_id = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(&process_name)
        .to_lowercase();

    Some(DiscoveredLinuxApp {
        name,
        desktop_id,
        process_name,
        exec_path: first_exec,
    })
}

/// Discovers user-launchable Linux applications from XDG `.desktop` directories,
/// including Flatpak and Snap exports. Never scans the entire filesystem.
pub fn discover_linux_apps_inner() -> Vec<DiscoveredLinuxApp> {
    let mut dirs: Vec<PathBuf> = vec![
        xdg_dir("XDG_DATA_HOME", ".local/share").join("applications"),
        PathBuf::from("/usr/local/share/applications"),
        PathBuf::from("/usr/share/applications"),
        xdg_dir("XDG_DATA_HOME", ".local/share").join("flatpak/exports/share/applications"),
        PathBuf::from("/var/lib/flatpak/exports/share/applications"),
        PathBuf::from("/var/lib/snapd/desktop/applications"),
    ];
    dirs.dedup();

    let mut seen = HashSet::new();
    let mut out = Vec::new();

    for dir in dirs {
        let Ok(entries) = fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) != Some("desktop") {
                continue;
            }
            if let Some(app) = parse_desktop_file(&path) {
                if seen.insert(app.process_name.clone()) {
                    out.push(app);
                }
            }
        }
    }

    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    out
}

/// X11 active window identity via documented EWMH properties (`_NET_ACTIVE_WINDOW` -> `_NET_WM_PID` -> `/proc/<pid>/exe`).
/// Never relies on window titles alone. Returns None on Wayland without faking support.
pub fn get_foreground_app_inner() -> Option<ForegroundLinuxAppInfo> {
    let env_info = detect_linux_environment();
    if env_info.session_type != "x11" || !env_info.has_xprop {
        return None;
    }

    let root_out = Command::new("xprop")
        .args(["-root", "_NET_ACTIVE_WINDOW"])
        .output()
        .ok()?;
    if !root_out.status.success() {
        return None;
    }
    let root_text = String::from_utf8_lossy(&root_out.stdout);
    let win_id = root_text
        .split_whitespace()
        .find(|t| t.starts_with("0x") && *t != "0x0")?;

    let pid_out = Command::new("xprop")
        .args(["-id", win_id, "_NET_WM_PID"])
        .output()
        .ok()?;
    if !pid_out.status.success() {
        return None;
    }
    let pid_text = String::from_utf8_lossy(&pid_out.stdout);
    let pid: u32 = pid_text
        .split('=')
        .nth(1)?
        .trim()
        .parse()
        .ok()?;

    let exe_path = fs::read_link(format!("/proc/{pid}/exe"))
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_default();
    let comm = fs::read_to_string(format!("/proc/{pid}/comm"))
        .unwrap_or_default()
        .trim()
        .to_string();

    let process_name = if !exe_path.is_empty() {
        normalize_name(&exe_path)
    } else {
        normalize_name(&comm)
    };
    if process_name.is_empty() {
        return None;
    }

    Some(ForegroundLinuxAppInfo {
        desktop_id: process_name.clone(),
        process_name,
        exe_path,
        timestamp_ms: now_epoch_ms(),
    })
}

pub fn get_permissions_inner() -> LinuxBlockerPermissions {
    let env_info = detect_linux_environment();
    let autostart = is_autostart_enabled();

    LinuxBlockerPermissions {
        foreground_monitoring: if env_info.blocker_supported {
            "granted".to_string()
        } else {
            "not_supported".to_string()
        },
        installed_apps: "granted".to_string(),
        notifications: if env_info.has_notify_send || env_info.has_dbus_send {
            "granted".to_string()
        } else {
            "not_supported".to_string()
        },
        auto_startup: if autostart {
            "granted".to_string()
        } else {
            "not_requested".to_string()
        },
        session_type: env_info.session_type,
        desktop: env_info.desktop,
        backend: env_info.blocker_backend,
        note: env_info.blocker_note,
        requires_admin: false,
    }
}

/// Safely launches a resolved application binary directly without invoking a shell.
pub fn launch_linux_app_inner(exec_path: &str) -> Result<(), String> {
    let tokens = strip_exec_field_codes(exec_path);
    let Some(bin) = tokens.first() else {
        return Err("Application executable path is empty.".to_string());
    };
    let mut cmd = Command::new(bin);
    if tokens.len() > 1 {
        cmd.args(&tokens[1..]);
    }
    cmd.spawn().map(|_| ()).map_err(|e| e.to_string())
}

/// Lightweight 1.2s foreground monitor loop (X11 EWMH only; idles safely on Wayland).
/// Never kills or suspends processes, never reads keystrokes, screenshots, or URLs.
pub fn spawn_foreground_monitor(app: AppHandle, state: Arc<Mutex<BlockerRuntimeState>>) {
    std::thread::spawn(move || {
        let env_info = detect_linux_environment();
        if !env_info.blocker_supported {
            // Wayland or missing xprop: do not spin CPU or emit fake monitoring events.
            return;
        }

        let mut last_tick_ms = now_epoch_ms();
        loop {
            std::thread::sleep(std::time::Duration::from_millis(1200));
            let current_ms = now_epoch_ms();
            let elapsed = current_ms.saturating_sub(last_tick_ms).min(5_000);
            last_tick_ms = current_ms;

            let Some(fg) = get_foreground_app_inner() else {
                continue;
            };
            if is_protected_process(&fg.process_name) {
                continue;
            }

            let date_key = current_date_key();
            let _ = app.emit(
                "thermometer://blocker-usage-delta",
                UsageDeltaPayload {
                    process_name: fg.process_name.clone(),
                    exe_path: fg.exe_path.clone(),
                    date_key,
                    delta_ms: elapsed,
                },
            );

            let should_alert = if let Ok(mut guard) = state.lock() {
                if guard.active && guard.blocked_processes.contains(&fg.process_name) {
                    let prev = guard
                        .last_alert_at_ms
                        .get(&fg.process_name)
                        .copied()
                        .unwrap_or(0);
                    if current_ms.saturating_sub(prev) >= 8_000 {
                        guard.last_alert_at_ms.insert(fg.process_name.clone(), current_ms);
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            } else {
                false
            };

            if should_alert {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                }
                let _ = app.emit("thermometer://blocker-attempt", fg);
            }
        }
    });
}

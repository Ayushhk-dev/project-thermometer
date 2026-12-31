use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiscoveredWindowsApp {
    pub name: String,
    pub process_name: String,
    pub exe_path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub icon_data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ForegroundAppInfo {
    pub process_name: String,
    pub exe_path: String,
    pub window_title: String,
    pub timestamp_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowsBlockerPermissions {
    pub foreground_monitoring: String,
    pub installed_apps: String,
    pub notifications: String,
    pub auto_startup: String,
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
    "system",
    "idle",
    "smss",
    "csrss",
    "wininit",
    "services",
    "lsass",
    "svchost",
    "winlogon",
    "explorer",
    "dwm",
    "fontdrvhost",
    "sihost",
    "taskhostw",
    "conhost",
    "runtimebroker",
    "searchhost",
    "startmenuexperiencehost",
    "shellexperiencehost",
    "audiodg",
    "spoolsv",
    "msmpeng",
    "nissrv",
    "securityhealthservice",
    "smartscreen",
    "wdfilter",
    "defender",
    "thermometer",
    "thermometer-desktop",
    "webview2",
    "msedgewebview2",
];

fn normalize_process_name(raw: &str) -> String {
    let base = Path::new(raw)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or(raw);
    base.trim()
        .to_lowercase()
        .strip_suffix(".exe")
        .unwrap_or(base)
        .to_string()
}

pub fn is_protected_process(raw: &str) -> bool {
    let norm = normalize_process_name(raw);
    norm.is_empty() || PROTECTED_PROCESSES.contains(&norm.as_str())
}

fn now_epoch_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[cfg(target_os = "windows")]
mod win32 {
    use super::ForegroundAppInfo;
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStringExt;
    use std::path::Path;

    type HWND = *mut core::ffi::c_void;
    type HANDLE = *mut core::ffi::c_void;
    type DWORD = u32;
    type BOOL = i32;

    const PROCESS_QUERY_LIMITED_INFORMATION: DWORD = 0x1000;

    #[link(name = "user32")]
    extern "system" {
        fn GetForegroundWindow() -> HWND;
        fn GetWindowThreadProcessId(hwnd: HWND, process_id: *mut DWORD) -> DWORD;
        fn GetWindowTextW(hwnd: HWND, lp_string: *mut u16, n_max_count: i32) -> i32;
    }

    #[repr(C)]
    struct SYSTEMTIME {
        year: u16,
        month: u16,
        day_of_week: u16,
        day: u16,
        hour: u16,
        minute: u16,
        second: u16,
        milliseconds: u16,
    }

    #[link(name = "kernel32")]
    extern "system" {
        fn OpenProcess(desired_access: DWORD, inherit_handle: BOOL, process_id: DWORD) -> HANDLE;
        fn CloseHandle(handle: HANDLE) -> BOOL;
        fn QueryFullProcessImageNameW(
            process: HANDLE,
            flags: DWORD,
            exe_name: *mut u16,
            size: *mut DWORD,
        ) -> BOOL;
        fn GetLocalTime(lp_system_time: *mut SYSTEMTIME);
    }

    pub fn local_date_key_fast() -> String {
        unsafe {
            let mut st = SYSTEMTIME {
                year: 1970,
                month: 1,
                day_of_week: 0,
                day: 1,
                hour: 0,
                minute: 0,
                second: 0,
                milliseconds: 0,
            };
            GetLocalTime(&mut st);
            format!("{:04}-{:02}-{:02}", st.year, st.month, st.day)
        }
    }

    pub fn read_foreground_app() -> Option<ForegroundAppInfo> {
        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.is_null() {
                return None;
            }
            let mut pid: DWORD = 0;
            GetWindowThreadProcessId(hwnd, &mut pid);
            if pid == 0 {
                return None;
            }

            let mut title_buf = [0u16; 256];
            let title_len = GetWindowTextW(hwnd, title_buf.as_mut_ptr(), title_buf.len() as i32);
            let window_title = if title_len > 0 {
                OsString::from_wide(&title_buf[..title_len as usize])
                    .to_string_lossy()
                    .trim()
                    .to_string()
            } else {
                String::new()
            };

            let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
            if handle.is_null() {
                return None;
            }

            let mut path_buf = [0u16; 1024];
            let mut size: DWORD = path_buf.len() as DWORD;
            let ok = QueryFullProcessImageNameW(handle, 0, path_buf.as_mut_ptr(), &mut size);
            CloseHandle(handle);

            if ok == 0 || size == 0 {
                return None;
            }

            let exe_path = OsString::from_wide(&path_buf[..size as usize])
                .to_string_lossy()
                .to_string();
            let process_name = Path::new(&exe_path)
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("")
                .to_lowercase();

            if process_name.is_empty() {
                return None;
            }

            Some(ForegroundAppInfo {
                process_name,
                exe_path,
                window_title,
                timestamp_ms: super::now_epoch_ms(),
            })
        }
    }
}

pub fn get_foreground_app_inner() -> Option<ForegroundAppInfo> {
    #[cfg(target_os = "windows")]
    {
        return win32::read_foreground_app();
    }
    #[cfg(not(target_os = "windows"))]
    {
        None
    }
}

#[cfg(target_os = "windows")]
fn run_powershell_hidden(script: &str) -> Option<String> {
    let output = std::process::Command::new("powershell")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            script,
        ])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    Some(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

pub fn discover_windows_apps_inner() -> Vec<DiscoveredWindowsApp> {
    #[cfg(target_os = "windows")]
    {
        // Safe Start Menu shortcut scan (current user + machine Programs folder).
        // Zero admin elevation, zero full-disk scan, skips uninstallers & protected OS binaries.
        let script = r#"
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Drawing
function Get-ExeIconDataUrl($path) {
  try {
    $icon = [System.Drawing.Icon]::ExtractAssociatedIcon($path)
    if (-not $icon) { return $null }
    $bmp = $icon.ToBitmap()
    $resized = New-Object System.Drawing.Bitmap($bmp, 48, 48)
    $ms = New-Object System.IO.MemoryStream
    $resized.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $b64 = [Convert]::ToBase64String($ms.ToArray())
    $ms.Dispose(); $resized.Dispose(); $bmp.Dispose(); $icon.Dispose()
    if ($b64.Length -gt 0 -and $b64.Length -lt 48000) { return "data:image/png;base64,$b64" }
    return $null
  } catch { return $null }
}
$roots = @(
  "$env:ProgramData\Microsoft\Windows\Start Menu\Programs",
  "$env:APPDATA\Microsoft\Windows\Start Menu\Programs"
)
$shell = New-Object -ComObject WScript.Shell
$seen = @{}
$items = @()
foreach ($root in $roots) {
  if (-not (Test-Path $root)) { continue }
  Get-ChildItem -Path $root -Recurse -Filter '*.lnk' | ForEach-Object {
    try {
      $lnk = $shell.CreateShortcut($_.FullName)
      $target = $lnk.TargetPath
      if (-not $target -or -not ($target.ToLower().EndsWith('.exe'))) { return }
      if (-not (Test-Path $target)) { return }
      $name = [System.IO.Path]::GetFileNameWithoutExtension($_.Name).Trim()
      if ($name -match 'uninstall|setup|update|readme|help|license') { return }
      $proc = [System.IO.Path]::GetFileNameWithoutExtension($target).ToLower()
      if ($seen.ContainsKey($proc)) { return }
      $seen[$proc] = $true
      $iconUrl = Get-ExeIconDataUrl $target
      $items += [PSCustomObject]@{ name = $name; processName = $proc; exePath = $target; iconDataUrl = $iconUrl }
    } catch {}
  }
}
$items | Sort-Object name | ConvertTo-Json -Compress
"#;
        let Some(raw) = run_powershell_hidden(script) else {
            return Vec::new();
        };
        if raw.is_empty() {
            return Vec::new();
        }
        let parsed: Vec<DiscoveredWindowsApp> = if raw.starts_with('[') {
            serde_json::from_str(&raw).unwrap_or_default()
        } else {
            serde_json::from_str::<DiscoveredWindowsApp>(&raw)
                .map(|single| vec![single])
                .unwrap_or_default()
        };
        parsed
            .into_iter()
            .filter(|app| !is_protected_process(&app.process_name))
            .collect()
    }
    #[cfg(not(target_os = "windows"))]
    {
        Vec::new()
    }
}

pub fn pick_windows_exe_inner() -> Option<DiscoveredWindowsApp> {
    #[cfg(target_os = "windows")]
    {
        let script = r#"
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$dlg = New-Object System.Windows.Forms.OpenFileDialog
$dlg.Title = 'Select an application executable'
$dlg.Filter = 'Applications (*.exe)|*.exe'
$dlg.CheckFileExists = $true
if ($dlg.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) {
  $p = $dlg.FileName
  $name = [System.IO.Path]::GetFileNameWithoutExtension($p)
  $iconUrl = $null
  try {
    $icon = [System.Drawing.Icon]::ExtractAssociatedIcon($p)
    if ($icon) {
      $bmp = $icon.ToBitmap()
      $resized = New-Object System.Drawing.Bitmap($bmp, 48, 48)
      $ms = New-Object System.IO.MemoryStream
      $resized.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
      $b64 = [Convert]::ToBase64String($ms.ToArray())
      $ms.Dispose(); $resized.Dispose(); $bmp.Dispose(); $icon.Dispose()
      if ($b64.Length -gt 0 -and $b64.Length -lt 48000) { $iconUrl = "data:image/png;base64,$b64" }
    }
  } catch {}
  $obj = [PSCustomObject]@{ name = $name; processName = $name.ToLower(); exePath = $p; iconDataUrl = $iconUrl }
  $obj | ConvertTo-Json -Compress
}
"#;
        let raw = run_powershell_hidden(script)?;
        if raw.is_empty() {
            return None;
        }
        let app: DiscoveredWindowsApp = serde_json::from_str(&raw).ok()?;
        if is_protected_process(&app.process_name) {
            return None;
        }
        Some(app)
    }
    #[cfg(not(target_os = "windows"))]
    {
        None
    }
}

pub fn check_startup_enabled() -> bool {
    #[cfg(target_os = "windows")]
    {
        let script = r#"
$val = Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'Thermometer' -ErrorAction SilentlyContinue
if ($val -and $val.Thermometer) { '1' } else { '0' }
"#;
        return run_powershell_hidden(script).as_deref() == Some("1");
    }
    #[cfg(not(target_os = "windows"))]
    {
        false
    }
}

pub fn set_startup_enabled_inner(enabled: bool) -> bool {
    #[cfg(target_os = "windows")]
    {
        let Ok(exe) = std::env::current_exe() else {
            return false;
        };
        let exe_escaped = exe.to_string_lossy().replace('\'', "''");
        let script = if enabled {
            format!(
                "Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'Thermometer' -Value '\"{}\"' -Force",
                exe_escaped
            )
        } else {
            "Remove-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'Thermometer' -ErrorAction SilentlyContinue".to_string()
        };
        run_powershell_hidden(&script).is_some()
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = enabled;
        false
    }
}

pub fn get_permissions_inner() -> WindowsBlockerPermissions {
    let startup_enabled = check_startup_enabled();
    WindowsBlockerPermissions {
        foreground_monitoring: if cfg!(target_os = "windows") {
            "granted".to_string()
        } else {
            "not_supported".to_string()
        },
        installed_apps: if cfg!(target_os = "windows") {
            "granted".to_string()
        } else {
            "not_supported".to_string()
        },
        notifications: if cfg!(target_os = "windows") {
            "granted".to_string()
        } else {
            "not_supported".to_string()
        },
        auto_startup: if cfg!(target_os = "windows") {
            if startup_enabled {
                "granted".to_string()
            } else {
                "not_requested".to_string()
            }
        } else {
            "not_supported".to_string()
        },
        requires_admin: false,
    }
}

pub fn launch_windows_app_inner(exe_path: &str) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let path = Path::new(exe_path);
        if !path.exists() || !exe_path.to_lowercase().ends_with(".exe") {
            return Err("Executable path is missing or invalid.".to_string());
        }
        std::process::Command::new(path)
            .spawn()
            .map(|_| ())
            .map_err(|err| err.to_string())
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = exe_path;
        Err("Only supported on Windows.".to_string())
    }
}

/// Lightweight 1-second foreground window monitor.
/// Never kills processes abruptly, never reads keystrokes, screenshots, or URLs.
/// Emits `thermometer://blocker-attempt` when a selected blocked app comes to the foreground
/// and `thermometer://blocker-usage-delta` with real foreground usage milliseconds.
pub fn spawn_foreground_monitor(app: AppHandle, state: Arc<Mutex<BlockerRuntimeState>>) {
    #[cfg(target_os = "windows")]
    std::thread::spawn(move || {
        let mut last_tick_ms = now_epoch_ms();
        loop {
            std::thread::sleep(std::time::Duration::from_millis(1000));
            let current_ms = now_epoch_ms();
            let elapsed = current_ms.saturating_sub(last_tick_ms).min(5_000);
            last_tick_ms = current_ms;

            let Some(fg) = get_foreground_app_inner() else {
                continue;
            };
            if is_protected_process(&fg.process_name) {
                continue;
            }

            let date_key = current_local_date_key();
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
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (app, state);
    }
}

pub fn open_windows_settings_inner(target: &str) -> bool {
    #[cfg(target_os = "windows")]
    {
        let uri = match target {
            "notifications" => "ms-settings:notifications",
            "startup" => "ms-settings:startupapps",
            "privacy" => "ms-settings:privacy",
            _ => return false,
        };
        std::process::Command::new("explorer")
            .arg(uri)
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .is_ok()
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = target;
        false
    }
}

#[cfg(target_os = "windows")]
fn current_local_date_key() -> String {
    win32::local_date_key_fast()
}

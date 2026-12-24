use serde::{Deserialize, Serialize};
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeResult {
    pub ok: bool,
    pub supported: bool,
    pub message: Option<String>,
}

fn silent_powershell(script: &str) -> Command {
    let mut cmd = Command::new("powershell.exe");
    cmd.args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script]);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

const APP_USER_MODEL_ID: &str = "app.thermometer.desktop";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TaskNotificationPayload {
    pub task_id: String,
    pub title: String,
    pub subject: String,
    pub date: String,
    pub time: String,
    pub trigger_iso: String,
}

fn xml_escape(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}

fn ps_quote(input: &str) -> String {
    format!("'{}'", input.replace('\'', "''"))
}

fn sanitize_tag(task_id: &str) -> String {
    // Windows Toast Notification Tag max length is 64 chars (16 on older builds).
    let cleaned: String = task_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    if cleaned.len() <= 16 {
        cleaned
    } else {
        cleaned[cleaned.len() - 16..].to_string()
    }
}

/// Ensures Windows recognizes the app's AUMID for Toast notifications.
/// The NSIS installer creates the Start Menu shortcut; this registry check guarantees
/// proper display metadata when running in per-user mode.
pub fn ensure_app_identity() {
    #[cfg(target_os = "windows")]
    {
        let script = format!(
            "$k = 'HKCU:\\Software\\Classes\\AppUserModelId\\{aumid}'; \
             if (-not (Test-Path $k)) {{ New-Item -Path $k -Force | Out-Null }}; \
             Set-ItemProperty -Path $k -Name 'DisplayName' -Value 'Thermometer' -ErrorAction SilentlyContinue;",
            aumid = APP_USER_MODEL_ID
        );
        let _ = silent_powershell(&script).output();
    }
}

/// Schedules a native Windows `ScheduledToastNotification` using Windows Runtime APIs.
/// Delivered by Windows even when Thermometer's main window/process is closed.
/// (Windows must be powered on and awake during the OS delivery window.)
pub fn schedule_task_notification_inner(payload: &TaskNotificationPayload) -> NativeResult {
    #[cfg(not(target_os = "windows"))]
    {
        let _ = payload;
        return NativeResult {
            ok: false,
            supported: false,
            message: Some("Native scheduled toast notifications are Windows-only.".to_string()),
        };
    }

    #[cfg(target_os = "windows")]
    {
        let tag = sanitize_tag(&payload.task_id);
        let title_text = xml_escape(&format!("Upcoming: {}", payload.title));
        let body_text = xml_escape(&if payload.subject.trim().is_empty() {
            format!("Scheduled at {}", payload.time)
        } else {
            format!("{} · Scheduled at {}", payload.subject.trim(), payload.time)
        });
        let launch_arg = xml_escape(&format!("thermometer://schedule?task={}", payload.task_id));

        let xml = format!(
            "<toast activationType=\"protocol\" launch=\"{launch}\"><visual><binding template=\"ToastGeneric\"><text>{title}</text><text>{body}</text></binding></visual></toast>",
            launch = launch_arg,
            title = title_text,
            body = body_text
        );

        let script = format!(
            r#"
$ErrorActionPreference = 'Stop'
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier({aumid})
$tag = {tag}
$group = 'schedule'
foreach ($existing in $notifier.GetScheduledToastNotifications()) {{
  if ($existing.Tag -eq $tag -and $existing.Group -eq $group) {{
    $notifier.RemoveFromSchedule($existing)
  }}
}}
$delivery = [DateTimeOffset]::Parse({iso}).ToLocalTime()
if ($delivery -le [DateTimeOffset]::Now.AddSeconds(2)) {{
  Write-Output 'SKIPPED_PAST'
  exit 0
}}
$doc = New-Object Windows.Data.Xml.Dom.XmlDocument
$doc.LoadXml({xml})
$toast = New-Object Windows.UI.Notifications.ScheduledToastNotification($doc, $delivery)
$toast.Tag = $tag
$toast.Group = $group
$notifier.AddToSchedule($toast)
Write-Output 'SCHEDULED'
"#,
            aumid = ps_quote(APP_USER_MODEL_ID),
            tag = ps_quote(&tag),
            iso = ps_quote(&payload.trigger_iso),
            xml = ps_quote(&xml),
        );

        match silent_powershell(&script).output()
        {
            Ok(out) if out.status.success() => NativeResult {
                ok: true,
                supported: true,
                message: Some(String::from_utf8_lossy(&out.stdout).trim().to_string()),
            },
            Ok(out) => NativeResult {
                ok: false,
                supported: true,
                message: Some(String::from_utf8_lossy(&out.stderr).trim().to_string()),
            },
            Err(err) => NativeResult {
                ok: false,
                supported: true,
                message: Some(err.to_string()),
            },
        }
    }
}

pub fn cancel_task_notification_inner(task_id: &str) -> NativeResult {
    #[cfg(not(target_os = "windows"))]
    {
        let _ = task_id;
        return NativeResult {
            ok: false,
            supported: false,
            message: Some("Native scheduled toast notifications are Windows-only.".to_string()),
        };
    }

    #[cfg(target_os = "windows")]
    {
        let tag = sanitize_tag(task_id);
        let script = format!(
            r#"
$ErrorActionPreference = 'Stop'
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier({aumid})
foreach ($existing in $notifier.GetScheduledToastNotifications()) {{
  if ($existing.Tag -eq {tag} -and $existing.Group -eq 'schedule') {{
    $notifier.RemoveFromSchedule($existing)
  }}
}}
Write-Output 'CANCELLED'
"#,
            aumid = ps_quote(APP_USER_MODEL_ID),
            tag = ps_quote(&tag),
        );

        match silent_powershell(&script).output()
        {
            Ok(out) if out.status.success() => NativeResult {
                ok: true,
                supported: true,
                message: Some("Cancelled".to_string()),
            },
            Ok(out) => NativeResult {
                ok: false,
                supported: true,
                message: Some(String::from_utf8_lossy(&out.stderr).trim().to_string()),
            },
            Err(err) => NativeResult {
                ok: false,
                supported: true,
                message: Some(err.to_string()),
            },
        }
    }
}

pub fn sync_task_notifications_inner(payloads: &[TaskNotificationPayload]) -> NativeResult {
    #[cfg(not(target_os = "windows"))]
    {
        let _ = payloads;
        return NativeResult {
            ok: false,
            supported: false,
            message: Some("Native scheduled toast notifications are Windows-only.".to_string()),
        };
    }

    #[cfg(target_os = "windows")]
    {
        // Clear previous schedule-group toasts first to eliminate duplicates/orphans.
        let clear_script = format!(
            r#"
$ErrorActionPreference = 'Stop'
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier({aumid})
foreach ($existing in $notifier.GetScheduledToastNotifications()) {{
  if ($existing.Group -eq 'schedule') {{
    $notifier.RemoveFromSchedule($existing)
  }}
}}
"#,
            aumid = ps_quote(APP_USER_MODEL_ID),
        );
        let _ = silent_powershell(&clear_script).output();

        let mut scheduled = 0usize;
        let mut errors = Vec::new();
        for p in payloads {
            let res = schedule_task_notification_inner(p);
            if res.ok {
                scheduled += 1;
            } else if let Some(msg) = res.message {
                errors.push(msg);
            }
        }

        NativeResult {
            ok: errors.is_empty(),
            supported: true,
            message: Some(if errors.is_empty() {
                format!("Synced {} native Windows reminders.", scheduled)
            } else {
                format!("Synced {} reminders with errors: {}", scheduled, errors.join("; "))
            }),
        }
    }
}

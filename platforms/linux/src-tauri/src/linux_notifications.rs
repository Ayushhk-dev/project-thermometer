use serde::{Deserialize, Serialize};
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeResult {
    pub ok: bool,
    pub supported: bool,
    pub message: Option<String>,
}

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

/// Sends an immediate desktop notification via libnotify (`notify-send`).
/// Note: Linux desktop notification daemons do not provide a universal persistent
/// closed-app alarm scheduler like Windows WinRT ScheduledToastNotification.
/// Reminders fire reliably while Thermometer is running (including in system tray).
pub fn send_desktop_notification(title: &str, body: &str) -> NativeResult {
    let status = Command::new("notify-send")
        .args(["--app-name=Thermometer", "--icon=thermometer", title, body])
        .status();

    match status {
        Ok(s) if s.success() => NativeResult {
            ok: true,
            supported: true,
            message: None,
        },
        Ok(_) => NativeResult {
            ok: false,
            supported: true,
            message: Some("Notification daemon rejected the notification.".to_string()),
        },
        Err(_) => NativeResult {
            ok: false,
            supported: false,
            message: Some("Install libnotify-bin (notify-send) for native Linux desktop notifications.".to_string()),
        },
    }
}

pub fn schedule_task_notification_inner(payload: &TaskNotificationPayload) -> NativeResult {
    let _ = payload;
    NativeResult {
        ok: true,
        supported: true,
        message: Some(
            "Task reminders fire via libnotify while Thermometer is running (including in the system tray).".to_string(),
        ),
    }
}

pub fn cancel_task_notification_inner(task_id: &str) -> NativeResult {
    let _ = task_id;
    NativeResult {
        ok: true,
        supported: true,
        message: None,
    }
}

pub fn sync_task_notifications_inner(payloads: &[TaskNotificationPayload]) -> NativeResult {
    let _ = payloads;
    NativeResult {
        ok: true,
        supported: true,
        message: None,
    }
}

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod windows_notifications;

use std::sync::Mutex;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, WindowEvent};
use windows_notifications::{
    cancel_task_notification_inner, schedule_task_notification_inner,
    sync_task_notifications_inner, NativeResult, TaskNotificationPayload,
};

#[derive(Default)]
struct TrayPrefs {
    minimize_to_tray_on_focus: bool,
    focus_active: bool,
    allow_exit: bool,
}

#[tauri::command]
fn schedule_task_notification(payload: TaskNotificationPayload) -> NativeResult {
    schedule_task_notification_inner(&payload)
}

#[tauri::command]
fn cancel_task_notification(task_id: String) -> NativeResult {
    cancel_task_notification_inner(&task_id)
}

#[tauri::command]
fn sync_task_notifications(payloads: Vec<TaskNotificationPayload>) -> NativeResult {
    sync_task_notifications_inner(&payloads)
}

#[tauri::command]
fn set_tray_preferences(
    prefs: tauri::State<'_, Mutex<TrayPrefs>>,
    minimize_to_tray_on_focus: bool,
    focus_active: bool,
) {
    if let Ok(mut guard) = prefs.lock() {
        guard.minimize_to_tray_on_focus = minimize_to_tray_on_focus;
        guard.focus_active = focus_active;
    }
}

#[tauri::command]
fn hide_to_tray(app: AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
}

#[tauri::command]
fn quit_app(app: AppHandle, prefs: tauri::State<'_, Mutex<TrayPrefs>>) {
    if let Ok(mut guard) = prefs.lock() {
        guard.allow_exit = true;
    }
    app.exit(0);
}

fn focus_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn parse_deep_link_task_id(args: &[String]) -> Option<String> {
    for arg in args {
        if let Some(rest) = arg.strip_prefix("thermometer://schedule") {
            if let Some(q) = rest.split("task=").nth(1) {
                let id = q.split('&').next().unwrap_or("").trim();
                if !id.is_empty() {
                    return Some(id.to_string());
                }
            }
        }
    }
    None
}

fn main() {
    let tray_prefs = Mutex::new(TrayPrefs::default());

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
            focus_main_window(app);
            if let Some(task_id) = parse_deep_link_task_id(&args) {
                let _ = app.emit("thermometer://open-task", task_id);
            }
        }))
        .manage(tray_prefs)
        .setup(move |app| {
            // Silently ensure Windows recognizes Thermometer's AppUserModelID for toast notifications.
            windows_notifications::ensure_app_identity();

            // System tray icon & actions
            let reopen_item =
                MenuItem::with_id(app, "reopen", "Reopen Thermometer", true, None::<&str>)?;
            let stop_focus_item =
                MenuItem::with_id(app, "stop_focus", "Stop Focus Session", true, None::<&str>)?;
            let quit_item =
                MenuItem::with_id(app, "quit", "Exit Thermometer", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&reopen_item, &stop_focus_item, &quit_item])?;

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("Thermometer")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "reopen" => focus_main_window(app),
                    "stop_focus" => {
                        focus_main_window(app);
                        let _ = app.emit("thermometer://tray-stop-focus", ());
                    }
                    "quit" => {
                        let prefs = app.state::<Mutex<TrayPrefs>>();
                        if let Ok(mut guard) = prefs.lock() {
                            guard.allow_exit = true;
                        }
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        focus_main_window(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _tray = tray_builder.build(app)?;

            // Forward cold-start deep link (notification click when app was closed)
            let startup_args: Vec<String> = std::env::args().collect();
            if let Some(task_id) = parse_deep_link_task_id(&startup_args) {
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(900));
                    let _ = handle.emit("thermometer://open-task", task_id);
                });
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                let should_hide = app
                    .state::<Mutex<TrayPrefs>>()
                    .lock()
                    .map(|p| !p.allow_exit && p.minimize_to_tray_on_focus && p.focus_active)
                    .unwrap_or(false);
                if should_hide {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            schedule_task_notification,
            cancel_task_notification,
            sync_task_notifications,
            set_tray_preferences,
            hide_to_tray,
            quit_app,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Thermometer desktop application");
}

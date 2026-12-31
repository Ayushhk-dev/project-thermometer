mod linux_autostart;
mod linux_blocker;
mod linux_env;
mod linux_notifications;
mod linux_portal;

use linux_autostart::set_autostart_enabled;
use linux_blocker::{
    discover_linux_apps_inner, get_foreground_app_inner, get_permissions_inner,
    launch_linux_app_inner, spawn_foreground_monitor, BlockerMonitorConfig, BlockerRuntimeState,
    DiscoveredLinuxApp, ForegroundLinuxAppInfo, LinuxBlockerPermissions,
};
use linux_env::{detect_linux_environment, LinuxEnvironmentInfo};
use linux_notifications::{
    cancel_task_notification_inner, schedule_task_notification_inner, send_desktop_notification,
    sync_task_notifications_inner, NativeResult, TaskNotificationPayload,
};
use linux_portal::{probe_linux_portals, LinuxPortalStatus};
use std::sync::{Arc, Mutex};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, WindowEvent};

#[derive(Default)]
struct TrayPrefs {
    minimize_to_tray_on_focus: bool,
    focus_active: bool,
    allow_exit: bool,
}

#[tauri::command]
fn get_linux_environment() -> LinuxEnvironmentInfo {
    detect_linux_environment()
}

#[tauri::command]
fn get_linux_portals() -> LinuxPortalStatus {
    probe_linux_portals()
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
fn notify_now(title: String, body: String) -> NativeResult {
    send_desktop_notification(&title, &body)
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

#[tauri::command]
fn discover_linux_apps() -> Vec<DiscoveredLinuxApp> {
    discover_linux_apps_inner()
}

#[tauri::command]
fn get_foreground_window_app() -> Option<ForegroundLinuxAppInfo> {
    get_foreground_app_inner()
}

#[tauri::command]
fn get_blocker_permissions_linux() -> LinuxBlockerPermissions {
    get_permissions_inner()
}

#[tauri::command]
fn set_blocker_startup_enabled(enabled: bool) -> bool {
    set_autostart_enabled(enabled)
}

#[tauri::command]
fn update_blocker_monitor(
    blocker_state: tauri::State<'_, Arc<Mutex<BlockerRuntimeState>>>,
    config: BlockerMonitorConfig,
) {
    if let Ok(mut guard) = blocker_state.lock() {
        guard.active = config.active;
        guard.blocked_processes = config
            .blocked_processes
            .into_iter()
            .map(|p| p.trim().to_lowercase())
            .filter(|p| !p.is_empty())
            .collect();
    }
}

#[tauri::command]
fn launch_linux_app(exe_path: String) -> Result<(), String> {
    launch_linux_app_inner(&exe_path)
}

fn focus_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn main() {
    let blocker_state = Arc::new(Mutex::new(BlockerRuntimeState::default()));
    let blocker_for_setup = blocker_state.clone();

    tauri::Builder::default()
        .manage(Mutex::new(TrayPrefs::default()))
        .manage(blocker_state)
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            focus_main_window(app);
        }))
        .setup(move |app| {
            let show_item = MenuItem::with_id(app, "show", "Open Thermometer", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit Thermometer", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &quit_item])?;

            if let Some(icon) = app.default_window_icon().cloned() {
                let _ = TrayIconBuilder::with_id("main-tray")
                    .icon(icon)
                    .tooltip("Thermometer")
                    .menu(&menu)
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "show" => focus_main_window(app),
                        "quit" => {
                            if let Ok(mut guard) = app.state::<Mutex<TrayPrefs>>().lock() {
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
                    })
                    .build(app);
            }

            spawn_foreground_monitor(app.handle().clone(), blocker_for_setup);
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
            get_linux_environment,
            get_linux_portals,
            schedule_task_notification,
            cancel_task_notification,
            sync_task_notifications,
            notify_now,
            set_tray_preferences,
            hide_to_tray,
            quit_app,
            discover_linux_apps,
            get_foreground_window_app,
            get_blocker_permissions_linux,
            set_blocker_startup_enabled,
            update_blocker_monitor,
            launch_linux_app,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Thermometer Linux desktop application");
}

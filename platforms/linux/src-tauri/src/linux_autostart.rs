use crate::linux_env::xdg_dir;
use std::env;
use std::fs;
use std::path::PathBuf;

const AUTOSTART_FILE: &str = "app.thermometer.desktop.desktop";

fn autostart_path() -> PathBuf {
    xdg_dir("XDG_CONFIG_HOME", ".config")
        .join("autostart")
        .join(AUTOSTART_FILE)
}

pub fn is_autostart_enabled() -> bool {
    autostart_path().is_file()
}

/// Manages explicit user-level XDG Autostart entry (~/.config/autostart/).
/// Never installs a systemd service or modifies system-wide directories.
pub fn set_autostart_enabled(enabled: bool) -> bool {
    let path = autostart_path();
    if !enabled {
        if path.exists() {
            return fs::remove_file(&path).is_ok();
        }
        return true;
    }

    let Ok(exe) = env::current_exe() else {
        return false;
    };
    let Some(parent) = path.parent() else {
        return false;
    };
    if fs::create_dir_all(parent).is_err() {
        return false;
    }

    let entry = format!(
        "[Desktop Entry]\n\
         Type=Application\n\
         Name=Thermometer\n\
         Comment=Calm local-first study timer, schedule, and focus workspace\n\
         Exec=\"{}\"\n\
         Icon=thermometer\n\
         Terminal=false\n\
         Categories=Utility;Education;Productivity;\n\
         X-GNOME-Autostart-enabled=true\n",
        exe.to_string_lossy()
    );
    fs::write(&path, entry).is_ok()
}

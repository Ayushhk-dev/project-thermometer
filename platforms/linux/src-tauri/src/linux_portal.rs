use crate::linux_env::check_portal_interface;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinuxPortalStatus {
    pub file_chooser: bool,
    pub background: bool,
    pub global_shortcuts: bool,
    pub screen_cast: bool,
}

/// Truthfully inspects session DBus for XDG Desktop Portal interfaces.
/// Never reports a capability as available unless DBus confirms it exists.
pub fn probe_linux_portals() -> LinuxPortalStatus {
    LinuxPortalStatus {
        file_chooser: check_portal_interface("org.freedesktop.portal.FileChooser"),
        background: check_portal_interface("org.freedesktop.portal.Background"),
        global_shortcuts: check_portal_interface("org.freedesktop.portal.GlobalShortcuts"),
        screen_cast: check_portal_interface("org.freedesktop.portal.ScreenCast"),
    }
}

; Thermometer NSIS Installer & Uninstaller Hooks
; 1. Registers custom protocol handler for clickable notification deep links (thermometer://)
; 2. On uninstall ONLY (never on upgrade), clears scheduled toast notifications belonging
;    to app.thermometer.desktop without touching unrelated user configuration.

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr HKCU "Software\Classes\thermometer" "" "URL:Thermometer Protocol"
  WriteRegStr HKCU "Software\Classes\thermometer" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\thermometer\DefaultIcon" "" "$INSTDIR\${MAINBINARYNAME}.exe,0"
  WriteRegStr HKCU "Software\Classes\thermometer\shell\open\command" "" '"$INSTDIR\${MAINBINARYNAME}.exe" "%1"'
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::ExecToLog 'powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -Command "try { [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null; $n = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier(\"app.thermometer.desktop\"); foreach ($t in $n.GetScheduledToastNotifications()) { $n.RemoveFromSchedule($t) } } catch {}"'
  DeleteRegKey HKCU "Software\Classes\thermometer"
!macroend

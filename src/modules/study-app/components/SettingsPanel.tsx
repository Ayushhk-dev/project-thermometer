import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Coffee,
  DatabaseBackup,
  Download,
  HardDrive,
  Maximize2,
  Palette,
  Pause,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Switch } from '@astryxdesign/core/Switch';
import { Slider } from '@astryxdesign/core/Slider';
import { useStudyStore } from '../hooks/useStudyStore';
import { requestBrowserNotificationPermission } from '../hooks/useReminders';
import {
  createBackupPayload,
  parseAndValidateBackup,
  planBackupImport,
  serializeBackup,
} from '../storage/backup';
import { checkPersistentStorage, requestPersistentStorage } from '../storage/db';
import { toLocalDateKey } from '../engine/streaks';
import { THEMES, getThemeDefinition } from '../themes/themes';
import { AMBIENT_CHANNELS } from '../audio/noiseEngine';
import { SyncDevicesSection } from './SyncDevicesSection';
import { SmartBreakSettingsSection } from './SmartBreakSettingsSection';
import {
  BACKUP_SCHEMA_VERSION,
  type DensityId,
  type FontStyleId,
  type IBackupPayload,
  type ImportMode,
  type SettingsTabId,
  type ThemeBackgroundMode,
  type ThemeId,
} from '../types/domain';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

const TABS: readonly { id: SettingsTabId; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'pomodoro', label: 'Pomodoro', icon: Clock },
  { id: 'appearance', label: 'Appearance & Themes', icon: Palette },
  { id: 'data', label: 'Data & Privacy', icon: DatabaseBackup },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'sound', label: 'Sound & Audio', icon: Volume2 },
  { id: 'focus', label: 'Focus Behaviour', icon: Maximize2 },
  { id: 'smart-break', label: 'Smart Break', icon: Coffee },
  { id: 'sync', label: 'Sync Devices', icon: RefreshCw },
];

function NumberField({
  id,
  label,
  value,
  min,
  max,
  onCommit,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState<string | null>(null);
  const errorId = `${id}-error`;

  useEffect(() => {
    setDraft(String(value));
    setError(null);
  }, [value]);

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-[var(--ink-secondary)]">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          if (!raw.trim()) {
            setError(`Enter ${min}–${max}.`);
            return;
          }
          const num = Number(raw);
          if (!Number.isFinite(num) || num < min || num > max) {
            setError(`Must be between ${min} and ${max}.`);
            return;
          }
          setError(null);
          onCommit(Math.round(num));
        }}
        onBlur={() => {
          const num = Number(draft);
          if (!draft.trim() || !Number.isFinite(num)) {
            setDraft(String(value));
            setError(null);
            return;
          }
          const clamped = Math.min(max, Math.max(min, Math.round(num)));
          setDraft(String(clamped));
          setError(null);
          onCommit(clamped);
        }}
        className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/90 px-3 font-mono text-sm text-[var(--ink-primary)]"
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-[11px] text-[var(--status-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="py-2.5">
      <Switch
        label={label}
        description={description}
        value={checked}
        onChange={onChange}
        labelPosition="start"
        labelSpacing="spread"
        size="sm"
        width="100%"
      />
    </div>
  );
}

export function SettingsPanel() {
  const {
    activeOverlay,
    settingsTab,
    setSettingsTab,
    closeOverlays,
    settings,
    updateSettings,
    sessions,
    tasks,
    backend,
    audio,
    audioSupported,
    selectNoiseChannel,
    setAudioVolume,
    toggleAudioMute,
    playChimePreview,
    notificationPermission,
    refreshNotificationPermission,
    importBackup,
    clearEverything,
    showToast,
    fullscreenSupported,
  } = useStudyStore();

  const panelRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewThemeId, setPreviewThemeId] = useState<ThemeId>(settings.themeId);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<IBackupPayload | null>(null);
  const [pendingHasSettings, setPendingHasSettings] = useState(true);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [overwriteSettingsInMerge, setOverwriteSettingsInMerge] = useState(false);
  const [clearStep, setClearStep] = useState<'idle' | 'confirm'>('idle');
  const [busy, setBusy] = useState(false);
  const [persistState, setPersistState] = useState<{ supported: boolean; persisted: boolean }>({
    supported: false,
    persisted: false,
  });

  const open = activeOverlay === 'settings';

  useEffect(() => {
    if (open) {
      setPreviewThemeId(settings.themeId);
      refreshNotificationPermission();
      void checkPersistentStorage().then(setPersistState);
    }
  }, [open, refreshNotificationPermission, settings.themeId]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeOverlays();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest('[data-overlay-trigger="settings"]')) return;
      closeOverlays();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [closeOverlays, open]);

  const previewSummary = useMemo(() => {
    if (!pendingBackup) return null;
    return planBackupImport({
      existingSessions: sessions,
      existingTasks: tasks,
      existingSettings: settings,
      incoming: pendingBackup,
      mode: importMode,
      overwriteSettings: overwriteSettingsInMerge,
    }).summary;
  }, [importMode, overwriteSettingsInMerge, pendingBackup, sessions, settings, tasks]);

  if (!open) return null;

  const previewTheme = getThemeDefinition(previewThemeId);
  const notificationsMismatch =
    settings.notificationsEnabled && notificationPermission !== 'granted';

  const handleEnableNotifications = async () => {
    const result = await requestBrowserNotificationPermission();
    refreshNotificationPermission();
    if (result === 'granted') {
      updateSettings({ notificationsEnabled: true });
      showToast('Browser notifications enabled while the app is open.', 'success');
    } else if (result === 'denied') {
      updateSettings({ notificationsEnabled: false });
      showToast('Browser notification permission is blocked in site settings.', 'warning');
    } else {
      updateSettings({ notificationsEnabled: false });
      showToast('Browser notifications are unavailable; in-app reminders stay active.', 'neutral');
    }
  };

  const handleExport = () => {
    const payload = createBackupPayload({ sessions, tasks, settings });
    const blob = new Blob([serializeBackup(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const stamp = toLocalDateKey(Date.now());
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `thermometer-backup-${stamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup exported as JSON.', 'success');
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImportError(null);
    setPendingBackup(null);
    setOverwriteSettingsInMerge(false);

    if (file.size > MAX_BACKUP_BYTES) {
      setImportError('Backup file is larger than 10 MB.');
      return;
    }

    try {
      const result = parseAndValidateBackup(await file.text());
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      setPendingBackup(result.payload);
      setPendingHasSettings(result.hasSettings);
    } catch {
      setImportError('Could not read the selected file.');
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingBackup || busy) return;
    setBusy(true);
    setImportError(null);
    try {
      await importBackup(pendingBackup, importMode, overwriteSettingsInMerge);
      setPendingBackup(null);
      setOverwriteSettingsInMerge(false);
    } catch {
      setImportError('Could not write imported records to local storage. Existing data is unchanged.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmClear = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await clearEverything();
      setClearStep('idle');
    } catch {
      showToast('Could not clear all local storage records.', 'warning');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestPersist = async () => {
    const res = await requestPersistentStorage();
    setPersistState(res);
    showToast(
      res.persisted
        ? 'Browser granted persistent storage.'
        : 'Browser declined persistent storage; keep periodic backups.',
      res.persisted ? 'success' : 'neutral',
    );
  };

  return (
    <div
      ref={panelRef}
      id="settings-control-panel"
      role="dialog"
      aria-label="Settings"
      aria-modal="false"
      style={{
        borderRadius: 'var(--surface-radius)',
        backdropFilter: 'blur(var(--surface-blur))',
      }}
      className="dashboard-overlay-enter fixed inset-x-3 bottom-20 z-40 flex max-h-[min(600px,calc(100svh-104px))] flex-col overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-panel)] shadow-[var(--shadow-panel)] lg:inset-x-auto lg:bottom-[76px] lg:left-6 lg:h-[min(600px,calc(100svh-112px))] lg:w-[min(520px,calc(100vw-3rem))] lg:flex-row xl:left-8"
    >
      {/* Internal category navigation */}
      <aside className="flex shrink-0 flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-well)]/55 lg:w-[168px] lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2 lg:pb-3">
          <span className="text-sm font-medium text-[var(--ink-primary)]">Settings</span>
          <button
            type="button"
            onClick={closeOverlays}
            aria-label="Close settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav
          aria-label="Settings categories"
          className="flex gap-1 overflow-x-auto px-3 pb-2.5 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:px-2.5 lg:pb-4"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = settingsTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => setSettingsTab(tab.id)}
                className={cn(
                  'flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium whitespace-nowrap transition-colors lg:whitespace-normal lg:leading-tight',
                  active
                    ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]',
                )}
              >
                <Icon
                  className={cn(
                    'h-3.5 w-3.5 shrink-0',
                    active ? 'text-[var(--accent-teal)]' : 'text-[var(--ink-muted)]',
                  )}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Active category content */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="hidden items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 lg:flex">
          <h2 className="truncate text-sm font-medium text-[var(--ink-primary)]">
            {TABS.find((t) => t.id === settingsTab)?.label}
          </h2>
          <button
            type="button"
            onClick={closeOverlays}
            aria-label="Close settings"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-4">
          {/* GENERAL */}
          {settingsTab === 'general' ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="set-user-name" className="mb-1 block text-xs text-[var(--ink-secondary)]">
                  Display name for greeting (optional, stored locally)
                </label>
                <input
                  id="set-user-name"
                  type="text"
                  maxLength={32}
                  value={settings.userName}
                  onChange={(e) => updateSettings({ userName: e.target.value })}
                  placeholder="Leave blank for a quiet greeting"
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/90 px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                />
              </div>

              <div>
                <label htmlFor="set-start-dest" className="mb-1 block text-xs text-[var(--ink-secondary)]">
                  Default start screen
                </label>
                <select
                  id="set-start-dest"
                  value={settings.startDestination}
                  onChange={(e) =>
                    updateSettings({
                      startDestination: e.target.value as typeof settings.startDestination,
                    })
                  }
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/90 px-3 text-xs text-[var(--ink-primary)]"
                >
                  <option value="focus">Focus</option>
                  <option value="break">Break</option>
                  <option value="analytics">Analytics</option>
                  <option value="schedule">Schedule</option>
                </select>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-1">
                <ToggleRow
                  label="Show time-aware greeting"
                  description="Display a calm greeting above the focus timer."
                  checked={settings.greetingEnabled}
                  onChange={(greetingEnabled) => updateSettings({ greetingEnabled })}
                />
                <ToggleRow
                  label="Show current date and day"
                  description="Keep today’s calendar context softly visible on Focus."
                  checked={settings.showDateOnFocus}
                  onChange={(showDateOnFocus) => updateSettings({ showDateOnFocus })}
                />
                <ToggleRow
                  label="Show daily streak indicator on Focus"
                  description="Displays your days streak and daily goal progress bar (off by default)."
                  checked={settings.showStreakOnFocus}
                  onChange={(showStreakOnFocus) => updateSettings({ showStreakOnFocus })}
                />
                <ToggleRow
                  label="Show keyboard shortcut hints on Focus"
                  description="Subtle Space, F, M, and S key hints on desktop (off by default)."
                  checked={settings.showShortcutsOnFocus}
                  onChange={(showShortcutsOnFocus) => updateSettings({ showShortcutsOnFocus })}
                />
              </div>
            </div>
          ) : null}

          {/* POMODORO */}
          {settingsTab === 'pomodoro' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <NumberField
                  id="set-focus-mins"
                  label="Focus duration (min)"
                  value={settings.focusDurationMinutes}
                  min={1}
                  max={240}
                  onCommit={(focusDurationMinutes) => updateSettings({ focusDurationMinutes })}
                />
                <NumberField
                  id="set-short-break"
                  label="Short break (min)"
                  value={settings.shortBreakDurationMinutes}
                  min={1}
                  max={60}
                  onCommit={(shortBreakDurationMinutes) =>
                    updateSettings({ shortBreakDurationMinutes })
                  }
                />
                <NumberField
                  id="set-long-break"
                  label="Long break (min)"
                  value={settings.longBreakDurationMinutes}
                  min={1}
                  max={120}
                  onCommit={(longBreakDurationMinutes) =>
                    updateSettings({ longBreakDurationMinutes })
                  }
                />
                <NumberField
                  id="set-long-interval"
                  label="Sessions before long break"
                  value={settings.longBreakInterval}
                  min={1}
                  max={12}
                  onCommit={(longBreakInterval) => updateSettings({ longBreakInterval })}
                />
              </div>

              <div className="max-w-[200px]">
                <NumberField
                  id="set-daily-goal"
                  label="Daily focus goal (min)"
                  value={settings.dailyGoalMinutes}
                  min={5}
                  max={720}
                  onCommit={(dailyGoalMinutes) => updateSettings({ dailyGoalMinutes })}
                />
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-1">
                <ToggleRow
                  label="Auto-start break when focus finishes"
                  description="Starts a short break (or long break on your configured interval) automatically."
                  checked={settings.autoStartBreak}
                  onChange={(autoStartBreak) => updateSettings({ autoStartBreak })}
                />
                <ToggleRow
                  label="Auto-start focus when break finishes"
                  description="Resumes or starts the next focus session as soon as a break ends."
                  checked={settings.autoStartFocus}
                  onChange={(autoStartFocus) => updateSettings({ autoStartFocus })}
                />
                <ToggleRow
                  label="Show daily progress and streak on Focus"
                  checked={settings.showStreakOnFocus}
                  onChange={(showStreakOnFocus) => updateSettings({ showStreakOnFocus })}
                />
              </div>
            </div>
          ) : null}

          {/* APPEARANCE & THEMES */}
          {settingsTab === 'appearance' ? (
            <div className="space-y-5">
              {/* Live preview stage BEFORE applying */}
              <div className="overflow-hidden rounded-xl border border-[var(--border-strong)]">
                <div
                  style={{ backgroundColor: previewTheme.previewVoid }}
                  className="relative flex h-36 flex-col items-center justify-center overflow-hidden p-4 text-center"
                >
                  {previewTheme.previewImage && settings.themeBackgroundMode === 'artwork' ? (
                    <img
                      src={previewTheme.previewImage}
                      alt=""
                      className={cn(
                        'pointer-events-none absolute inset-0 h-full w-full object-cover',
                        previewTheme.id === 'ember' ? 'opacity-28' : 'opacity-48',
                      )}
                    />
                  ) : null}
                  {settings.themeBackgroundMode !== 'minimal' ? (
                    <div
                      aria-hidden="true"
                      style={{
                        background: `radial-gradient(ellipse 75% 65% at 50% 30%, ${previewTheme.previewSecondaryGlow}, transparent 72%)`,
                      }}
                      className="pointer-events-none absolute inset-0"
                    />
                  ) : null}
                  <div className="relative z-10 flex flex-col items-center">
                    <span
                      style={{ color: previewTheme.previewMuted }}
                      className="text-[10px] tracking-[0.06em] uppercase"
                    >
                      {previewTheme.atmosphere}
                    </span>
                    <div
                      style={{
                        borderColor: previewTheme.previewAccent,
                        backgroundColor: previewTheme.previewSurface,
                        color: previewTheme.previewInk,
                      }}
                      className="mt-2 flex items-center gap-3 rounded-full border px-4 py-1.5 backdrop-blur-sm"
                    >
                      <span
                        style={{ fontFamily: 'var(--font-timer)' }}
                        className="text-lg font-medium tabular-nums"
                      >
                        50:00
                      </span>
                      <span
                        style={{ backgroundColor: previewTheme.previewAccentSoft, color: previewTheme.previewAccent }}
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                      >
                        {previewTheme.dialVariant}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-well)]/80 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                      Preview: {previewTheme.name}
                    </p>
                    <p className="line-clamp-2 text-[11px] leading-4 text-[var(--ink-muted)]">
                      {previewTheme.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={previewTheme.id === settings.themeId}
                    onClick={() => {
                      updateSettings({
                        themeId: previewTheme.id,
                        fontStyle: previewTheme.defaultFontStyle,
                      });
                      showToast(`Applied ${previewTheme.name} theme.`, 'success');
                    }}
                    className={buttonClasses({ variant: 'primary', size: 'sm', className: 'shrink-0' })}
                  >
                    {previewTheme.id === settings.themeId ? 'Active theme' : `Apply ${previewTheme.name}`}
                  </button>
                </div>
              </div>

              {/* Theme cards */}
              <div role="group" aria-label="Theme presets" className="grid grid-cols-2 gap-2.5">
                {THEMES.map((theme) => {
                  const isPreviewed = previewThemeId === theme.id;
                  const isActive = settings.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={isPreviewed}
                      onClick={() => {
                        setPreviewThemeId(theme.id);
                        updateSettings({
                          themeId: theme.id,
                          fontStyle: theme.defaultFontStyle,
                        });
                      }}
                      className={cn(
                        'flex min-w-0 flex-col overflow-hidden rounded-xl border text-left transition-colors',
                        isPreviewed
                          ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-well)]/65 hover:border-[var(--border-strong)]',
                      )}
                    >
                      <div
                        style={{ backgroundColor: theme.previewVoid }}
                        className="relative flex h-14 w-full items-end justify-between p-2.5"
                        aria-hidden="true"
                      >
                        <div
                          style={{
                            background: `radial-gradient(ellipse at 25% 20%, ${theme.previewSecondaryGlow}, transparent 75%)`,
                          }}
                          className="absolute inset-0"
                        />
                        <span
                          style={{ backgroundColor: theme.previewAccent }}
                          className="relative h-2 w-8 rounded-full"
                        />
                        <span
                          style={{
                            backgroundColor: theme.previewSurface,
                            borderColor: 'var(--border-swatch)',
                          }}
                          className="relative h-4 w-4 rounded-full border"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                            {theme.name}
                          </p>
                          <p className="truncate text-[10px] text-[var(--ink-muted)]">
                            {theme.atmosphere}
                          </p>
                        </div>
                        {isActive ? (
                          <span
                            aria-label="Active theme"
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-teal)] text-[var(--ink-control-dark)]"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Background / Font / Density / Motion */}
              <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="set-bg-mode" className="mb-1 block text-xs text-[var(--ink-secondary)]">
                    Background
                  </label>
                  <select
                    id="set-bg-mode"
                    value={settings.themeBackgroundMode}
                    onChange={(e) =>
                      updateSettings({ themeBackgroundMode: e.target.value as ThemeBackgroundMode })
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/90 px-2.5 text-xs text-[var(--ink-primary)]"
                  >
                    <option value="artwork">Full artwork</option>
                    <option value="atmospheric">Soft glow only</option>
                    <option value="minimal">Minimal dark</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="set-font-style" className="mb-1 block text-xs text-[var(--ink-secondary)]">
                    Typography
                  </label>
                  <select
                    id="set-font-style"
                    value={settings.fontStyle}
                    onChange={(e) => updateSettings({ fontStyle: e.target.value as FontStyleId })}
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/90 px-2.5 text-xs text-[var(--ink-primary)]"
                  >
                    <option value="sans">Clean sans</option>
                    <option value="serif">Editorial serif</option>
                    <option value="mono">Technical mono</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="set-density" className="mb-1 block text-xs text-[var(--ink-secondary)]">
                    Visual density
                  </label>
                  <select
                    id="set-density"
                    value={settings.density}
                    onChange={(e) => updateSettings({ density: e.target.value as DensityId })}
                    className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/90 px-2.5 text-xs text-[var(--ink-primary)]"
                  >
                    <option value="airy">Airy</option>
                    <option value="balanced">Balanced</option>
                    <option value="compact">Compact</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-1">
                <ToggleRow
                  label="Ambient motion & transitions"
                  description="System reduced-motion preferences are always respected automatically."
                  checked={settings.animationsEnabled}
                  onChange={(animationsEnabled) => updateSettings({ animationsEnabled })}
                />
              </div>
            </div>
          ) : null}

          {/* DATA & PRIVACY */}
          {settingsTab === 'data' ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                    <HardDrive className="h-3.5 w-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
                    Local-first storage
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {backend === 'indexeddb' ? 'IndexedDB active' : 'In-memory fallback'} · Schema v
                    {BACKUP_SCHEMA_VERSION}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-[var(--ink-secondary)]">
                  Thermometer has no accounts, cloud database, ads, or tracking. All records stay in
                  this browser and do not automatically sync across devices.
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <div>
                    <p className="font-mono text-base font-medium text-[var(--ink-primary)] tabular-nums">
                      {sessions.length}
                    </p>
                    <p className="text-[10px] text-[var(--ink-muted)]">Sessions</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-medium text-[var(--ink-primary)] tabular-nums">
                      {tasks.length}
                    </p>
                    <p className="text-[10px] text-[var(--ink-muted)]">Tasks</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[var(--ink-primary)]">
                      {persistState.persisted ? 'Persistent' : 'Standard'}
                    </p>
                    <p className="text-[10px] text-[var(--ink-muted)]">Eviction protection</p>
                  </div>
                </div>
                {persistState.supported && !persistState.persisted ? (
                  <button
                    type="button"
                    onClick={() => void handleRequestPersist()}
                    className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'mt-3' })}
                  >
                    Request persistent storage
                  </button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className={buttonClasses({ variant: 'primary', size: 'sm' })}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export JSON
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                  aria-label="Choose backup JSON file"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Import JSON
                </button>
              </div>

              {importError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] px-3 py-2 text-xs text-[var(--ink-primary)]"
                >
                  {importError}
                </p>
              ) : null}

              {pendingBackup && previewSummary ? (
                <div className="space-y-3 rounded-xl border border-[var(--border-teal)] bg-[var(--bg-well)]/85 p-3.5">
                  <p className="text-xs text-[var(--ink-secondary)]">
                    <strong className="font-medium text-[var(--ink-primary)]">Ready:</strong> +
                    {previewSummary.sessionsAdded} new, {previewSummary.sessionsUpdated} updated
                    sessions · +{previewSummary.tasksAdded} new, {previewSummary.tasksUpdated}{' '}
                    updated tasks
                  </p>
                  {!pendingHasSettings ? (
                    <p className="text-[11px] text-[var(--accent-brass)]">
                      No settings found in backup. Merge keeps current settings; Replace resets defaults.
                    </p>
                  ) : null}
                  <div className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="panel-import-mode"
                        checked={importMode === 'merge'}
                        onChange={() => setImportMode('merge')}
                        className="accent-[var(--accent-teal)]"
                      />
                      Merge with existing data
                    </label>
                    {importMode === 'merge' && pendingHasSettings ? (
                      <label className="ml-5 flex cursor-pointer items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                        <input
                          type="checkbox"
                          checked={overwriteSettingsInMerge}
                          onChange={(e) => setOverwriteSettingsInMerge(e.target.checked)}
                          className="accent-[var(--accent-teal)]"
                        />
                        Also overwrite settings from backup
                      </label>
                    ) : null}
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="radio"
                        name="panel-import-mode"
                        checked={importMode === 'replace'}
                        onChange={() => setImportMode('replace')}
                        className="accent-[var(--accent-teal)]"
                      />
                      Replace all local data
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleConfirmImport()}
                      className={buttonClasses({ variant: 'primary', size: 'sm' })}
                    >
                      {busy ? 'Importing…' : `Confirm ${importMode}`}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPendingBackup(null)}
                      className={buttonClasses({ variant: 'ghost', size: 'sm' })}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="border-t border-[var(--border-subtle)] pt-4">
                {clearStep === 'idle' ? (
                  <button
                    type="button"
                    onClick={() => setClearStep('confirm')}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] px-3.5 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear all local data
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3">
                    <p className="w-full text-xs text-[var(--ink-primary)]">
                      Permanently deletes all local sessions, tasks, timers, and settings.
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleConfirmClear()}
                      className="inline-flex h-9 items-center rounded-lg bg-[var(--status-danger)] px-3.5 text-xs font-semibold text-[var(--ink-control-dark)]"
                    >
                      {busy ? 'Clearing…' : 'Yes, delete everything'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setClearStep('idle')}
                      className={buttonClasses({ variant: 'ghost', size: 'sm' })}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* NOTIFICATIONS & REMINDERS */}
          {settingsTab === 'notifications' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 px-3.5 py-2.5 text-xs">
                <span className="text-[var(--ink-secondary)]">Browser notification permission</span>
                <span className="font-medium text-[var(--ink-primary)] capitalize">
                  {notificationPermission}
                </span>
              </div>

              {notificationsMismatch ? (
                <p
                  role="alert"
                  className="rounded-lg border border-[var(--accent-brass)] bg-[var(--status-warning-soft)] px-3 py-2 text-xs leading-5 text-[var(--ink-primary)]"
                >
                  Preferences say enabled, but permission is currently{' '}
                  <strong>{notificationPermission}</strong> in this browser.
                </p>
              ) : null}

              <p className="text-xs leading-5 text-[var(--ink-secondary)]">
                In-app reminders always work while Thermometer is open. Without a backend or push
                service, browser notifications cannot be guaranteed when the tab or browser is
                completely closed.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {notificationsMismatch ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleEnableNotifications()}
                      className={buttonClasses({ variant: 'primary', size: 'sm' })}
                    >
                      Re-enable
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSettings({ notificationsEnabled: false })}
                      className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                    >
                      Turn off
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (settings.notificationsEnabled) {
                        updateSettings({ notificationsEnabled: false });
                      } else {
                        void handleEnableNotifications();
                      }
                    }}
                    className={buttonClasses({
                      variant: settings.notificationsEnabled ? 'secondary' : 'primary',
                      size: 'sm',
                    })}
                  >
                    {settings.notificationsEnabled ? 'Disable notifications' : 'Enable notifications'}
                  </button>
                )}
              </div>
            </div>
          ) : null}

          {/* SOUND & AUDIO */}
          {settingsTab === 'sound' ? (
            <div className="space-y-4">
              <div className="divide-y divide-[var(--border-subtle)]">
                <ToggleRow
                  label="Completion chime"
                  description="Play a gentle tone when a focus or break session finishes."
                  checked={settings.soundEnabled}
                  onChange={(soundEnabled) => updateSettings({ soundEnabled })}
                />
                <ToggleRow
                  label="Start & stop clock sound"
                  description="Crisp mechanical click when starting, pausing, or stopping (no every-second ticking)."
                  checked={settings.clockSoundsEnabled}
                  onChange={(clockSoundsEnabled) => updateSettings({ clockSoundsEnabled })}
                />
              </div>

              <div className="flex items-end gap-3">
                <div className="min-w-0 flex-1">
                  <Slider
                    label="Chime volume"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(settings.chimeVolume * 100)}
                    isDisabled={!settings.soundEnabled}
                    valueDisplay="text"
                    formatValue={(v: number) => `${v}%`}
                    width="100%"
                    onChange={(v: number) => updateSettings({ chimeVolume: v / 100 })}
                  />
                </div>
                <button
                  type="button"
                  disabled={!settings.soundEnabled || !audioSupported}
                  onClick={playChimePreview}
                  className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'shrink-0' })}
                >
                  Test chime
                </button>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                <p className="mb-2 text-xs font-medium text-[var(--ink-primary)]">
                  Ambient sound (13 local Web Audio channels)
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {AMBIENT_CHANNELS.slice(0, 6).map((ch) => {
                    const active = audio.channel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectNoiseChannel(ch.id)}
                        className={cn(
                          'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors',
                          active
                            ? 'border-[var(--border-teal)] bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-well)]/70 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]',
                        )}
                      >
                        {active ? (
                          <Pause className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Play className="h-3 w-3" aria-hidden="true" />
                        )}
                        {ch.title}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={toggleAudioMute}
                    aria-label={audio.muted ? 'Unmute ambient audio' : 'Mute ambient audio'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    {audio.muted ? (
                      <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                  Open the Music icon in the bottom-left bar for all 13 sounds and category filters.
                </p>
                <div className="mt-3">
                  <Slider
                    label="Ambient volume"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(audio.volume * 100)}
                    valueDisplay="text"
                    formatValue={(v: number) => (audio.muted ? 'Muted' : `${v}%`)}
                    width="100%"
                    onChange={(v: number) => setAudioVolume(v / 100)}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* FOCUS BEHAVIOUR */}
          {settingsTab === 'focus' ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              <ToggleRow
                label="Request browser fullscreen in Focus Mode"
                description={
                  fullscreenSupported
                    ? 'Fullscreen exits cleanly with Escape alongside Focus Mode.'
                    : 'Fullscreen API is not available in this browser; distraction-reduced view remains active.'
                }
                checked={settings.focusModeFullscreen}
                onChange={(focusModeFullscreen) => updateSettings({ focusModeFullscreen })}
              />
              <ToggleRow
                label="Hide greeting, date, and streak in Focus Mode"
                description="Keep only the central timer, session label, and essential controls visible."
                checked={settings.focusModeHideDecor}
                onChange={(focusModeHideDecor) => updateSettings({ focusModeHideDecor })}
              />
              <ToggleRow
                label="Pause running focus timer when opening Break"
                description="Prevents Focus and Break timers from running simultaneously."
                checked={settings.pauseFocusOnBreak}
                onChange={(pauseFocusOnBreak) => updateSettings({ pauseFocusOnBreak })}
              />
            </div>
          ) : null}

          {/* SMART BREAK */}
          {settingsTab === 'smart-break' ? <SmartBreakSettingsSection /> : null}

          {/* SYNC DEVICES */}
          {settingsTab === 'sync' ? <SyncDevicesSection showToast={showToast} /> : null}
        </div>
      </div>
    </div>
  );
}

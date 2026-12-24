import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, DatabaseBackup, Palette } from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import { requestBrowserNotificationPermission } from '../hooks/useReminders';
import { getThemeDefinition } from '../themes/themes';
import { buttonClasses } from '@/shared/ui';

function NumberSettingInput({
  id,
  label,
  value,
  min,
  max,
  className = 'h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-sm text-[var(--ink-primary)]',
  onCommit,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  className?: string;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState<string | null>(null);
  const errorId = `${id}-error`;

  useEffect(() => {
    setDraft(String(value));
    setError(null);
  }, [value]);

  const validateAndCommit = (raw: string) => {
    if (!raw.trim()) {
      setError(`Enter a value between ${min} and ${max}.`);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setError(`Enter a number between ${min} and ${max}.`);
      return;
    }
    if (parsed < min || parsed > max) {
      setError(`Must be between ${min} and ${max}.`);
      return;
    }
    setError(null);
    onCommit(Math.round(parsed));
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs text-[var(--ink-secondary)]">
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
          validateAndCommit(raw);
        }}
        onBlur={() => {
          const parsed = Number(draft);
          if (!draft.trim() || !Number.isFinite(parsed)) {
            setDraft(String(value));
            setError(null);
            return;
          }
          const clamped = Math.min(max, Math.max(min, Math.round(parsed)));
          setDraft(String(clamped));
          setError(null);
          onCommit(clamped);
        }}
        className={className}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-[11px] text-[var(--status-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SettingsView() {
  const {
    backend,
    settings,
    notificationPermission,
    updateSettings,
    refreshNotificationPermission,
    showToast,
  } = useStudyStore();

  const currentTheme = getThemeDefinition(settings.themeId);
  const notificationsMismatch =
    settings.notificationsEnabled && notificationPermission !== 'granted';
  const focusRefreshDone = useRef(false);

  useEffect(() => {
    if (!focusRefreshDone.current) {
      focusRefreshDone.current = true;
      refreshNotificationPermission();
    }
  }, [refreshNotificationPermission]);

  const handleEnableNotifications = async () => {
    const result = await requestBrowserNotificationPermission();
    refreshNotificationPermission();
    if (result === 'granted') {
      updateSettings({ notificationsEnabled: true });
      showToast('Browser notifications enabled while the app is open.', 'success');
    } else if (result === 'denied') {
      updateSettings({ notificationsEnabled: false });
      showToast('Browser notification permission is blocked in site settings.', 'warning');
    } else if (result === 'unsupported') {
      updateSettings({ notificationsEnabled: false });
      showToast(
        'Browser notifications are not supported here; in-app reminders stay active.',
        'neutral',
      );
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-5 pt-8 pb-28 lg:pt-10 lg:pb-24">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          {backend === 'indexeddb'
            ? 'All preferences are saved locally in IndexedDB and never leave your device.'
            : 'Browser storage is unavailable; preferences are kept in memory for this session only.'}
        </p>
      </header>

      <div className="space-y-5">
        {/* Timer durations */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="mb-4 text-sm font-medium text-[var(--ink-primary)]">Timer durations</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <NumberSettingInput
              id="set-focus-mins"
              label="Focus (min)"
              value={settings.focusDurationMinutes}
              min={1}
              max={240}
              onCommit={(focusDurationMinutes) => updateSettings({ focusDurationMinutes })}
            />
            <NumberSettingInput
              id="set-short-break"
              label="Short break (min)"
              value={settings.shortBreakDurationMinutes}
              min={1}
              max={60}
              onCommit={(shortBreakDurationMinutes) =>
                updateSettings({ shortBreakDurationMinutes })
              }
            />
            <NumberSettingInput
              id="set-long-break"
              label="Long break (min)"
              value={settings.longBreakDurationMinutes}
              min={1}
              max={120}
              onCommit={(longBreakDurationMinutes) => updateSettings({ longBreakDurationMinutes })}
            />
          </div>

          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            <NumberSettingInput
              id="set-daily-goal"
              label="Daily focus goal for streak (minutes)"
              value={settings.dailyGoalMinutes}
              min={5}
              max={720}
              className="h-10 w-36 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-sm text-[var(--ink-primary)]"
              onCommit={(dailyGoalMinutes) => updateSettings({ dailyGoalMinutes })}
            />
          </div>

          <label className="mt-4 flex min-h-11 cursor-pointer items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--ink-secondary)] lg:min-h-0 lg:pt-4">
            <span>Show quiet streak indicator on Focus screen</span>
            <input
              type="checkbox"
              checked={settings.showStreakOnFocus}
              onChange={(e) => updateSettings({ showStreakOnFocus: e.target.checked })}
              className="h-4 w-4 accent-[var(--accent-teal)]"
            />
          </label>
        </section>

        {/* Sound preferences */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="mb-3 text-sm font-medium text-[var(--ink-primary)]">Sound</h2>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm text-[var(--ink-secondary)] lg:min-h-0">
            <span>Play subtle chime when a session finishes</span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
              className="h-4 w-4 accent-[var(--accent-teal)]"
            />
          </label>

          <div className="mt-3 flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="set-chime-volume"
                className={
                  settings.soundEnabled ? 'text-[var(--ink-secondary)]' : 'text-[var(--ink-muted)]'
                }
              >
                Chime volume
              </label>
              <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                {Math.round(settings.chimeVolume * 100)}%
              </span>
            </div>
            <div className="flex min-h-11 items-center lg:min-h-7">
              <input
                id="set-chime-volume"
                type="range"
                min={0}
                max={100}
                disabled={!settings.soundEnabled}
                value={Math.round(settings.chimeVolume * 100)}
                aria-valuetext={`${Math.round(settings.chimeVolume * 100)} percent`}
                onChange={(e) => updateSettings({ chimeVolume: Number(e.target.value) / 100 })}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--bg-well)] accent-[var(--accent-teal)] disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>
        </section>

        {/* Notifications & honest limitations */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              <h2 className="text-sm font-medium text-[var(--ink-primary)]">Notifications</h2>
            </div>
            <span className="text-xs text-[var(--ink-muted)] capitalize">
              Browser status: {notificationPermission}
            </span>
          </div>

          {notificationsMismatch ? (
            <p
              role="alert"
              className="mb-3 rounded-lg border border-[var(--accent-brass)] bg-[var(--status-warning-soft)] px-3 py-2 text-xs leading-5 text-[var(--ink-primary)]"
            >
              Browser notifications are enabled in preferences, but permission is currently{' '}
              <strong>{notificationPermission}</strong> in this browser. Re-enable permission or
              turn off this toggle.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-md text-xs leading-5 text-[var(--ink-secondary)]">
              In-app reminders always work while Thermometer is open. Browser notifications require
              your permission and are not guaranteed while the browser or app is completely closed
              without a push service.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {notificationsMismatch ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleEnableNotifications()}
                    className={buttonClasses({
                      variant: 'primary',
                      size: 'sm',
                      className: 'min-h-11 lg:min-h-9',
                    })}
                  >
                    Re-enable
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ notificationsEnabled: false })}
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'min-h-11 lg:min-h-9',
                    })}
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
                    className: 'min-h-11 lg:min-h-9',
                  })}
                >
                  {settings.notificationsEnabled ? 'Disable' : 'Enable notifications'}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Appearance & backup shortcuts */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            to="/app/themes"
            className="flex min-h-16 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex items-center gap-3">
              <Palette className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-[var(--ink-primary)]">Theme</p>
                <p className="text-xs text-[var(--ink-muted)]">{currentTheme.name}</p>
              </div>
            </div>
            <span className="text-xs text-[var(--ink-muted)]">Change</span>
          </Link>

          <Link
            to="/app/backup"
            className="flex min-h-16 items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex items-center gap-3">
              <DatabaseBackup className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-[var(--ink-primary)]">Data &amp; Backup</p>
                <p className="text-xs text-[var(--ink-muted)]">Export, import, or reset</p>
              </div>
            </div>
            <span className="text-xs text-[var(--ink-muted)]">Manage</span>
          </Link>
        </section>
      </div>
    </div>
  );
}

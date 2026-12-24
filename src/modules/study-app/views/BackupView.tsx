import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, HardDrive, Trash2, Upload } from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import {
  createBackupPayload,
  parseAndValidateBackup,
  planBackupImport,
  serializeBackup,
} from '../storage/backup';
import { checkPersistentStorage, requestPersistentStorage } from '../storage/db';
import { toLocalDateKey } from '../engine/streaks';
import { BACKUP_SCHEMA_VERSION, type IBackupPayload, type ImportMode } from '../types/domain';
import { buttonClasses } from '@/shared/ui';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

export function BackupView() {
  const { sessions, tasks, settings, backend, importBackup, clearEverything, showToast } =
    useStudyStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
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

  useEffect(() => {
    void checkPersistentStorage().then(setPersistState);
  }, []);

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

  const handleExport = () => {
    const payload = createBackupPayload({ sessions, tasks, settings });
    const json = serializeBackup(payload);
    const blob = new Blob([json], { type: 'application/json' });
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
      setImportError('Backup file is larger than 10 MB. Choose an unmodified Thermometer export.');
      return;
    }

    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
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
    <div className="mx-auto flex w-full max-w-2xl flex-col px-5 pt-8 pb-28 lg:pt-10 lg:pb-24">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
          Data &amp; Backup
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Thermometer has no accounts or cloud database. Everything lives locally on this device,
          and you own the backup file.
        </p>
      </header>

      <div className="space-y-5">
        {/* Local storage summary */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              <h2 className="text-sm font-medium text-[var(--ink-primary)]">Local storage</h2>
            </div>
            <span className="font-mono text-xs text-[var(--ink-muted)]">
              {backend === 'indexeddb' ? 'IndexedDB active' : 'In-memory fallback'} · Backup schema
              v{BACKUP_SCHEMA_VERSION}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
            <div>
              <p className="font-mono text-xl font-medium text-[var(--ink-primary)] tabular-nums">
                {sessions.length}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Recorded sessions</p>
            </div>
            <div>
              <p className="font-mono text-xl font-medium text-[var(--ink-primary)] tabular-nums">
                {tasks.length}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Scheduled tasks</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {persistState.persisted ? 'Persistent' : 'Standard'}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Browser eviction protection</p>
            </div>
          </div>

          {persistState.supported && !persistState.persisted ? (
            <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={() => void handleRequestPersist()}
                className={buttonClasses({
                  variant: 'secondary',
                  size: 'sm',
                  className: 'min-h-11 lg:min-h-9',
                })}
              >
                Request persistent storage
              </button>
              <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                Browsers may still decline or clear data under extreme disk pressure. Export backups
                regularly.
              </p>
            </div>
          ) : null}
        </section>

        {/* Export */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-medium text-[var(--ink-primary)]">Export backup</h2>
          <p className="mt-2 text-xs leading-5 text-[var(--ink-secondary)]">
            Downloads a versioned JSON file containing your focus sessions, scheduled tasks, timer
            settings, and selected theme.
          </p>
          <button
            type="button"
            onClick={handleExport}
            className={buttonClasses({
              variant: 'primary',
              size: 'sm',
              className: 'mt-4 min-h-11 lg:min-h-9',
            })}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON backup
          </button>
        </section>

        {/* Import */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-medium text-[var(--ink-primary)]">Import backup</h2>
          <p className="mt-2 text-xs leading-5 text-[var(--ink-secondary)]">
            Files are validated before any change is applied. You will choose whether to merge with
            or replace your existing records.
          </p>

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
            className={buttonClasses({
              variant: 'secondary',
              size: 'sm',
              className: 'mt-4 min-h-11 lg:min-h-9',
            })}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Select JSON file
          </button>

          {importError ? (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--ink-primary)]"
            >
              {importError}
            </p>
          ) : null}

          {pendingBackup && previewSummary ? (
            <div className="mt-4 space-y-4 rounded-xl border border-[var(--border-teal)] bg-[var(--bg-well)] p-4">
              <div className="text-xs text-[var(--ink-secondary)]">
                <p className="font-medium text-[var(--ink-primary)]">Ready to import</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Sessions: +{previewSummary.sessionsAdded} new, {previewSummary.sessionsUpdated}{' '}
                  updated · Tasks: +{previewSummary.tasksAdded} new, {previewSummary.tasksUpdated}{' '}
                  updated
                </p>
                {!pendingHasSettings ? (
                  <p className="mt-1 text-[11px] text-[var(--accent-brass)]">
                    This backup file has no settings object; Merge keeps your current settings, and
                    Replace restores defaults.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2.5 text-xs text-[var(--ink-secondary)]">
                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                    className="mt-0.5 accent-[var(--accent-teal)]"
                  />
                  <span>
                    <strong className="font-medium text-[var(--ink-primary)]">Merge:</strong> keeps
                    existing records and settings, adds new entries, and updates matching IDs.
                  </span>
                </label>

                {importMode === 'merge' && pendingHasSettings ? (
                  <label className="ml-6 flex cursor-pointer items-start gap-2 text-[11px] text-[var(--ink-muted)]">
                    <input
                      type="checkbox"
                      checked={overwriteSettingsInMerge}
                      onChange={(e) => setOverwriteSettingsInMerge(e.target.checked)}
                      className="mt-0.5 accent-[var(--accent-teal)]"
                    />
                    <span>Also overwrite local timer and theme settings from this backup</span>
                  </label>
                ) : null}

                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === 'replace'}
                    onChange={() => setImportMode('replace')}
                    className="mt-0.5 accent-[var(--accent-teal)]"
                  />
                  <span>
                    <strong className="font-medium text-[var(--ink-primary)]">Replace:</strong>{' '}
                    overwrites current sessions, tasks, timers, and settings with the backup.
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirmImport()}
                  className={buttonClasses({
                    variant: 'primary',
                    size: 'sm',
                    className: 'min-h-11 lg:min-h-9',
                  })}
                >
                  {busy ? 'Importing…' : `Confirm ${importMode}`}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPendingBackup(null);
                    setOverwriteSettingsInMerge(false);
                  }}
                  className={buttonClasses({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'min-h-11 lg:min-h-9',
                  })}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {/* Clear all data */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-medium text-[var(--ink-primary)]">Clear all data</h2>
          <p className="mt-2 text-xs leading-5 text-[var(--ink-secondary)]">
            Permanently deletes all local sessions, scheduled tasks, active timers, and settings
            from this browser.
          </p>

          {clearStep === 'idle' ? (
            <button
              type="button"
              onClick={() => setClearStep('confirm')}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--status-danger)] bg-[var(--status-danger-soft)] px-4 text-xs font-semibold whitespace-nowrap text-[var(--ink-primary)] transition-colors hover:opacity-90 lg:min-h-9"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all local data
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger-soft)] p-3.5">
              <p className="w-full text-xs text-[var(--ink-primary)]">
                This cannot be undone unless you have an exported JSON backup. Proceed?
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmClear()}
                className="inline-flex min-h-11 items-center rounded-lg bg-[var(--status-danger)] px-4 text-xs font-semibold whitespace-nowrap text-[var(--ink-control-dark)] disabled:opacity-60 lg:min-h-9"
              >
                {busy ? 'Clearing…' : 'Yes, delete everything'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setClearStep('idle')}
                className={buttonClasses({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'min-h-11 lg:min-h-9',
                })}
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

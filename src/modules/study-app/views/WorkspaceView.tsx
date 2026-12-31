import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import { THEMES } from '../themes/themes';
import { AMBIENT_CHANNELS } from '../audio/noiseEngine';
import {
  WORKSPACE_ICONS,
  loadWorkspaces,
  saveActiveWorkspaceId,
  saveWorkspaces,
  type IWorkspaceAppRef,
  type IWorkspaceDefinition,
  type IWorkspaceWebsiteRef,
  type WorkspaceBreakMode,
  type WorkspaceLaunchMode,
} from '../engine/workspace';
import type { NoiseChannelId, ThemeId } from '../types/domain';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function WorkspaceView() {
  const navigate = useNavigate();
  const { settings, selectNoiseChannel, showToast } = useStudyStore();

  const [workspaces, setWorkspaces] = useState<IWorkspaceDefinition[]>(() => loadWorkspaces());
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Clean 5-step wizard state (no redundant task step)
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(WORKSPACE_ICONS[0]);
  const [focusDurationMinutes, setFocusDurationMinutes] = useState(50);
  const [breakMode, setBreakMode] = useState<WorkspaceBreakMode>('manual');
  const [breakDurationMinutes, setBreakDurationMinutes] = useState(10);
  const [breakKind, setBreakKind] = useState<'short' | 'long'>('short');
  const [themeId, setThemeId] = useState<ThemeId>(settings.themeId);
  const [audioChannel, setAudioChannel] = useState<NoiseChannelId | ''>('');
  const [launchMode, setLaunchMode] = useState<WorkspaceLaunchMode>('ask');
  const [apps, setApps] = useState<IWorkspaceAppRef[]>([]);
  const [websites, setWebsites] = useState<IWorkspaceWebsiteRef[]>([]);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDays, setScheduleDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [scheduleTime, setScheduleTime] = useState('09:00');

  const persist = (next: IWorkspaceDefinition[]) => {
    setWorkspaces(next);
    saveWorkspaces(next);
  };

  const resetWizard = () => {
    setEditingId(null);
    setStep(1);
    setError(null);
    setName('');
    setIcon(WORKSPACE_ICONS[0]);
    setFocusDurationMinutes(settings.focusDurationMinutes);
    setBreakMode('manual');
    setBreakDurationMinutes(settings.shortBreakDurationMinutes);
    setBreakKind('short');
    setThemeId(settings.themeId);
    setAudioChannel('');
    setLaunchMode('ask');
    setApps([]);
    setWebsites([]);
    setScheduleEnabled(false);
    setScheduleDays([1, 2, 3, 4, 5]);
    setScheduleTime('09:00');
  };

  const openCreate = () => {
    resetWizard();
    setWizardOpen(true);
  };

  const openEdit = (ws: IWorkspaceDefinition) => {
    setEditingId(ws.id);
    setStep(1);
    setError(null);
    setName(ws.name);
    setIcon(ws.icon);
    setFocusDurationMinutes(ws.focusDurationMinutes);
    setBreakMode(ws.breakMode);
    setBreakDurationMinutes(ws.breakDurationMinutes);
    setBreakKind(ws.breakKind);
    setThemeId(ws.themeId);
    setAudioChannel(ws.audioChannel ?? '');
    setLaunchMode(ws.launchMode);
    setApps(ws.applications);
    setWebsites(ws.websites);
    setScheduleEnabled(ws.schedule.enabled);
    setScheduleDays(ws.schedule.daysOfWeek);
    setScheduleTime(ws.schedule.time);
    setWizardOpen(true);
  };

  const duplicateWorkspace = (ws: IWorkspaceDefinition) => {
    const now = Date.now();
    const copy: IWorkspaceDefinition = {
      ...ws,
      id: `ws_${now.toString(36)}`,
      name: `${ws.name} (Copy)`,
      createdAtMs: now,
      updatedAtMs: now,
      lastUsedAtMs: null,
    };
    persist([copy, ...workspaces]);
    showToast(`Duplicated "${ws.name}".`, 'success');
  };

  const deleteWorkspace = (id: string) => {
    persist(workspaces.filter((w) => w.id !== id));
    showToast('Workspace deleted.', 'neutral');
  };

  const launchWorkspace = (ws: IWorkspaceDefinition) => {
    saveActiveWorkspaceId(ws.id);
    if (ws.audioChannel) selectNoiseChannel(ws.audioChannel);

    persist(
      workspaces.map((item) =>
        item.id === ws.id ? { ...item, lastUsedAtMs: Date.now() } : item,
      ),
    );
    navigate(`/app/workspace/${ws.id}`);
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (!name.trim()) {
        setError('Workspace name is required.');
        return;
      }
      const dup = workspaces.some(
        (w) => w.id !== editingId && w.name.toLowerCase() === name.trim().toLowerCase(),
      );
      if (dup) {
        setError('A workspace with this name already exists.');
        return;
      }
    }
    if (step === 2 && (!Number.isFinite(focusDurationMinutes) || focusDurationMinutes < 1 || focusDurationMinutes > 240)) {
      setError('Focus duration must be between 1 and 240 minutes.');
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSaveWorkspace = () => {
    setError(null);
    const now = Date.now();
    const record: IWorkspaceDefinition = {
      id: editingId ?? `ws_${now.toString(36)}`,
      name: name.trim(),
      icon,
      taskId: '',
      taskTitleSnapshot: name.trim(),
      focusDurationMinutes: Math.max(1, Math.min(240, Math.round(focusDurationMinutes))),
      breakMode,
      breakDurationMinutes: Math.max(1, Math.min(60, Math.round(breakDurationMinutes))),
      breakKind,
      themeId,
      audioChannel: audioChannel || null,
      applications: apps,
      websites,
      schedule: { enabled: scheduleEnabled, daysOfWeek: scheduleDays, time: scheduleTime },
      launchMode,
      blockerProfileId: null,
      createdAtMs: editingId ? workspaces.find((w) => w.id === editingId)?.createdAtMs ?? now : now,
      updatedAtMs: now,
      lastUsedAtMs: editingId ? workspaces.find((w) => w.id === editingId)?.lastUsedAtMs ?? null : null,
    };

    const next = editingId
      ? workspaces.map((w) => (w.id === editingId ? record : w))
      : [record, ...workspaces];
    persist(next);
    setWizardOpen(false);
    resetWizard();
    showToast(`Saved workspace "${record.name}".`, 'success');
  };

  if (wizardOpen) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 pt-16 pb-20">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <h1 className="text-lg font-semibold text-[var(--ink-primary)]">
              {editingId ? 'Edit Workspace' : 'Create Workspace'} · Step {step} of 5
            </h1>
            <button
              type="button"
              onClick={() => setWizardOpen(false)}
              className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              Cancel
            </button>
          </div>

          {step === 1 ? (
            <div className="space-y-4">
              <label className="block text-sm font-medium text-[var(--ink-primary)]">
                What would you like to name your workspace?
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Programming, Study, Mathematics..."
                  className="mt-2 h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)]"
                />
              </label>
              <div>
                <p className="text-xs text-[var(--ink-muted)]">Icon</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {WORKSPACE_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setIcon(emoji)}
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-lg border text-lg',
                        icon === emoji
                          ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                          : 'border-[var(--border-subtle)]',
                      )}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <p className="text-sm font-medium text-[var(--ink-primary)]">Focus duration (minutes)</p>
              <div className="flex flex-wrap gap-2">
                {[25, 45, 50, 60, 90].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFocusDurationMinutes(m)}
                    className={cn(
                      'h-9 rounded-lg border px-4 font-mono text-xs',
                      focusDurationMinutes === m
                        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-muted)]',
                    )}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <label className="block text-xs text-[var(--ink-muted)]">
                Or enter custom minutes (1–240)
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={focusDurationMinutes}
                  onChange={(e) => setFocusDurationMinutes(Number(e.target.value))}
                  className="mt-1 h-10 w-36 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-sm text-[var(--ink-primary)]"
                />
              </label>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <p className="text-sm font-medium text-[var(--ink-primary)]">Break behaviour</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['automatic', 'Automatic Break'],
                    ['manual', 'Manual Break'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setBreakMode(mode)}
                    className={cn(
                      'h-11 rounded-xl border text-xs font-medium',
                      breakMode === mode
                        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-muted)]',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-[var(--ink-muted)]">
                  Break type
                  <select
                    value={breakKind}
                    onChange={(e) => setBreakKind(e.target.value as 'short' | 'long')}
                    className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-xs text-[var(--ink-primary)]"
                  >
                    <option value="short">Short break</option>
                    <option value="long">Long break</option>
                  </select>
                </label>
                <label className="block text-xs text-[var(--ink-muted)]">
                  Duration (min)
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={breakDurationMinutes}
                    onChange={(e) => setBreakDurationMinutes(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 font-mono text-xs text-[var(--ink-primary)]"
                  />
                </label>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs text-[var(--ink-muted)]">
                  Theme
                  <select
                    value={themeId}
                    onChange={(e) => setThemeId(e.target.value as ThemeId)}
                    className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-xs text-[var(--ink-primary)]"
                  >
                    {THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs text-[var(--ink-muted)]">
                  Audio track
                  <select
                    value={audioChannel}
                    onChange={(e) => setAudioChannel(e.target.value as NoiseChannelId | '')}
                    className="mt-1 h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-xs text-[var(--ink-primary)]"
                  >
                    <option value="">No audio</option>
                    {AMBIENT_CHANNELS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[var(--ink-primary)]">Launch behaviour</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['ask', 'Open & wait for Start'],
                      ['auto-start', 'Open & start timer'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setLaunchMode(mode)}
                      className={cn(
                        'h-10 rounded-xl border text-xs font-medium',
                        launchMode === mode
                          ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                          : 'border-[var(--border-subtle)] text-[var(--ink-muted)]',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <label className="flex items-center gap-2 text-xs text-[var(--ink-primary)]">
                  <input
                    type="checkbox"
                    checked={scheduleEnabled}
                    onChange={(e) => setScheduleEnabled(e.target.checked)}
                  />
                  Schedule this workspace (opt-in)
                </label>
                {scheduleEnabled ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {DAY_LABELS.map((label, idx) => {
                        const active = scheduleDays.includes(idx);
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() =>
                              setScheduleDays((prev) =>
                                active ? prev.filter((d) => d !== idx) : [...prev, idx],
                              )
                            }
                            className={cn(
                              'h-8 rounded-md border px-2.5 text-[11px]',
                              active
                                ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                                : 'border-[var(--border-subtle)] text-[var(--ink-muted)]',
                            )}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 text-xs text-[var(--ink-primary)]"
                    />
                  </>
                ) : null}
              </div>
            </div>
          ) : null}

          {error ? <p className="mt-4 text-xs text-[var(--status-danger)]">{error}</p> : null}

          <div className="mt-6 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveWorkspace}
                className={buttonClasses({ variant: 'primary', size: 'sm' })}
              >
                Save Workspace
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-16 pb-20">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
            Workspaces
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Saved focus environments combining durations, themes, audio, and websites.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className={buttonClasses({ variant: 'primary', size: 'md' })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Workspace
        </button>
      </header>

      {workspaces.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-16 text-center">
          <Layers className="h-8 w-8 text-[var(--accent-teal)]" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-[var(--ink-primary)]">
            No workspaces yet
          </p>
          <p className="mt-1 max-w-sm text-sm text-[var(--ink-muted)]">
            Create your first workspace to bundle a focus duration, theme, audio, and websites into one launch button.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((ws) => (
            <div
              key={ws.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl" aria-hidden="true">
                    {ws.icon}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${ws.name}`}
                      onClick={() => openEdit(ws)}
                      className="rounded p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Duplicate ${ws.name}`}
                      onClick={() => duplicateWorkspace(ws)}
                      className="rounded p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${ws.name}`}
                      onClick={() => deleteWorkspace(ws.id)}
                      className="rounded p-1.5 text-[var(--ink-muted)] hover:text-[var(--status-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <h2 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                  {ws.name}
                </h2>
                <p className="mt-2 font-mono text-[11px] text-[var(--ink-secondary)]">
                  {ws.focusDurationMinutes}m focus · {ws.breakMode} break · {ws.themeId}
                </p>
              </div>

              <button
                type="button"
                onClick={() => launchWorkspace(ws)}
                className={buttonClasses({ variant: 'primary', size: 'sm', className: 'mt-4 w-full' })}
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Launch Workspace
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, Minimize2, Pause, Play, RotateCcw, Square, X } from 'lucide-react';
import {
  loadWorkspaces,
  saveActiveWorkspaceId,
  saveWorkspaces,
  validateWebsiteUrl,
  type IWorkspaceDefinition,
} from '../engine/workspace';
import { putSession } from '../storage/db';
import { getThemeDefinition } from '../themes/themes';
import { TimerDial } from '../components/TimerDial';
import { MinimalBottomControls } from '../components/MinimalBottomControls';
import { useStudyStore } from '../hooks/useStudyStore';
import { buttonClasses } from '@/shared/ui';

export function WorkspaceTimerView() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const {
    settings,
    selectNoiseChannel,
    showToast,
    focusMode,
    fullscreenSupported,
    isFullscreen,
    exitFocusMode,
  } = useStudyStore();

  const [workspace, setWorkspace] = useState<IWorkspaceDefinition | null>(() => {
    const all = loadWorkspaces();
    return all.find((w) => w.id === workspaceId) ?? null;
  });

  useEffect(() => {
    const all = loadWorkspaces();
    const found = all.find((w) => w.id === workspaceId) ?? null;
    setWorkspace(found);
    if (found) {
      saveActiveWorkspaceId(found.id);
      if (found.audioChannel) {
        selectNoiseChannel(found.audioChannel);
      }
    }
    // Intentionally run when workspaceId changes; keep the user's current main theme.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [wsSettingsOpen, setWsSettingsOpen] = useState(false);
  const [remainingMs, setRemainingMs] = useState(
    () => (workspace?.focusDurationMinutes ?? 50) * 60_000,
  );
  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);
  const endAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!workspace) return;
    endAtRef.current = null;
    setStatus('idle');
    setMode('focus');
    setSessionStartMs(null);
    setRemainingMs(workspace.focusDurationMinutes * 60_000);
  }, [workspace?.id, workspace?.focusDurationMinutes]);

  const totalMs =
    mode === 'focus'
      ? (workspace?.focusDurationMinutes ?? 50) * 60_000
      : (workspace?.breakDurationMinutes ?? 10) * 60_000;

  useEffect(() => {
    if (status !== 'running' || endAtRef.current === null || !workspace) return;
    const tick = () => {
      const target = endAtRef.current;
      if (target === null) return;
      const next = Math.max(0, target - Date.now());
      setRemainingMs(next);
      if (next === 0) {
        endAtRef.current = null;
        const now = Date.now();
        if (mode === 'focus' && sessionStartMs) {
          void putSession({
            id: `ws_${sessionStartMs.toString(36)}`,
            kind: 'focus',
            subject: workspace.name,
            task: workspace.name,
            startedAtMs: sessionStartMs,
            endedAtMs: now,
            durationMs: Math.max(0, now - sessionStartMs),
            plannedDurationMs: workspace.focusDurationMinutes * 60_000,
            status: 'completed',
            linkedTaskId: workspace.taskId || null,
            workspaceId: workspace.id,
            workspaceName: workspace.name,
          });
          const all = loadWorkspaces();
          saveWorkspaces(
            all.map((w) => (w.id === workspace.id ? { ...w, lastUsedAtMs: now } : w)),
          );
          setSessionStartMs(null);

          if (workspace.breakMode === 'automatic') {
            const breakMs = workspace.breakDurationMinutes * 60_000;
            setMode('break');
            setRemainingMs(breakMs);
            endAtRef.current = now + breakMs;
            setStatus('running');
            showToast(`Focus complete! Starting ${workspace.breakDurationMinutes}m break.`, 'success');
          } else {
            setStatus('idle');
            setMode('break');
            setRemainingMs(workspace.breakDurationMinutes * 60_000);
            showToast('Focus complete! Start your break when ready.', 'success');
          }
        } else {
          setStatus('idle');
          setMode('focus');
          setRemainingMs(workspace.focusDurationMinutes * 60_000);
          showToast('Break complete!', 'success');
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [mode, sessionStartMs, showToast, status, workspace]);

  if (!workspace) {
    return (
      <div className="mx-auto flex flex-1 flex-col items-center justify-center px-5 text-center">
        <p className="text-sm text-[var(--ink-secondary)]">Workspace not found.</p>
        <button
          type="button"
          onClick={() => navigate('/app/workspace')}
          className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'mt-4' })}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workspaces
        </button>
      </div>
    );
  }

  const theme = getThemeDefinition(settings.themeId);
  const progress = totalMs > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / totalMs)) : 0;

  const startOrResume = () => {
    const now = Date.now();
    const base = remainingMs > 0 ? remainingMs : totalMs;
    if (status === 'idle' && mode === 'focus') {
      setSessionStartMs(now);
    }
    endAtRef.current = now + base;
    setRemainingMs(base);
    setStatus('running');
  };

  const pause = () => {
    if (endAtRef.current !== null) {
      setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
    }
    endAtRef.current = null;
    setStatus('paused');
  };

  const reset = () => {
    endAtRef.current = null;
    setStatus('idle');
    setSessionStartMs(null);
    setRemainingMs(totalMs);
  };

  const endAndSave = () => {
    if (mode === 'focus' && sessionStartMs) {
      const now = Date.now();
      const durationMs = Math.max(0, now - sessionStartMs);
      if (durationMs > 0) {
        void putSession({
          id: `ws_${sessionStartMs.toString(36)}`,
          kind: 'focus',
          subject: workspace.name,
          task: workspace.name,
          startedAtMs: sessionStartMs,
          endedAtMs: now,
          durationMs,
          plannedDurationMs: workspace.focusDurationMinutes * 60_000,
          status: remainingMs === 0 ? 'completed' : 'interrupted',
          linkedTaskId: workspace.taskId || null,
          workspaceId: workspace.id,
          workspaceName: workspace.name,
        });
        showToast('Workspace session saved to Analytics.', 'success');
      }
    }
    reset();
  };

  return (
    <div className="flex min-h-full w-full flex-1 flex-col items-center justify-center px-5 pt-16 pb-20">
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        <TimerDial
          remainingMs={remainingMs}
          progress={progress}
          statusLabel={
            status === 'running'
              ? mode === 'focus'
                ? 'Focusing'
                : 'On break'
              : status === 'paused'
                ? 'Paused'
                : 'Ready'
          }
          tone={mode === 'break' ? 'break' : 'focus'}
          variant={theme.dialVariant}
        />

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {status === 'running' ? (
            <button
              type="button"
              onClick={pause}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'min-w-[140px]' })}
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={startOrResume}
              className={buttonClasses({ variant: 'primary', size: 'lg', className: 'min-w-[140px]' })}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {status === 'paused' ? 'Resume' : mode === 'focus' ? 'Start focus' : 'Start break'}
            </button>
          )}
          {status !== 'idle' ? (
            <>
              <button
                type="button"
                onClick={reset}
                className={buttonClasses({ variant: 'secondary', size: 'lg' })}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </button>
              <button
                type="button"
                onClick={endAndSave}
                className={buttonClasses({ variant: 'secondary', size: 'lg' })}
              >
                <Square className="h-4 w-4" aria-hidden="true" />
                End & save
              </button>
            </>
          ) : null}
        </div>

        {!focusMode && workspace.websites.length > 0 ? (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {workspace.websites.map((site) => {
              const check = validateWebsiteUrl(site.url);
              if (!check.ok) return null;
              return (
                <a
                  key={site.id}
                  href={check.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 text-xs text-[var(--ink-secondary)] hover:border-[var(--border-teal)] hover:text-[var(--ink-primary)]"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  {site.label}
                </a>
              );
            })}
          </div>
        ) : null}

        {focusMode ? (
          <div className="mt-9 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => void exitFocusMode()}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Exit Focus Mode
            </button>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {isFullscreen
                ? 'Press Escape to exit fullscreen and Focus Mode'
                : fullscreenSupported
                  ? 'Press Escape to exit Focus Mode'
                  : 'Fullscreen unavailable in this browser; distraction-reduced view active'}
            </p>
          </div>
        ) : null}
      </div>

      {wsSettingsOpen && !focusMode ? (
        <div
          role="dialog"
          aria-label="Workspace settings"
          style={{ backdropFilter: 'blur(var(--surface-blur))' }}
          className="fixed right-4 bottom-[72px] left-4 z-40 mx-auto w-auto max-w-[320px] rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-4 shadow-[var(--shadow-panel)]"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[var(--ink-primary)]">Workspace Settings</h2>
            <button
              type="button"
              onClick={() => setWsSettingsOpen(false)}
              aria-label="Close workspace settings"
              className="rounded-md p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[var(--ink-muted)]">
                Focus (min)
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={workspace.focusDurationMinutes}
                  onChange={(e) => {
                    const nextMins = Math.max(1, Math.min(240, Number(e.target.value) || 1));
                    const updated = { ...workspace, focusDurationMinutes: nextMins };
                    setWorkspace(updated);
                    saveWorkspaces(loadWorkspaces().map((w) => (w.id === workspace.id ? updated : w)));
                  }}
                  className="mt-1 h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-[var(--ink-primary)]"
                />
              </label>
              <label className="block text-[var(--ink-muted)]">
                Break (min)
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={workspace.breakDurationMinutes}
                  onChange={(e) => {
                    const nextMins = Math.max(1, Math.min(60, Number(e.target.value) || 1));
                    const updated = { ...workspace, breakDurationMinutes: nextMins };
                    setWorkspace(updated);
                    saveWorkspaces(loadWorkspaces().map((w) => (w.id === workspace.id ? updated : w)));
                  }}
                  className="mt-1 h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-[var(--ink-primary)]"
                />
              </label>
            </div>
            <label className="block text-[var(--ink-muted)]">
              Break mode
              <select
                value={workspace.breakMode}
                onChange={(e) => {
                  const nextMode = e.target.value === 'automatic' ? 'automatic' : 'manual';
                  const updated: IWorkspaceDefinition = { ...workspace, breakMode: nextMode };
                  setWorkspace(updated);
                  saveWorkspaces(loadWorkspaces().map((w) => (w.id === workspace.id ? updated : w)));
                }}
                className="mt-1 h-8 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-[var(--ink-primary)]"
              >
                <option value="manual">Manual break</option>
                <option value="automatic">Automatic break</option>
              </select>
            </label>
          </div>
        </div>
      ) : null}

      {!focusMode ? (
        <MinimalBottomControls
          mode={mode}
          onToggleMode={() => {
            endAtRef.current = null;
            setStatus('idle');
            setSessionStartMs(null);
            const nextMode = mode === 'focus' ? 'break' : 'focus';
            setMode(nextMode);
            setRemainingMs(
              (nextMode === 'focus' ? workspace.focusDurationMinutes : workspace.breakDurationMinutes) *
                60_000,
            );
          }}
          settingsOpen={wsSettingsOpen}
          onToggleSettings={() => setWsSettingsOpen((prev) => !prev)}
        />
      ) : null}
    </div>
  );
}

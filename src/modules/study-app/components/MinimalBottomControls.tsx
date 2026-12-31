import { Coffee, Maximize2, Minimize2, Music2, Settings, Timer } from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import { cn } from '@/shared/utils/cn';

export interface IMinimalBottomControlsProps {
  /** Optional workspace break toggle (Focus ↔ Break) */
  mode?: 'focus' | 'break';
  onToggleMode?: () => void;
  /** Optional workspace settings popover toggle */
  settingsOpen?: boolean;
  onToggleSettings?: () => void;
}

/**
 * Minimal bottom controls used on Workspace and Focus Together pages.
 * Inside a workspace timer, also includes Break toggle and Workspace Settings.
 */
export function MinimalBottomControls({
  mode,
  onToggleMode,
  settingsOpen = false,
  onToggleSettings,
}: IMinimalBottomControlsProps = {}) {
  const { activeOverlay, toggleMusic, focusMode, toggleFocusMode } = useStudyStore();
  const musicOpen = activeOverlay === 'music';

  return (
    <div
      role="toolbar"
      aria-label="Workspace quick controls"
      style={{ backdropFilter: 'blur(var(--surface-blur))' }}
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-nav)] p-1 shadow-[var(--shadow-nav)]"
    >
      {onToggleMode ? (
        <button
          type="button"
          onClick={onToggleMode}
          aria-label={mode === 'break' ? 'Switch to focus' : 'Switch to break'}
          aria-pressed={mode === 'break'}
          title={mode === 'break' ? 'Focus' : 'Break'}
          className={cn(
            'inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors',
            mode === 'break'
              ? 'bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]',
          )}
        >
          {mode === 'break' ? (
            <Timer className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Coffee className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      ) : null}

      <button
        type="button"
        data-overlay-trigger="music"
        onClick={toggleMusic}
        aria-label="Music"
        aria-pressed={musicOpen}
        title="Music"
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors',
          musicOpen
            ? 'bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
            : 'text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]',
        )}
      >
        <Music2 className="h-4 w-4" aria-hidden="true" />
      </button>

      {onToggleSettings ? (
        <button
          type="button"
          onClick={onToggleSettings}
          aria-label="Workspace settings"
          aria-pressed={settingsOpen}
          title="Workspace settings"
          className={cn(
            'inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors',
            settingsOpen
              ? 'bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]',
          )}
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}

      <button
        type="button"
        onClick={() => void toggleFocusMode()}
        aria-label={focusMode ? 'Exit Focus Mode' : 'Enter Focus Mode'}
        aria-pressed={focusMode}
        title={focusMode ? 'Exit Focus Mode' : 'Focus Mode'}
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors',
          focusMode
            ? 'bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
            : 'text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]',
        )}
      >
        {focusMode ? (
          <Minimize2 className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckSquare, StickyNote, X } from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import {
  loadQuickNotes,
  loadQuickReminders,
  saveQuickNotes,
  saveQuickReminders,
} from '../engine/quickCapture';
import { loadWorkspaces } from '../engine/workspace';
import { toLocalDateKey } from '../engine/streaks';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

type CaptureKind = 'task' | 'note' | 'reminder';

export interface IQuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
}

export function QuickCaptureModal({ open, onClose }: IQuickCaptureModalProps) {
  const { addTask, showToast, nowMs, settings } = useStudyStore();
  const [kind, setKind] = useState<CaptureKind>('task');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(() => toLocalDateKey(nowMs));
  const [time, setTime] = useState('09:00');
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const workspaces = useMemo(() => (open ? loadWorkspaces() : []), [open]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    window.requestAnimationFrame(() => inputRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  const resetFields = () => {
    setTitle('');
    setBody('');
    setCategory('');
    setWorkspaceId('');
    setError(null);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (kind === 'task') {
      if (!title.trim()) {
        setError('Enter a task title.');
        return;
      }
      addTask({
        title: title.trim(),
        subject: category.trim(),
        date: date || toLocalDateKey(Date.now()),
        time: time || '09:00',
        durationMinutes: settings.focusDurationMinutes,
        completed: false,
        reminderEnabled: false,
        reminderMinutesBefore: 10,
      });
      showToast('Task added to Schedule.', 'success');
    } else if (kind === 'note') {
      if (!body.trim()) {
        setError('Enter note content.');
        return;
      }
      const notes = loadQuickNotes();
      const now = Date.now();
      saveQuickNotes([
        {
          id: `note_${now.toString(36)}`,
          title: title.trim(),
          content: body.trim(),
          category: category.trim(),
          workspaceId: workspaceId || null,
          createdAtMs: now,
          updatedAtMs: now,
        },
        ...notes,
      ]);
      showToast('Note saved locally.', 'success');
    } else {
      if (!title.trim()) {
        setError('Enter a reminder title.');
        return;
      }
      if (!date || !time) {
        setError('Choose a valid date and time.');
        return;
      }
      const reminders = loadQuickReminders();
      const now = Date.now();
      saveQuickReminders([
        {
          id: `rem_${now.toString(36)}`,
          title: title.trim(),
          description: body.trim(),
          date,
          time,
          category: category.trim(),
          linkedTaskId: null,
          workspaceId: workspaceId || null,
          completed: false,
          createdAtMs: now,
        },
        ...reminders,
      ]);
      showToast('Reminder saved locally.', 'success');
    }
    resetFields();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="Quick Capture"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--overlay-scrim)] px-4 pt-[12vh] backdrop-blur-sm"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSave}
        className="dashboard-overlay-enter w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-4 shadow-[var(--shadow-panel)]"
      >
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="flex gap-1">
            {(
              [
                ['task', 'Task', CheckSquare],
                ['note', 'Note', StickyNote],
                ['reminder', 'Reminder', Bell],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                aria-pressed={kind === id}
                onClick={() => {
                  setKind(id);
                  setError(null);
                }}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                  kind === id
                    ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Capture"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2.5">
          <input
            ref={inputRef}
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            placeholder={
              kind === 'task'
                ? 'Task title (required)'
                : kind === 'note'
                  ? 'Note title (optional)'
                  : 'Reminder title (required)'
            }
            className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
          />

          {kind !== 'task' ? (
            <textarea
              rows={3}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setError(null);
              }}
              placeholder={kind === 'note' ? 'Write your note...' : 'Optional details...'}
              className="w-full resize-none rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category / subject"
              className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
            {workspaces.length > 0 ? (
              <select
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                aria-label="Associate workspace"
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-xs text-[var(--ink-primary)]"
              >
                <option value="">No workspace</option>
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          {kind === 'task' || kind === 'reminder' ? (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 text-xs text-[var(--ink-primary)]"
              />
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 text-xs text-[var(--ink-primary)]"
              />
            </div>
          ) : null}

          {error ? <p className="text-xs text-[var(--status-danger)]">{error}</p> : null}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] text-[var(--ink-muted)]">
            Esc to close · Stored locally
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={buttonClasses({ variant: 'primary', size: 'sm' })}
            >
              Save {kind}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

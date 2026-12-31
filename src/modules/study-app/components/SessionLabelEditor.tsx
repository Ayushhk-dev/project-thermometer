import { useEffect, useRef, useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import type { ISessionLabel } from '../types/domain';

export interface ISessionLabelEditorProps {
  label: ISessionLabel;
  onSave: (label: ISessionLabel) => void;
  disabled?: boolean;
}

export function SessionLabelEditor({
  label,
  onSave,
  disabled = false,
}: ISessionLabelEditorProps) {
  const [editing, setEditing] = useState(false);
  const [subject, setSubject] = useState(label.subject);
  const [task, setTask] = useState(label.task);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSubject(label.subject);
    setTask(label.task);
  }, [label.subject, label.task]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
    }
  }, [editing]);

  const restoreFocus = () => {
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const handleSave = (event?: React.FormEvent) => {
    event?.preventDefault();
    onSave({
      subject: subject.trim(),
      task: task.trim(),
    });
    setEditing(false);
    restoreFocus();
  };

  const handleCancel = () => {
    setSubject(label.subject);
    setTask(label.task);
    setEditing(false);
    restoreFocus();
  };

  if (editing) {
    return (
      <form
        onSubmit={handleSave}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            handleCancel();
          }
        }}
        className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 p-3 backdrop-blur-md sm:max-w-lg sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none"
        aria-label="Edit session subject and task"
      >
        <div className="grid grid-cols-1 gap-2 sm:flex sm:items-center">
          <input
            ref={inputRef}
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            aria-label="Session subject"
            maxLength={40}
            className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] sm:h-9 sm:w-40 sm:shrink-0 sm:bg-[var(--bg-surface)]"
          />
          <input
            type="text"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Task (optional)"
            aria-label="Session task"
            maxLength={60}
            className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] sm:h-9 sm:flex-1 sm:bg-[var(--bg-surface)]"
          />
          <div className="grid grid-cols-2 gap-2 pt-0.5 sm:flex sm:w-auto sm:shrink-0 sm:items-center sm:gap-1.5 sm:pt-0">
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Cancel editing session label"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span className="sm:hidden">Cancel</span>
            </button>
            <button
              type="submit"
              aria-label="Save session label"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--ink-primary)] text-xs font-medium text-[var(--ink-control-dark)] transition-colors duration-200 hover:bg-white sm:h-9 sm:w-9"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span className="sm:hidden">Save</span>
            </button>
          </div>
        </div>
      </form>
    );
  }

  const hasLabel = Boolean(label.subject.trim() || label.task.trim());

  return (
    <button
      ref={triggerRef}
      type="button"
      disabled={disabled}
      onClick={() => setEditing(true)}
      className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg px-3 py-1.5 text-center transition-colors duration-200 hover:bg-[var(--accent-teal-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)] disabled:pointer-events-none lg:min-h-9"
      aria-label={
        hasLabel
          ? `Edit current session: ${label.subject}${label.task ? `, ${label.task}` : ''}`
          : 'Set optional subject and task'
      }
    >
      {hasLabel ? (
        <span className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-medium tracking-[0.06em] uppercase sm:text-[13px]">
          {label.subject ? (
            <span className="text-[var(--ink-primary)]">{label.subject}</span>
          ) : null}
          {label.subject && label.task ? (
            <span className="text-[var(--accent-teal)]" aria-hidden="true">
              /
            </span>
          ) : null}
          {label.task ? (
            <span className="text-[var(--ink-secondary)]">{label.task}</span>
          ) : null}
        </span>
      ) : (
        <span className="text-xs font-medium text-[var(--ink-muted)] transition-colors group-hover:text-[var(--ink-secondary)]">
          Add subject or task (optional)
        </span>
      )}
      <Pencil
        className="h-3 w-3 shrink-0 text-[var(--ink-muted)] opacity-60 transition-opacity group-hover:opacity-100"
        aria-hidden="true"
      />
    </button>
  );
}

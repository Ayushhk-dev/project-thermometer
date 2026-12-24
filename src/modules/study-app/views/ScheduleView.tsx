import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import { shiftLocalDateKey, toLocalDateKey } from '../engine/streaks';
import type { IScheduleTask } from '../types/domain';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import {
  checkAndroidNotificationPermission,
  isAndroidNative,
  requestAndroidNotificationPermission,
} from '@/shared/platform/android';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const REMINDER_PRESETS = [0, 5, 10, 15] as const;

function isValidCalendarDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function isValidClockTime(value: string): boolean {
  if (!TIME_RE.test(value)) return false;
  const [hh, mm] = value.split(':').map(Number);
  return hh !== undefined && mm !== undefined && hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

function getWeekStartKey(anchorKey: string): string {
  const parts = anchorKey.split('-').map(Number);
  const date = new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1);
  // Start week on Monday
  const day = date.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  return shiftLocalDateKey(anchorKey, offset);
}

function formatDayHeader(dateKey: string): { weekday: string; dayNum: number; month: string } {
  const parts = dateKey.split('-').map(Number);
  const date = new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1);
  return {
    weekday: date.toLocaleDateString([], { weekday: 'short' }),
    dayNum: date.getDate(),
    month: date.toLocaleDateString([], { month: 'short' }),
  };
}

function formatClockKey(timestampMs: number): string {
  const dt = new Date(timestampMs);
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

interface ITaskDraft {
  title: string;
  subject: string;
  date: string;
  time: string;
  durationInput: string;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
}

export function ScheduleView() {
  const navigate = useNavigate();
  const {
    nowMs,
    tasks,
    settings,
    addTask,
    updateTask,
    removeTask,
    toggleTaskComplete,
    loadTaskIntoFocus,
    showToast,
  } = useStudyStore();

  const todayKey = toLocalDateKey(nowMs);
  const nowClock = formatClockKey(nowMs);
  const [weekStart, setWeekStart] = useState<string>(() => getWeekStartKey(todayKey));
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ITaskDraft>({
    title: '',
    subject: '',
    date: todayKey,
    time: '09:00',
    durationInput: String(settings.focusDurationMinutes),
    reminderEnabled: true,
    reminderMinutesBefore: 10,
  });

  const formRef = useRef<HTMLFormElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!formOpen) return;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
      titleInputRef.current?.focus({ preventScroll: true });
    });
  }, [formOpen]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => shiftLocalDateKey(weekStart, i)),
    [weekStart],
  );

  const openNewTaskForm = (defaultDate?: string) => {
    const targetDate = defaultDate ?? selectedDate;
    setSelectedDate(targetDate);
    setEditingId(null);
    setFormError(null);
    setDraft({
      title: '',
      subject: '',
      date: targetDate,
      time: '09:00',
      durationInput: String(settings.focusDurationMinutes),
      reminderEnabled: true,
      reminderMinutesBefore: 10,
    });
    setFormOpen(true);
  };

  const openEditTaskForm = (task: IScheduleTask) => {
    setEditingId(task.id);
    setFormError(null);
    setDraft({
      title: task.title,
      subject: task.subject,
      date: task.date,
      time: task.time,
      durationInput: String(task.durationMinutes),
      reminderEnabled: task.reminderEnabled,
      reminderMinutesBefore: task.reminderMinutesBefore,
    });
    setFormOpen(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim()) {
      setFormError('Enter a task title before saving.');
      return;
    }
    const durationNum = Number(draft.durationInput);
    if (
      !draft.durationInput.trim() ||
      !Number.isFinite(durationNum) ||
      durationNum < 1 ||
      durationNum > 240
    ) {
      setFormError('Duration must be between 1 and 240 minutes.');
      return;
    }
    if (!isValidCalendarDate(draft.date)) {
      setFormError('Choose a valid calendar date.');
      return;
    }
    if (!isValidClockTime(draft.time)) {
      setFormError('Choose a valid planned time (00:00–23:59).');
      return;
    }

    if (editingId) {
      updateTask(editingId, {
        title: draft.title.trim(),
        subject: draft.subject.trim(),
        date: draft.date,
        time: draft.time,
        durationMinutes: Math.round(durationNum),
        reminderEnabled: draft.reminderEnabled,
        reminderMinutesBefore: Math.round(draft.reminderMinutesBefore),
      });
    } else {
      addTask({
        title: draft.title.trim(),
        subject: draft.subject.trim(),
        date: draft.date,
        time: draft.time,
        durationMinutes: Math.round(durationNum),
        completed: false,
        reminderEnabled: draft.reminderEnabled,
        reminderMinutesBefore: Math.round(draft.reminderMinutesBefore),
      });
    }

    if (draft.reminderEnabled && isAndroidNative()) {
      void (async () => {
        const current = await checkAndroidNotificationPermission();
        if (current !== 'granted') {
          const next = await requestAndroidNotificationPermission();
          if (next !== 'granted') {
            showToast(
              'Enable notification permission in Android Settings to receive reminders.',
              'warning',
            );
          }
        }
      })();
    }

    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const startHeader = formatDayHeader(weekDays[0]!);
  const endHeader = formatDayHeader(weekDays[6]!);
  const weekRangeLabel =
    startHeader.month === endHeader.month
      ? `${startHeader.month} ${startHeader.dayNum}–${endHeader.dayNum}`
      : `${startHeader.month} ${startHeader.dayNum} – ${endHeader.month} ${endHeader.dayNum}`;

  const upcomingTasks = tasks
    .filter((t) => !t.completed && (t.date > todayKey || (t.date === todayKey && t.time >= nowClock)))
    .slice(0, 5);

  const hasCustomReminderLead = !REMINDER_PRESETS.includes(
    draft.reminderMinutesBefore as (typeof REMINDER_PRESETS)[number],
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-5 pt-8 pb-28 lg:pt-10 lg:pb-24">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
            Schedule
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {weekRangeLabel} · Stored locally in your browser
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            <button
              type="button"
              onClick={() => setWeekStart((prev) => shiftLocalDateKey(prev, -7))}
              aria-label="Previous week"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:h-8 lg:w-8"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setWeekStart(getWeekStartKey(todayKey));
                setSelectedDate(todayKey);
              }}
              className="min-h-11 rounded-md px-3 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:min-h-8"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setWeekStart((prev) => shiftLocalDateKey(prev, 7))}
              aria-label="Next week"
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:h-8 lg:w-8"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openNewTaskForm()}
            className={buttonClasses({
              variant: 'primary',
              size: 'sm',
              className: 'min-h-11 lg:min-h-9',
            })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add task
          </button>
        </div>
      </header>

      {/* Inline Add / Edit task panel */}
      {formOpen ? (
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              setFormOpen(false);
            }
          }}
          className="mb-8 scroll-mt-20 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 transition-all duration-200 sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--ink-primary)]">
              {editingId ? 'Edit scheduled task' : 'Add scheduled task'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close task form"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:h-8 lg:w-8"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="task-title" className="mb-1.5 block text-xs text-[var(--ink-secondary)]">
                Task title
              </label>
              <input
                ref={titleInputRef}
                id="task-title"
                type="text"
                required
                aria-invalid={formError && !draft.title.trim() ? 'true' : undefined}
                aria-describedby={formError ? 'task-form-error' : undefined}
                value={draft.title}
                onChange={(e) => {
                  setFormError(null);
                  setDraft((d) => ({ ...d, title: e.target.value }));
                }}
                placeholder="Magnetic effects problem set"
                className="h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] lg:h-10"
              />
            </div>

            <div>
              <label htmlFor="task-subject" className="mb-1.5 block text-xs text-[var(--ink-secondary)]">
                Subject or category
              </label>
              <input
                id="task-subject"
                type="text"
                value={draft.subject}
                onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))}
                placeholder="Physics"
                className="h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] lg:h-10"
              />
            </div>

            <div>
              <label htmlFor="task-duration" className="mb-1.5 block text-xs text-[var(--ink-secondary)]">
                Duration (minutes)
              </label>
              <input
                id="task-duration"
                type="number"
                inputMode="numeric"
                min={1}
                max={240}
                aria-invalid={formError && /duration/i.test(formError) ? 'true' : undefined}
                aria-describedby={formError ? 'task-form-error' : undefined}
                value={draft.durationInput}
                onChange={(e) => {
                  setFormError(null);
                  setDraft((d) => ({ ...d, durationInput: e.target.value }));
                }}
                className="h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-sm text-[var(--ink-primary)] lg:h-10"
              />
            </div>

            <div>
              <label htmlFor="task-date" className="mb-1.5 block text-xs text-[var(--ink-secondary)]">
                Date
              </label>
              <input
                id="task-date"
                type="date"
                aria-invalid={formError && /date/i.test(formError) ? 'true' : undefined}
                aria-describedby={formError ? 'task-form-error' : undefined}
                value={draft.date}
                onChange={(e) => {
                  setFormError(null);
                  setDraft((d) => ({ ...d, date: e.target.value }));
                }}
                className="h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-sm text-[var(--ink-primary)] lg:h-10"
              />
            </div>

            <div>
              <label htmlFor="task-time" className="mb-1.5 block text-xs text-[var(--ink-secondary)]">
                Planned time
              </label>
              <input
                id="task-time"
                type="time"
                aria-invalid={formError && /time/i.test(formError) ? 'true' : undefined}
                aria-describedby={formError ? 'task-form-error' : undefined}
                value={draft.time}
                onChange={(e) => {
                  setFormError(null);
                  setDraft((d) => ({ ...d, time: e.target.value }));
                }}
                className="h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3 font-mono text-sm text-[var(--ink-primary)] lg:h-10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 sm:col-span-2 lg:pt-5">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs text-[var(--ink-secondary)] lg:min-h-0">
                <input
                  type="checkbox"
                  checked={draft.reminderEnabled}
                  onChange={(e) => setDraft((d) => ({ ...d, reminderEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--accent-teal)]"
                />
                Optional in-app reminder
              </label>
              {draft.reminderEnabled ? (
                <select
                  aria-label="Reminder lead time"
                  value={draft.reminderMinutesBefore}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, reminderMinutesBefore: Number(e.target.value) }))
                  }
                  className="h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2 text-xs text-[var(--ink-primary)] lg:h-8"
                >
                  <option value={0}>At start</option>
                  <option value={5}>5 min before</option>
                  <option value={10}>10 min before</option>
                  <option value={15}>15 min before</option>
                  {hasCustomReminderLead ? (
                    <option value={draft.reminderMinutesBefore}>
                      {draft.reminderMinutesBefore} min before
                    </option>
                  ) : null}
                </select>
              ) : null}
            </div>
          </div>

          <p className="mt-3 text-[11px] text-[var(--ink-muted)]">
            Reminders trigger in-app while Thermometer is open. Without a backend or push service,
            delivery while the browser is closed cannot be guaranteed.
          </p>

          {formError ? (
            <p id="task-form-error" role="alert" className="mt-3 text-xs text-[var(--status-danger)]">
              {formError}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className={buttonClasses({
                variant: 'primary',
                size: 'sm',
                className: 'min-h-11 lg:min-h-9',
              })}
            >
              {editingId ? 'Save changes' : 'Save task'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className={buttonClasses({
                variant: 'ghost',
                size: 'sm',
                className: 'min-h-11 lg:min-h-9',
              })}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {/* Responsive one-week calendar grid: prevents horizontal overflow at 768px and 1440px+ */}
      <section
        aria-label="Weekly calendar"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7"
      >
        {weekDays.map((dateKey) => {
          const info = formatDayHeader(dateKey);
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedDate;
          const dayTasks = tasks.filter((t) => t.date === dateKey);

          return (
            <article
              key={dateKey}
              aria-label={`${info.weekday} ${info.month} ${info.dayNum}${isToday ? ' (Today)' : ''}`}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                setSelectedDate(dateKey);
                if (formOpen && !editingId) {
                  setDraft((d) => ({ ...d, date: dateKey }));
                }
              }}
              className={cn(
                'flex min-h-[156px] min-w-0 cursor-pointer flex-col rounded-2xl border p-3 backdrop-blur-md transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-calm)]',
                isSelected
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-active)] scale-[1.015]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-panel)] hover:border-[var(--border-strong)]',
              )}
            >
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Select ${info.weekday} ${info.month} ${info.dayNum}${isToday ? ' (Today)' : ''}`}
                  onClick={() => {
                    setSelectedDate(dateKey);
                    if (formOpen && !editingId) {
                      setDraft((d) => ({ ...d, date: dateKey }));
                    }
                  }}
                  className="flex min-w-0 flex-1 items-baseline gap-1.5 rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
                >
                  <span
                    className={cn(
                      'text-xs font-medium',
                      isSelected ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]',
                    )}
                  >
                    {info.weekday}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-sm font-medium tabular-nums',
                      isSelected || isToday ? 'text-[var(--accent-teal)]' : 'text-[var(--ink-primary)]',
                    )}
                  >
                    {info.dayNum}
                  </span>
                  {isToday ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-teal)]" aria-hidden="true" />
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openNewTaskForm(dateKey);
                  }}
                  aria-label={`Add task on ${info.weekday} ${info.dayNum}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-[var(--ink-muted)] hover:bg-[var(--accent-teal-active)] hover:text-[var(--ink-primary)] xl:h-6 xl:w-6"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                {dayTasks.map((task) => (
                  <div
                    key={task.id}
                    className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                      <span className="truncate">
                        {task.time} · {task.durationMinutes}m
                      </span>
                      {task.reminderEnabled ? (
                        <Bell
                          className="h-3 w-3 shrink-0 text-[var(--accent-teal)]"
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                    <p
                      className={cn(
                        'mt-1 break-words text-xs font-medium leading-4',
                        task.completed
                          ? 'text-[var(--ink-secondary)] line-through'
                          : 'text-[var(--ink-primary)]',
                      )}
                    >
                      {task.title}
                    </p>
                    {task.subject ? (
                      <p className="mt-0.5 break-words text-[11px] text-[var(--ink-muted)]">
                        {task.subject}
                      </p>
                    ) : null}

                    <div className="mt-2 flex flex-wrap items-center gap-0.5 border-t border-[var(--border-subtle)] pt-2">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={
                          task.completed
                            ? `Mark "${task.title}" incomplete`
                            : `Mark "${task.title}" complete`
                        }
                        className="inline-flex h-11 w-11 items-center justify-center rounded text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--accent-teal)] xl:h-7 xl:w-7"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          loadTaskIntoFocus(task);
                          navigate('/app');
                        }}
                        aria-label={`Focus on "${task.title}"`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded text-[var(--ink-secondary)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--accent-teal)] xl:h-7 xl:w-7"
                      >
                        <Play className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditTaskForm(task)}
                        aria-label={`Edit "${task.title}"`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded text-[var(--ink-muted)] hover:text-[var(--ink-primary)] xl:h-7 xl:w-7"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask(task.id)}
                        aria-label={`Delete "${task.title}"`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded text-[var(--ink-muted)] hover:text-[var(--status-danger)] xl:ml-auto xl:h-7 xl:w-7"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      {/* Selected day agenda with smooth crossfade when switching days */}
      {(() => {
        const selectedInfo = formatDayHeader(selectedDate);
        const selectedTasks = tasks.filter((t) => t.date === selectedDate);
        return (
          <section
            key={selectedDate}
            aria-label={`Tasks for ${selectedInfo.weekday} ${selectedInfo.month} ${selectedInfo.dayNum}`}
            className="dashboard-view-enter mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-5 py-4 backdrop-blur-md"
          >
            <div className="min-w-0">
              <p className="text-xs text-[var(--ink-muted)]">
                {selectedDate === todayKey ? 'Today’s focus plan' : 'Selected day'}
              </p>
              <h2 className="mt-0.5 text-base font-medium text-[var(--ink-primary)]">
                {selectedInfo.weekday}, {selectedInfo.month} {selectedInfo.dayNum}
                <span className="ml-2 font-mono text-xs font-normal text-[var(--ink-muted)] tabular-nums">
                  {selectedTasks.length} task{selectedTasks.length === 1 ? '' : 's'}
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openNewTaskForm(selectedDate)}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Schedule on {selectedInfo.month} {selectedInfo.dayNum}
            </button>
          </section>
        );
      })()}

      {/* Upcoming list */}
      <section aria-label="Upcoming tasks" className="mt-10 border-t border-[var(--border-subtle)] pt-8">
        <h2 className="mb-4 text-sm font-medium text-[var(--ink-primary)]">Upcoming</h2>
        {upcomingTasks.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            No upcoming tasks scheduled. Add one to link it directly to your focus timer.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {upcomingTasks.map((task) => (
              <li
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[var(--ink-primary)]">{task.title}</span>
                  <span className="ml-2 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                    {task.subject ? `${task.subject} · ` : ''}
                    {task.date} at {task.time} ({task.durationMinutes}m)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    loadTaskIntoFocus(task);
                    navigate('/app');
                  }}
                  className={buttonClasses({
                    variant: 'secondary',
                    size: 'sm',
                    className: 'min-h-11 lg:min-h-9',
                  })}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Focus on this
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

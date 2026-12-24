import { useState } from 'react';
import { Bell, Plus } from 'lucide-react';
import { SAMPLE_SCHEDULE_BLOCKS, SAMPLE_WEEK_DAYS } from '@/modules/landing/data';
import { cn } from '@/shared/utils/cn';
import { MiniDashboardNav } from './feature-visuals/MiniDashboardNav';

export function SchedulePreview() {
  const [selectedDayKey, setSelectedDayKey] = useState<string>('tue');

  const selectedDay =
    SAMPLE_WEEK_DAYS.find((d) => d.key === selectedDayKey) ?? SAMPLE_WEEK_DAYS[1]!;
  const selectedTasks = SAMPLE_SCHEDULE_BLOCKS.filter((b) => b.day === selectedDayKey);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-[var(--ink-primary)]">Schedule</p>
          <p className="text-[11px] text-[var(--ink-muted)]">Dec 21–27 · Stored locally in your browser</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--ink-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-control-dark)]">
          <Plus className="h-3 w-3" aria-hidden="true" />
          Add task
        </span>
      </div>

      {/* Real 7-day Monday–Sunday calendar — ONLY selected day is highlighted */}
      <div
        role="group"
        aria-label="Preview weekly calendar days"
        className="grid grid-cols-4 gap-2 sm:grid-cols-7"
      >
        {SAMPLE_WEEK_DAYS.map((day) => {
          const isSelected = day.key === selectedDayKey;
          const dayBlocks = SAMPLE_SCHEDULE_BLOCKS.filter((b) => b.day === day.key);
          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedDayKey(day.key)}
              className={cn(
                'flex min-h-[104px] flex-col rounded-xl border p-2 text-left transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-calm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]',
                isSelected
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-active)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-well)] hover:border-[var(--border-strong)]',
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-1 border-b border-[var(--border-subtle)] pb-1">
                <div className="flex items-baseline gap-1">
                  <span
                    className={cn(
                      'text-[10px] font-medium',
                      isSelected ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]',
                    )}
                  >
                    {day.weekday}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-xs font-medium tabular-nums',
                      isSelected || day.isToday ? 'text-[var(--accent-teal)]' : 'text-[var(--ink-primary)]',
                    )}
                  >
                    {day.dayNum}
                  </span>
                </div>
                {day.isToday ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--accent-teal)]"
                    aria-hidden="true"
                  />
                ) : null}
              </div>

              <div className="space-y-1">
                {dayBlocks.slice(0, 2).map((block) => (
                  <div
                    key={`${block.day}-${block.time}`}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-1.5 py-1"
                  >
                    <p className="truncate text-[10px] font-medium text-[var(--ink-primary)]">
                      {block.subject}
                    </p>
                    <p className="font-mono text-[9px] text-[var(--ink-muted)] tabular-nums">
                      {block.time}
                    </p>
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected day bar mirroring real ScheduleView */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium text-[var(--ink-muted)]">Selected day</p>
          <p className="text-xs font-medium text-[var(--ink-primary)]">
            {selectedDay.fullLabel}{' '}
            <span className="ml-1 font-mono text-[11px] font-normal text-[var(--ink-muted)]">
              {selectedTasks.length} task{selectedTasks.length === 1 ? '' : 's'}
            </span>
          </p>
          {selectedTasks.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {selectedTasks.map((t) => (
                <span
                  key={`${t.day}-${t.time}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--ink-secondary)]"
                >
                  <span className="font-medium text-[var(--ink-primary)]">{t.subject}</span>
                  <span>· {t.task}</span>
                  {t.reminder ? (
                    <Bell className="h-2.5 w-2.5 text-[var(--accent-teal)]" aria-hidden="true" />
                  ) : null}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <span className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)]">
          + Schedule on {selectedDay.weekday} {selectedDay.dayNum}
        </span>
      </div>

      <MiniDashboardNav active="schedule" className="border-t border-[var(--border-subtle)] pt-3" />
    </div>
  );
}

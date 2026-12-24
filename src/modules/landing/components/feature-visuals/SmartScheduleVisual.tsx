import { useState } from 'react';
import { Bell, Calendar, Plus } from 'lucide-react';
import { SAMPLE_SCHEDULE_BLOCKS, SAMPLE_WEEK_DAYS } from '@/modules/landing/data';
import { cn } from '@/shared/utils/cn';

export function SmartScheduleVisual() {
  const [selectedKey, setSelectedKey] = useState<string>('wed');

  const selectedDay = SAMPLE_WEEK_DAYS.find((d) => d.key === selectedKey) ?? SAMPLE_WEEK_DAYS[2]!;
  const dayTasks = SAMPLE_SCHEDULE_BLOCKS.filter((b) => b.day === selectedKey);

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
          <span className="text-xs font-medium text-[var(--ink-primary)]">
            Dec 21–27 · Local week plan
          </span>
        </div>
        <span className="font-mono text-[10px] text-[var(--ink-muted)]">Reminders on by default</span>
      </div>

      {/* Clickable 7-day strip mirroring ScheduleView */}
      <div
        role="group"
        aria-label="Sample week days"
        className="grid grid-cols-4 gap-1.5 sm:grid-cols-7"
      >
        {SAMPLE_WEEK_DAYS.map((day) => {
          const isSelected = day.key === selectedKey;
          const count = SAMPLE_SCHEDULE_BLOCKS.filter((b) => b.day === day.key).length;
          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedKey(day.key)}
              className={cn(
                'flex flex-col items-start rounded-xl border p-2 text-left transition-[background-color,border-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]',
                isSelected
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-active)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-well)] hover:border-[var(--border-strong)]',
              )}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-[10px] text-[var(--ink-secondary)]">{day.weekday}</span>
                {day.isToday ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--accent-teal)]"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
              <span
                className={cn(
                  'mt-0.5 font-mono text-sm font-medium tabular-nums',
                  isSelected || day.isToday ? 'text-[var(--accent-teal)]' : 'text-[var(--ink-primary)]',
                )}
              >
                {day.dayNum}
              </span>
              <span className="mt-2 font-mono text-[9px] text-[var(--ink-muted)]">
                {count > 0 ? `${count} task${count === 1 ? '' : 's'}` : 'Open'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected day bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] px-3.5 py-2.5">
        <div>
          <p className="text-[10px] text-[var(--ink-muted)]">Selected day</p>
          <p className="text-xs font-medium text-[var(--ink-primary)]">
            {selectedDay.fullLabel}{' '}
            <span className="font-mono text-[10px] font-normal text-[var(--ink-muted)]">
              {dayTasks.length} task{dayTasks.length === 1 ? '' : 's'}
            </span>
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] text-[var(--ink-secondary)]">
          <Plus className="h-2.5 w-2.5" aria-hidden="true" />
          Schedule on {selectedDay.dayNum}
        </span>
      </div>

      <div className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
        {(dayTasks.length > 0 ? dayTasks : SAMPLE_SCHEDULE_BLOCKS.slice(0, 3)).map((block) => (
          <div
            key={`${block.day}-${block.time}`}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {block.subject} <span className="font-normal text-[var(--ink-muted)]">· {block.task}</span>
              </p>
              <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                {block.day.charAt(0).toUpperCase() + block.day.slice(1)} {block.dateNum} · {block.time} · {block.duration}
              </p>
            </div>
            {block.reminder ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--accent-teal)]">
                <Bell className="h-2.5 w-2.5" aria-hidden="true" />
                In-app reminder
              </span>
            ) : (
              <span className="font-mono text-[10px] text-[var(--ink-muted)]">Quiet</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

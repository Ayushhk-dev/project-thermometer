import { Bell, X } from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import { cn } from '@/shared/utils/cn';

export function ReminderBanner() {
  const { activeReminder, dismissReminder, toast, dismissToast } = useStudyStore();

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex flex-col items-center gap-2 px-4 sm:top-4 lg:left-auto lg:right-6 lg:w-auto lg:items-end lg:px-0">
      {activeReminder ? (
        <div
          role="alert"
          className="pointer-events-auto flex w-full max-w-md items-start justify-between gap-2 rounded-xl border border-[var(--border-teal)] bg-[var(--bg-elevated)] px-4 py-3 shadow-lg"
        >
          <div className="flex items-start gap-2.5">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                Upcoming: {activeReminder.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {activeReminder.subject ? `${activeReminder.subject} · ` : ''}
                {activeReminder.time}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissReminder}
            aria-label="Dismiss reminder"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:h-8 lg:w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div role="status" aria-live="polite" aria-atomic="true">
        {toast ? (
          <div
            className={cn(
              'pointer-events-auto flex items-center gap-2 rounded-lg border py-1 pr-1 pl-4 text-xs font-medium shadow-lg lg:py-2 lg:pr-2.5',
              toast.tone === 'success'
                ? 'border-[var(--border-teal)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]'
                : toast.tone === 'warning'
                  ? 'border-[var(--accent-brass)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]',
            )}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)] lg:h-7 lg:w-7"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

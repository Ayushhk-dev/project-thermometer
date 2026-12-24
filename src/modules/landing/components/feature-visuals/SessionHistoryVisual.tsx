import { Pencil, Trash2 } from 'lucide-react';
import { SAMPLE_HISTORY } from '@/modules/landing/data';
import { cn } from '@/shared/utils/cn';

export function SessionHistoryVisual() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-well)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-3.5">
        <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
          Session history · Sample log
        </span>
        <div className="flex items-center gap-2 text-[10px] text-[var(--ink-muted)]">
          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5">
            All dates
          </span>
          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5">
            All subjects
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] text-[11px] text-[var(--ink-muted)]">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Subject</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Task</th>
              <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">Start</th>
              <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">End</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Duration</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {SAMPLE_HISTORY.map((entry) => (
              <tr key={entry.id} className="bg-[var(--bg-surface)]">
                <td className="px-4 py-3 font-medium text-[var(--ink-primary)] whitespace-nowrap">
                  {entry.subject}
                </td>
                <td className="px-3 py-3 text-[var(--ink-secondary)]">
                  {entry.task}
                </td>
                <td className="hidden px-3 py-3 font-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap sm:table-cell">
                  {entry.start}
                </td>
                <td className="hidden px-3 py-3 font-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap md:table-cell">
                  {entry.end}
                </td>
                <td className="px-3 py-3 text-right font-mono text-[11px] text-[var(--ink-secondary)] tabular-nums">
                  {entry.duration}
                </td>
                <td className="px-3 py-3">
                  <span
                    className={cn(
                      'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium',
                      entry.status === 'Completed'
                        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--ink-muted)]',
                    )}
                  >
                    {entry.status}
                  </span>
                </td>
                <td className="px-3 py-3 text-right" aria-hidden="true">
                  <span className="inline-flex items-center gap-1.5 text-[var(--ink-muted)]">
                    <Pencil className="h-3 w-3" />
                    <Trash2 className="h-3 w-3" />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

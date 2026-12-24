import {
  Bell,
  Check,
  Clock,
  DatabaseBackup,
  Maximize2,
  Palette,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { cn } from '@/shared/utils/cn';

const PANEL_TABS = [
  { label: 'General', icon: SlidersHorizontal, active: false },
  { label: 'Pomodoro', icon: Clock, active: true },
  { label: 'Appearance & Themes', icon: Palette, active: false },
  { label: 'Data & Privacy', icon: DatabaseBackup, active: false },
  { label: 'Notifications', icon: Bell, active: false },
  { label: 'Sound & Audio', icon: Volume2, active: false },
  { label: 'Focus Behaviour', icon: Maximize2, active: false },
] as const;

const SETTINGS_ROWS = [
  { label: 'Focus duration', value: '50 min' },
  { label: 'Short / long break', value: '10 / 20 min' },
  { label: 'Start / stop cue', value: 'Mechanical clock' },
  { label: 'Storage', value: 'Local IndexedDB' },
] as const;

export function CustomizationVisual() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-well)]">
      <div className="grid grid-cols-1 sm:grid-cols-12">
        {/* Mini left category rail mirroring real SettingsPanel */}
        <div
          aria-hidden="true"
          className="flex gap-1 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-void)]/55 p-2.5 sm:col-span-5 sm:flex-col sm:border-r sm:border-b-0"
        >
          <span className="hidden px-2 pb-1.5 text-xs font-medium text-[var(--ink-primary)] sm:block">
            Settings
          </span>
          {PANEL_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <span
                key={tab.label}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-medium whitespace-nowrap',
                  tab.active
                    ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)]',
                )}
              >
                <Icon
                  className={cn('h-3 w-3 shrink-0', tab.active ? 'text-[var(--accent-teal)]' : '')}
                />
                {tab.label}
              </span>
            );
          })}
        </div>

        {/* Right controls summary */}
        <div className="p-4 sm:col-span-7 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--ink-primary)]">Pomodoro</span>
            <span className="font-mono text-[10px] text-[var(--ink-muted)]">Non-blocking panel</span>
          </div>

          <dl className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
            {SETTINGS_ROWS.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-xs text-[var(--ink-secondary)]">{row.label}</dt>
                <dd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-primary)]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-3.5 flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
            <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" aria-hidden="true" />
            <span>Sample defaults — timer keeps running behind Settings</span>
          </div>
        </div>
      </div>
    </div>
  );
}

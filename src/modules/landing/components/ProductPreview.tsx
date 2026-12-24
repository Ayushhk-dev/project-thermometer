import { useRef, useState } from 'react';
import { BarChart3, CalendarDays, Timer } from 'lucide-react';
import { SITE_CONFIG } from '@/shared/constants/site';
import { cn } from '@/shared/utils/cn';
import { FocusPreview } from './FocusPreview';
import { SchedulePreview } from './SchedulePreview';
import { AnalyticsPreview } from './AnalyticsPreview';

const TABS = [
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'schedule', label: 'Schedule', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
] as const;

type PreviewTabId = (typeof TABS)[number]['id'];

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTabId>('focus');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIdx = 0;
    if (event.key === 'End') nextIdx = TABS.length - 1;

    if (nextIdx !== null) {
      event.preventDefault();
      const target = TABS[nextIdx];
      if (target) {
        setActiveTab(target.id);
        tabRefs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-preview-shell)] shadow-[0_32px_80px_-24px_rgba(0,0,0,0.85)] backdrop-blur-md">
      {/* Native instrument header + accessible tab switcher (no fake OS traffic lights) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span
            className="h-4 w-0.5 rounded-full bg-[var(--accent-teal)]"
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-[var(--ink-secondary)]">
            {SITE_CONFIG.name} interface preview
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Product preview areas"
          className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-void)] p-1"
        >
          {TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`preview-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`preview-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-200 active:scale-[0.98]',
                  selected
                    ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview surface */}
      <div className="p-5 sm:p-8">
        <div
          role="tabpanel"
          id={`preview-panel-${activeTab}`}
          aria-labelledby={`preview-tab-${activeTab}`}
          tabIndex={0}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-teal)]"
        >
          {activeTab === 'focus' ? <FocusPreview /> : null}
          {activeTab === 'schedule' ? <SchedulePreview /> : null}
          {activeTab === 'analytics' ? <AnalyticsPreview /> : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-preview-footer)] px-5 py-2.5 text-[11px] text-[var(--ink-muted)] sm:px-6">
        <span>Interactive preview reflecting the live {SITE_CONFIG.name} workspace at /app.</span>
        <span>Representative sample data</span>
      </div>
    </div>
  );
}

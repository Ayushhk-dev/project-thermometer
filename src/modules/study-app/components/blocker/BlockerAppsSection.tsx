import { useMemo, useState } from 'react';
import {
  AppWindow,
  FolderOpen,
  Gamepad2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Tv,
  Video,
} from 'lucide-react';
import {
  BLOCKER_CATEGORY_LABELS,
  RECOMMENDED_DISTRACTION_TEMPLATES,
  canSelectWindowsApp,
  type BlockerCategory,
  type BlockerPlatform,
  type IBlockerAppTarget,
  type IBlockerDiscoveredApp,
} from '../../engine/blockerPolicy';
import { buttonClasses } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

export interface IBlockerAppsSectionProps {
  platform: BlockerPlatform;
  selectedApps: IBlockerAppTarget[];
  discoveredApps: IBlockerDiscoveredApp[];
  scanning: boolean;
  onScanApps: () => void;
  onPickExecutable: () => void;
  onToggleAddApp: (app: IBlockerDiscoveredApp) => void;
  onToggleAppEnabled: (appId: string) => void;
  onRemoveApp: (appId: string) => void;
}

function CategoryIcon({ category }: { category: BlockerCategory }) {
  switch (category) {
    case 'social':
      return <MessageSquare className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />;
    case 'games':
      return <Gamepad2 className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />;
    case 'video':
      return <Video className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />;
    case 'entertainment':
      return <Tv className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />;
    default:
      return <AppWindow className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />;
  }
}

function AppIcon({
  name,
  category,
  iconDataUrl,
}: {
  name: string;
  category: BlockerCategory;
  iconDataUrl?: string;
}) {
  if (iconDataUrl) {
    return (
      <img
        src={iconDataUrl}
        alt={`${name} icon`}
        width={32}
        height={32}
        className="h-8 w-8 shrink-0 rounded-lg object-contain"
        loading="lazy"
      />
    );
  }
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]">
      <CategoryIcon category={category} />
    </span>
  );
}

export function BlockerAppsSection({
  platform,
  selectedApps,
  discoveredApps,
  scanning,
  onScanApps,
  onPickExecutable,
  onToggleAddApp,
  onToggleAppEnabled,
  onRemoveApp,
}: IBlockerAppsSectionProps) {
  const [showAllApps, setShowAllApps] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<BlockerCategory | 'all'>('all');

  const selectedIds = useMemo(
    () => new Set(selectedApps.map((a) => `${a.platform}:${a.identifier.toLowerCase()}`)),
    [selectedApps],
  );

  // Merge real iconDataUrl from latest scan into already-saved selected apps when available.
  const iconByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const app of discoveredApps) {
      if (app.iconDataUrl) {
        map.set(`${app.platform}:${app.identifier.toLowerCase()}`, app.iconDataUrl);
      }
    }
    return map;
  }, [discoveredApps]);

  // Merge discovered recommended apps with curated templates so suggestions are always clear.
  const recommendedList = useMemo<IBlockerDiscoveredApp[]>(() => {
    const matched = discoveredApps.filter((a) => a.isRecommended);
    if (matched.length > 0) return matched;
    if (platform === 'web') return [];
    return RECOMMENDED_DISTRACTION_TEMPLATES.filter((t) =>
      platform === 'android' ? t.androidPackages.length > 0 : t.windowsNames.length > 0,
    ).map((t) => ({
      platform: platform === 'android' ? 'android' : platform === 'linux' ? 'linux' : 'windows',
      name: t.name,
      identifier:
        platform === 'android'
          ? (t.androidPackages[0] ?? t.name.toLowerCase())
          : (t.windowsNames[0] ?? t.name.toLowerCase()),
      processName: platform === 'android' ? undefined : t.windowsNames[0],
      packageName: platform === 'android' ? t.androidPackages[0] : undefined,
      category: t.category,
      isRecommended: true,
    }));
  }, [discoveredApps, platform]);

  const otherApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return discoveredApps.filter((app) => {
      if (categoryFilter !== 'all' && app.category !== categoryFilter) return false;
      if (q && !app.name.toLowerCase().includes(q) && !app.identifier.toLowerCase().includes(q)) {
        return false;
      }
      if (platform === 'windows' && !canSelectWindowsApp(app.processName ?? app.identifier)) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, discoveredApps, platform, search]);

  return (
    <div className="space-y-8">
      {/* Selected applications */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-[var(--ink-primary)]">
              Selected applications
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Nothing is blocked until you explicitly select and enable it.
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {selectedApps.filter((a) => a.enabled).length} enabled / {selectedApps.length} selected
          </span>
        </div>

        {selectedApps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-well)]/60 px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
            No applications selected yet. Choose from the recommendations below or pick an installed app.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {selectedApps.map((app) => {
              const liveIcon = app.iconDataUrl ?? iconByKey.get(`${app.platform}:${app.identifier.toLowerCase()}`);
              return (
              <div key={app.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <AppIcon name={app.name} category={app.category} iconDataUrl={liveIcon} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--ink-primary)]">{app.name}</p>
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      {BLOCKER_CATEGORY_LABELS[app.category]}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={app.enabled}
                    onClick={() => onToggleAppEnabled(app.id)}
                    className={cn(
                      'h-7 rounded-md border px-2.5 text-xs font-medium transition-colors',
                      app.enabled
                        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-muted)]',
                    )}
                  >
                    {app.enabled ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveApp(app.id)}
                    aria-label={`Remove ${app.name}`}
                    className="rounded-md p-1.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommended distraction apps */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-[var(--ink-primary)]">
              Recommended applications
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Suggestions only. Select the ones that distract you most.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onScanApps}
              disabled={scanning}
              className={buttonClasses({ variant: 'secondary', size: 'sm' })}
            >
              <RefreshCw className={cn('h-3.5 w-3.5', scanning && 'animate-spin')} aria-hidden="true" />
              {scanning ? 'Scanning' : 'Scan installed'}
            </button>
            {platform === 'windows' ? (
              <button
                type="button"
                onClick={onPickExecutable}
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Browse .exe
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedList.map((app) => {
            const added = selectedIds.has(`${app.platform}:${app.identifier.toLowerCase()}`);
            return (
              <button
                key={`${app.platform}:${app.identifier}`}
                type="button"
                onClick={() => onToggleAddApp(app)}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                  added
                    ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]',
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <AppIcon name={app.name} category={app.category} iconDataUrl={app.iconDataUrl} />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-[var(--ink-primary)]">
                      {app.name}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--ink-muted)]">
                      {BLOCKER_CATEGORY_LABELS[app.category]}
                    </span>
                  </span>
                </span>
                <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                  {added ? 'Added' : 'Add'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Choose another application / Other applications */}
      <section className="space-y-3 border-t border-[var(--border-subtle)] pt-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-[var(--ink-primary)]">
            {platform === 'android' ? 'Other applications' : 'Choose another application'}
          </h2>
          <button
            type="button"
            onClick={() => {
              setShowAllApps((prev) => !prev);
              if (!showAllApps && discoveredApps.length === 0) onScanApps();
            }}
            className={buttonClasses({ variant: 'secondary', size: 'sm' })}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showAllApps ? 'Hide list' : 'Show installed apps'}
          </button>
        </div>

        {showAllApps ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <label className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search installed applications"
                  className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] pr-3 pl-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                />
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as BlockerCategory | 'all')}
                aria-label="Filter by category"
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 text-xs text-[var(--ink-primary)]"
              >
                <option value="all">All categories</option>
                {Object.entries(BLOCKER_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {otherApps.length === 0 ? (
              <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/60 px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
                {scanning
                  ? 'Scanning installed applications...'
                  : 'No matching applications found. Try scanning installed apps or browsing manually for an executable.'}
              </p>
            ) : (
              <div className="max-h-80 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {otherApps.map((app) => {
                  const added = selectedIds.has(`${app.platform}:${app.identifier.toLowerCase()}`);
                  return (
                    <div
                      key={`${app.platform}:${app.identifier}`}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <AppIcon name={app.name} category={app.category} iconDataUrl={app.iconDataUrl} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                            {app.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--ink-muted)]">
                            {BLOCKER_CATEGORY_LABELS[app.category]}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleAddApp(app)}
                        className={cn(
                          'h-7 shrink-0 rounded-md border px-2.5 text-xs font-medium transition-colors',
                          added
                            ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                            : 'border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                        )}
                      >
                        {added ? 'Added' : 'Select'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}

import { Check } from 'lucide-react';
import { THEMES } from '../themes/themes';
import { useStudyStore } from '../hooks/useStudyStore';
import { cn } from '@/shared/utils/cn';

export function ThemesView() {
  const { settings, setTheme } = useStudyStore();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col px-5 pt-8 pb-28 lg:pt-10 lg:pb-24">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
          Themes
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Calm dark palettes driven by shared design tokens. Changes apply immediately inside the study dashboard and are saved locally.
        </p>
      </header>

      <div
        role="group"
        aria-label="Dashboard themes"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {THEMES.map((theme) => {
          const active = settings.themeId === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => setTheme(theme.id)}
              aria-pressed={active}
              className={cn(
                'flex flex-col overflow-hidden rounded-2xl border text-left transition-colors duration-200',
                active
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]',
              )}
            >
              {/* Live miniature palette preview */}
              <div
                style={{ backgroundColor: theme.previewVoid }}
                className="flex h-28 items-center justify-between border-b border-[var(--border-subtle)] px-5"
                aria-hidden="true"
              >
                <div className="flex flex-col gap-1.5">
                  <span
                    style={{ color: theme.previewInk }}
                    className="font-mono text-2xl font-medium tracking-[-0.04em]"
                  >
                    50:00
                  </span>
                  <span
                    style={{ backgroundColor: theme.previewAccent }}
                    className="h-1 w-14 rounded-full"
                  />
                </div>

                <div
                  style={{ backgroundColor: theme.previewSurface }}
                  className="flex gap-1.5 rounded-lg border border-[rgba(255,255,255,0.08)] p-2"
                >
                  <span
                    style={{ backgroundColor: theme.previewVoid }}
                    className="h-6 w-6 rounded-md border border-[rgba(255,255,255,0.10)]"
                  />
                  <span
                    style={{ backgroundColor: theme.previewAccent }}
                    className="h-6 w-6 rounded-md"
                  />
                  <span
                    style={{ backgroundColor: theme.previewInk }}
                    className="h-6 w-6 rounded-md"
                  />
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-medium text-[var(--ink-primary)]">
                    {theme.name}
                  </span>
                  {active ? (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-teal)] text-[var(--ink-control-dark)]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-xs leading-5 text-[var(--ink-secondary)]">
                  {theme.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

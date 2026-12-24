import { useState } from 'react';
import { THEMES } from '@/modules/study-app/themes/themes';
import type { ThemeId } from '@/modules/study-app/types/domain';
import { cn } from '@/shared/utils/cn';
import { MiniDashboardNav } from './MiniDashboardNav';

const TICK_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);
const CARDINAL_ANGLES = [0, 90, 180, 270] as const;

export function AtmosphericThemesVisual() {
  const [selectedId, setSelectedId] = useState<ThemeId>('abyss');
  const activeTheme = THEMES.find((t) => t.id === selectedId) ?? THEMES[0]!;
  const r = 46;
  const c = 2 * Math.PI * r;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-4 sm:p-5">
      {/* Live miniature dashboard preview driven by real THEMES tokens */}
      <div
        style={{ backgroundColor: activeTheme.previewVoid }}
        className="relative flex min-h-[218px] flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-strong)] p-4 transition-colors duration-300"
      >
        {activeTheme.previewImage ? (
          <img
            src={activeTheme.previewImage}
            alt=""
            className={cn(
              'pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300',
              activeTheme.id === 'ember' ? 'opacity-28' : 'opacity-45',
            )}
          />
        ) : null}

        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(ellipse 80% 70% at 50% 25%, ${activeTheme.previewSecondaryGlow}, transparent 74%)`,
          }}
          className="pointer-events-none absolute inset-0 transition-all duration-300"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            style={{ color: activeTheme.previewMuted }}
            className="text-[10px] font-medium tracking-[0.06em] uppercase"
          >
            {activeTheme.atmosphere}
          </span>
          <span
            style={{
              backgroundColor: activeTheme.previewAccentSoft,
              color: activeTheme.previewAccent,
            }}
            className="rounded-full px-2 py-0.5 font-mono text-[10px]"
          >
            {activeTheme.dialVariant} dial
          </span>
        </div>

        <div className="relative z-10 my-3 flex flex-col items-center">
          <div className="relative flex h-28 w-28 items-center justify-center">
            <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
              {activeTheme.dialVariant === 'ticks' ? (
                <g opacity="0.6">
                  {TICK_ANGLES.map((deg) => {
                    const isMajor = deg % 90 === 0;
                    const rad = (deg * Math.PI) / 180;
                    const inner = r + (isMajor ? 5 : 6.5);
                    const outer = r + (isMajor ? 11 : 9);
                    return (
                      <line
                        key={deg}
                        x1={64 + inner * Math.cos(rad)}
                        y1={64 + inner * Math.sin(rad)}
                        x2={64 + outer * Math.cos(rad)}
                        y2={64 + outer * Math.sin(rad)}
                        stroke={isMajor ? activeTheme.previewAccent : activeTheme.previewMuted}
                        strokeWidth={isMajor ? 1.4 : 0.9}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              ) : null}

              {activeTheme.dialVariant === 'halo' ? (
                <circle
                  cx="64"
                  cy="64"
                  r={r + 9}
                  fill="none"
                  stroke={activeTheme.previewMuted}
                  strokeOpacity="0.45"
                  strokeWidth="1"
                  strokeDasharray="2 5"
                />
              ) : null}

              {activeTheme.dialVariant === 'notched' ? (
                <g>
                  <circle
                    cx="64"
                    cy="64"
                    r={r + 8}
                    fill="none"
                    stroke={activeTheme.previewMuted}
                    strokeOpacity="0.3"
                    strokeWidth="1"
                  />
                  {CARDINAL_ANGLES.map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    return (
                      <line
                        key={deg}
                        x1={64 + (r - 4) * Math.cos(rad)}
                        y1={64 + (r - 4) * Math.sin(rad)}
                        x2={64 + (r + 11) * Math.cos(rad)}
                        y2={64 + (r + 11) * Math.sin(rad)}
                        stroke={activeTheme.previewAccent}
                        strokeWidth="1.5"
                      />
                    );
                  })}
                </g>
              ) : null}

              <circle cx="64" cy="64" r={r - 4} fill={activeTheme.previewSurface} />
              <circle
                cx="64"
                cy="64"
                r={r}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="3"
              />
              <circle
                cx="64"
                cy="64"
                r={r}
                fill="none"
                stroke={activeTheme.previewAccent}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * 0.34}
              />
            </svg>

            <span
              style={{ color: activeTheme.previewInk }}
              className="absolute font-mono text-xl font-medium tracking-[-0.03em] tabular-nums"
            >
              50:00
            </span>
          </div>
        </div>

        <MiniDashboardNav
          active="focus"
          accentColor={activeTheme.previewAccent}
          surfaceColor={activeTheme.previewSurface}
          borderColor="rgba(255,255,255,0.10)"
          mutedColor={activeTheme.previewMuted}
          className="relative z-10 pt-0"
        />
      </div>

      {/* Real 4-theme switcher */}
      <div
        role="group"
        aria-label="Preview dashboard theme"
        className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {THEMES.map((theme) => {
          const active = theme.id === selectedId;
          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(theme.id)}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors',
                active
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
              )}
            >
              <span
                style={{ backgroundColor: theme.previewAccent }}
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                aria-hidden="true"
              />
              <span className="truncate">{theme.name}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-[var(--ink-muted)]">
        {activeTheme.description}
      </p>
    </div>
  );
}

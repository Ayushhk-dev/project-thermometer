import { useState } from 'react';
import { CheckCircle2, Shield } from 'lucide-react';
import type { BlockerPlatform, IBlockerPermissionEntry } from '../../engine/blockerPolicy';
import { buttonClasses } from '@/shared/ui';

export interface IBlockerPermissionIntroProps {
  platform: Exclude<BlockerPlatform, 'web'>;
  permissions: IBlockerPermissionEntry[];
  onRequest: (id: IBlockerPermissionEntry['id']) => void;
  onRefresh: () => void;
  onComplete: () => void;
}

/**
 * One-time animated permission introduction shown strictly on the first visit
 * to Distraction Blocker on Android or Windows desktop (never on Web, never
 * inside Android's general app tutorial). Disappears permanently once completed
 * or skipped.
 */
export function BlockerPermissionIntro({
  platform,
  permissions,
  onRequest,
  onRefresh,
  onComplete,
}: IBlockerPermissionIntroProps) {
  const [step, setStep] = useState<'intro' | 'permissions'>('intro');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Distraction Blocker permission introduction"
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[var(--overlay-scrim)] p-4 backdrop-blur-md"
    >
      <div className="dashboard-overlay-enter w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-6 shadow-[var(--shadow-panel)]">
        {step === 'intro' ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] motion-safe:animate-pulse">
                <Shield className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-medium tracking-[-0.02em] text-[var(--ink-primary)]">
                  Set up Distraction Blocker
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  {platform === 'android'
                    ? 'Android native protection setup'
                    : platform === 'linux'
                      ? 'Linux desktop setup (X11 / Wayland)'
                      : 'Windows desktop setup'}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {platform === 'android'
                ? 'Thermometer needs a few Android permissions to detect when a selected app opens and pause it gently. Everything stays strictly on your phone — no screenshots, keystrokes, or browsing history.'
                : platform === 'linux'
                  ? 'On Linux, Distraction Blocker detects your X11 or Wayland session automatically with zero root privileges. X11 uses EWMH active-window detection; Wayland restricts global window observation and reports limitations honestly.'
                  : 'On Windows, Distraction Blocker uses standard user-level active window detection — no administrator rights required. You can optionally enable Start with Windows if you want protection after signing in.'}
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onComplete}
                className={buttonClasses({ variant: 'secondary', size: 'md', className: 'flex-1' })}
              >
                Skip for now
              </button>
              <button
                type="button"
                onClick={() => setStep('permissions')}
                className={buttonClasses({ variant: 'primary', size: 'md', className: 'flex-1' })}
              >
                Review setup
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-medium text-[var(--ink-primary)]">
                {platform === 'android'
                  ? 'Android permissions'
                  : platform === 'linux'
                    ? 'Linux capabilities'
                    : 'Windows capabilities'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Optional items can be skipped anytime. Skipping Usage Access or Overlay limits automatic blocking.
              </p>
            </div>

            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {permissions.map((perm) => {
                const granted = perm.status === 'granted';
                return (
                  <div
                    key={perm.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium text-[var(--ink-primary)]">
                          {perm.title}
                        </p>
                        {perm.optional ? (
                          <span className="text-[10px] text-[var(--ink-muted)]">(optional)</span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                        {perm.description}
                      </p>
                    </div>
                    {granted ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]"
                        aria-label="Granted"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onRequest(perm.id);
                          window.setTimeout(onRefresh, 600);
                        }}
                        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                      >
                        Allow
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onRefresh}
                className={buttonClasses({ variant: 'secondary', size: 'sm' })}
              >
                Recheck
              </button>
              <button
                type="button"
                onClick={onComplete}
                className={buttonClasses({ variant: 'primary', size: 'sm', className: 'flex-1' })}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

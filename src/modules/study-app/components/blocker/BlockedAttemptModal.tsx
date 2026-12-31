import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Lock,
  Play,
  ShieldOff,
  X,
} from 'lucide-react';
import {
  WAIT_DELAY_STOPS,
  formatWaitDelayLabel,
  snapWaitDelayToStop,
  type IBlockEvaluationResult,
  type IBlockerAppTarget,
} from '../../engine/blockerPolicy';
import { buttonClasses } from '@/shared/ui';

export interface IBlockedAttemptModalProps {
  open: boolean;
  app: IBlockerAppTarget | null;
  evaluation: IBlockEvaluationResult | null;
  defaultDelayMinutes: number;
  onStartWait: (delayMinutes: number) => void;
  onConfirmOverride: () => void;
  onOpenApp: () => void;
  onDismiss: () => void;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BlockedAttemptModal({
  open,
  app,
  evaluation,
  defaultDelayMinutes,
  onStartWait,
  onConfirmOverride,
  onOpenApp,
  onDismiss,
}: IBlockedAttemptModalProps) {
  const [stopIndex, setStopIndex] = useState<number>(() => {
    const snapped = snapWaitDelayToStop(defaultDelayMinutes);
    return Math.max(0, WAIT_DELAY_STOPS.indexOf(snapped));
  });
  const [confirmingOverride, setConfirmingOverride] = useState(false);

  useEffect(() => {
    const snapped = snapWaitDelayToStop(defaultDelayMinutes);
    setStopIndex(Math.max(0, WAIT_DELAY_STOPS.indexOf(snapped)));
  }, [defaultDelayMinutes, open]);

  if (!open || !app || !evaluation) return null;

  const selectedDelay = WAIT_DELAY_STOPS[stopIndex] ?? 0;
  const selectedLabel = formatWaitDelayLabel(selectedDelay);
  const isWaiting = evaluation.outcome === 'waiting';
  const isLocked = evaluation.outcome === 'locked';
  const isEligible = evaluation.outcome === 'eligible_to_open';

  const statusText = isEligible
    ? 'Protection ended — you can open this application now'
    : isWaiting
      ? 'Waiting period active'
      : evaluation.reason === 'both_active'
        ? 'Focus Lock and schedule are both active'
        : evaluation.reason === 'focus_active'
          ? 'Focus Lock is active with your running session'
          : 'Active blocking schedule';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Blocked application: ${app.name}`}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[var(--overlay-scrim)] p-4 backdrop-blur-md"
    >
      <div className="dashboard-overlay-enter w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-panel)] p-6 shadow-[var(--shadow-panel)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {app.iconDataUrl ? (
              <img
                src={app.iconDataUrl}
                alt={`${app.name} icon`}
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-xl border border-[var(--border-subtle)] object-contain"
              />
            ) : (
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                {isEligible ? (
                  <Play className="h-4 w-4" aria-hidden="true" />
                ) : isWaiting ? (
                  <Clock className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
            )}
            <div>
              <h2 className="text-base font-medium text-[var(--ink-primary)]">
                Is this a good time to open {app.name}?
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                You selected this application for distraction protection.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close blocking prompt"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Status band */}
        <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] px-4 py-3">
          <p className="text-xs font-medium text-[var(--ink-secondary)]">{statusText}</p>
          {isWaiting ? (
            <p className="mt-2 font-mono text-2xl font-medium text-[var(--ink-primary)] tabular-nums">
              {formatRemaining(evaluation.waitRemainingMs)}
            </p>
          ) : null}
          {!isEligible && evaluation.waitExpired ? (
            <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
              Your waiting period finished, but {evaluation.focusLockActive ? 'your focus session' : 'your scheduled profile'} is still active.
            </p>
          ) : null}
        </div>

        {/* Exact discrete wait-time slider: 0 ("Use now"), 5, 10, 15, 20, 30, 40, 50, 60, 80, 100 */}
        {!isEligible && !isWaiting && !confirmingOverride ? (
          <div className="mt-5 space-y-3">
            <div className="flex items-end justify-between gap-2">
              <label
                htmlFor="blocker-wait-slider"
                className="text-xs text-[var(--ink-secondary)]"
              >
                I will use this application after
              </label>
              <span
                aria-live="polite"
                className="rounded-md border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-2.5 py-0.5 font-mono text-base font-semibold text-[var(--accent-teal)] tabular-nums"
              >
                {selectedLabel}
              </span>
            </div>

            <input
              id="blocker-wait-slider"
              type="range"
              min={0}
              max={WAIT_DELAY_STOPS.length - 1}
              step={1}
              value={stopIndex}
              aria-valuetext={selectedLabel}
              onChange={(e) => setStopIndex(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[var(--bg-well)] accent-[var(--accent-teal)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-teal)]"
            />

            <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)]" aria-hidden="true">
              <span>Use now</span>
              <span>30 min</span>
              <span>100 min</span>
            </div>

            {selectedDelay === 0 ? (
              <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                “Use now” skips the extra waiting delay only. Active focus sessions and schedules remain enforced.
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => onStartWait(selectedDelay)}
              className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
            >
              {selectedDelay === 0 ? 'Check access now' : `Start ${selectedDelay} min wait`}
            </button>
          </div>
        ) : null}

        {/* Eligible to open (never auto-opens) */}
        {isEligible ? (
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenApp}
              className={buttonClasses({ variant: 'primary', size: 'md', className: 'w-full' })}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Open {app.name}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'w-full' })}
            >
              Stay focused
            </button>
          </div>
        ) : null}

        {/* Balanced confirmation override */}
        {(isLocked || isWaiting) && !confirmingOverride ? (
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => setConfirmingOverride(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-transparent py-2 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--border-subtle)] hover:text-[var(--ink-primary)]"
            >
              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
              End current protection anyway
            </button>
          </div>
        ) : null}

        {confirmingOverride ? (
          <div className="mt-5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-well)] p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]" aria-hidden="true" />
              <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <p className="font-medium text-[var(--ink-primary)]">
                  End protection for 15 minutes?
                </p>
                <p className="text-[var(--ink-muted)]">
                  This override is recorded in local blocker analytics and will not mark your focus session as completed.
                </p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmingOverride(false);
                  onConfirmOverride();
                }}
                className={buttonClasses({ variant: 'primary', size: 'sm', className: 'flex-1' })}
              >
                Confirm override
              </button>
              <button
                type="button"
                onClick={() => setConfirmingOverride(false)}
                className={buttonClasses({ variant: 'secondary', size: 'sm', className: 'flex-1' })}
              >
                Keep protection
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

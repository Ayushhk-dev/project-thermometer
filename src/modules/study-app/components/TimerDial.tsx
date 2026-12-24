import { cn } from '@/shared/utils/cn';
import { formatCountdown } from '../engine/timer';
import type { TimerDialVariant } from '../types/domain';

export interface ITimerDialProps {
  remainingMs: number;
  progress: number;
  statusLabel: string;
  tone?: 'focus' | 'break';
  variant?: TimerDialVariant;
  compact?: boolean;
}

const TICK_ANGLES = Array.from({ length: 60 }, (_, i) => i * 6);
const CARDINAL_ANGLES = [0, 90, 180, 270] as const;

export function TimerDial({
  remainingMs,
  progress,
  statusLabel,
  tone = 'focus',
  variant = 'ring',
  compact = false,
}: ITimerDialProps) {
  const size = compact ? 236 : 324;
  const center = size / 2;
  const radius = compact ? 106 : 144;
  const strokeWidth = variant === 'halo' ? (compact ? 2.5 : 3) : compact ? 3.5 : 4;
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.min(1, Math.max(0, progress));
  const dashOffset = circumference * (1 - clampedProgress);

  const strokeColor = tone === 'break' ? 'var(--accent-break)' : 'var(--accent-teal)';
  const countdown = formatCountdown(remainingMs);
  const hasHours = countdown.length > 5;

  return (
    <div
      className={cn(
        'relative flex items-center justify-center select-none',
        compact ? 'h-[236px] w-[236px]' : 'h-[244px] w-[244px] sm:h-[324px] sm:w-[324px]',
      )}
    >
      {/* Subtle luminous halo ring for Aurora & Abyss depth */}
      {variant === 'halo' ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-full opacity-80 blur-2xl"
          style={{
            background:
              tone === 'break'
                ? 'radial-gradient(circle, var(--accent-break-soft) 0%, transparent 70%)'
                : 'radial-gradient(circle, var(--dial-glow) 0%, transparent 68%)',
          }}
        />
      ) : null}

      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-full w-full -rotate-90"
        aria-hidden="true"
      >
        {/* Outer botanical compass ticks for Forest */}
        {variant === 'ticks' ? (
          <g opacity="0.55">
            {TICK_ANGLES.map((deg) => {
              const isMajor = deg % 30 === 0;
              const inner = radius + (isMajor ? 6 : 8);
              const outer = radius + (isMajor ? 14 : 11);
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={center + inner * Math.cos(rad)}
                  y1={center + inner * Math.sin(rad)}
                  x2={center + outer * Math.cos(rad)}
                  y2={center + outer * Math.sin(rad)}
                  stroke={isMajor ? strokeColor : 'var(--border-strong)'}
                  strokeWidth={isMajor ? 1.5 : 1}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        ) : null}

        {/* Outer halo hairlines for Aurora */}
        {variant === 'halo' ? (
          <circle
            cx={center}
            cy={center}
            r={radius + 11}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={1}
            strokeDasharray="2 7"
          />
        ) : null}

        {/* Architectural cardinal notches for Ember */}
        {variant === 'notched' ? (
          <g>
            <circle
              cx={center}
              cy={center}
              r={radius + 9}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth={1}
            />
            {CARDINAL_ANGLES.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const inner = radius - 6;
              const outer = radius + 14;
              return (
                <line
                  key={deg}
                  x1={center + inner * Math.cos(rad)}
                  y1={center + inner * Math.sin(rad)}
                  x2={center + outer * Math.cos(rad)}
                  y2={center + outer * Math.sin(rad)}
                  stroke={strokeColor}
                  strokeWidth={1.6}
                  opacity="0.7"
                />
              );
            })}
          </g>
        ) : null}

        {/* Soft recessed backdrop circle so digits read effortlessly over artwork */}
        <circle
          cx={center}
          cy={center}
          r={radius - 6}
          fill="var(--surface-panel)"
          opacity={variant === 'halo' ? 0.42 : 0.34}
        />

        {/* Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--border-strong)"
          strokeOpacity="0.65"
          strokeWidth={strokeWidth}
        />

        {/* Active progress arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300 ease-[var(--ease-calm)] motion-reduce:transition-none"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <span
          role="timer"
          aria-live="off"
          aria-label={`${statusLabel}, ${countdown} remaining`}
          style={{
            fontFamily: 'var(--font-timer)',
            letterSpacing: 'var(--timer-tracking)',
          }}
          className={cn(
            'font-medium text-[var(--ink-primary)] tabular-nums',
            compact
              ? hasHours
                ? 'text-4xl'
                : 'text-5xl'
              : hasHours
                ? 'text-4xl sm:text-6xl'
                : 'text-5xl sm:text-[74px]',
          )}
        >
          {countdown}
        </span>
        <span className="mt-2.5 text-xs font-medium text-[var(--ink-secondary)]">
          {statusLabel}
        </span>
      </div>
    </div>
  );
}

import {
  BarChart3,
  CalendarDays,
  Coffee,
  Maximize2,
  Music2,
  Settings,
  Timer,
} from 'lucide-react';
import { cn } from '@/shared/utils/cn';

type MiniNavDest = 'focus' | 'break' | 'analytics' | 'schedule';

export function MiniDashboardNav({
  active = 'focus',
  accentColor,
  surfaceColor,
  borderColor,
  inkColor,
  mutedColor,
  className,
}: {
  active?: MiniNavDest;
  accentColor?: string;
  surfaceColor?: string;
  borderColor?: string;
  inkColor?: string;
  mutedColor?: string;
  className?: string;
}) {
  const dockStyle = surfaceColor || borderColor
    ? {
        backgroundColor: surfaceColor,
        borderColor,
      }
    : undefined;

  const iconClass = (isActive: boolean) =>
    cn(
      'inline-flex h-6 w-6 items-center justify-center rounded-md border',
      isActive && !accentColor
        ? 'border-[var(--border-teal)] bg-[var(--accent-teal-active)] text-[var(--accent-teal)]'
        : !isActive && !mutedColor
          ? 'border-transparent text-[var(--ink-muted)]'
          : 'border-transparent',
    );

  const activeStyle = accentColor
    ? {
        color: accentColor,
        borderColor: `${accentColor}55`,
        backgroundColor: `${accentColor}20`,
      }
    : undefined;

  const idleStyle = mutedColor || inkColor ? { color: mutedColor ?? inkColor } : undefined;

  return (
    <div
      aria-hidden="true"
      className={cn('flex items-center justify-between gap-2 pt-2', className)}
    >
      <div
        style={dockStyle}
        className="flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-void)]/80 p-1 backdrop-blur-sm"
      >
        <span className={iconClass(false)} style={idleStyle}>
          <Settings className="h-3 w-3" strokeWidth={1.7} />
        </span>
        <span className={iconClass(false)} style={idleStyle}>
          <Music2 className="h-3 w-3" strokeWidth={1.7} />
        </span>
      </div>

      <div
        style={dockStyle}
        className="flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-void)]/80 p-1 backdrop-blur-sm"
      >
        <span className={iconClass(active === 'focus')} style={active === 'focus' ? activeStyle : idleStyle}>
          <Timer className="h-3 w-3" strokeWidth={1.7} />
        </span>
        <span className={iconClass(active === 'break')} style={active === 'break' ? activeStyle : idleStyle}>
          <Coffee className="h-3 w-3" strokeWidth={1.7} />
        </span>
        <span className={iconClass(active === 'analytics')} style={active === 'analytics' ? activeStyle : idleStyle}>
          <BarChart3 className="h-3 w-3" strokeWidth={1.7} />
        </span>
        <span className={iconClass(active === 'schedule')} style={active === 'schedule' ? activeStyle : idleStyle}>
          <CalendarDays className="h-3 w-3" strokeWidth={1.7} />
        </span>
        <span className="mx-0.5 h-3 w-px bg-[var(--border-subtle)]" />
        <span className={iconClass(false)} style={idleStyle}>
          <Maximize2 className="h-3 w-3" strokeWidth={1.7} />
        </span>
      </div>
    </div>
  );
}

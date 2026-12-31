import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home, Layers, PanelLeft, PlusSquare, Shield, Users, X } from 'lucide-react';
import { Kbd } from '@astryxdesign/core/Kbd';
import { ThermometerLogo } from '@/shared/ui';
import { loadWorkspaces, type IWorkspaceDefinition } from '../engine/workspace';
import { useStudyStore } from '../hooks/useStudyStore';
import { getThemeDefinition } from '../themes/themes';
import { cn } from '@/shared/utils/cn';

export interface IDashboardSidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenQuickCapture?: () => void;
}

interface ISidebarNavItemProps {
  to: string;
  label: string;
  icon: typeof Home;
  active: boolean;
  open: boolean;
  accentColor: string;
  activePillStyle: React.CSSProperties;
  delayMs?: number;
  onSelect: () => void;
}

function SidebarNavItem({
  to,
  label,
  icon: Icon,
  active,
  open,
  accentColor,
  activePillStyle,
  delayMs = 0,
  onSelect,
}: ISidebarNavItemProps) {
  return (
    <Link
      to={to}
      tabIndex={open ? 0 : -1}
      onClick={onSelect}
      style={{
        ...(active ? activePillStyle : undefined),
        transitionDelay: open ? `${delayMs}ms` : '0ms',
      }}
      className={cn(
        'group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        open ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0',
        active
          ? 'text-[var(--ink-primary)]'
          : 'border-transparent text-[var(--ink-secondary)] hover:border-white/10 hover:bg-white/[0.06] hover:text-[var(--ink-primary)]',
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          style={{
            backgroundColor: accentColor,
            boxShadow: `0 0 10px ${accentColor}`,
          }}
          className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full"
        />
      ) : null}
      <span
        style={
          active
            ? {
                backgroundColor: `color-mix(in srgb, ${accentColor} 22%, transparent)`,
                borderColor: `color-mix(in srgb, ${accentColor} 40%, transparent)`,
              }
            : undefined
        }
        className={cn(
          'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200',
          active
            ? 'text-[var(--ink-primary)]'
            : 'border-white/10 bg-white/[0.04] text-[var(--ink-muted)] group-hover:border-white/15 group-hover:text-[var(--ink-primary)]',
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="flex-1 truncate">{label}</span>
      <ChevronRight
        className={cn(
          'h-3.5 w-3.5 shrink-0 transition-all duration-200',
          active
            ? 'translate-x-0 opacity-70'
            : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-50',
        )}
        aria-hidden="true"
      />
    </Link>
  );
}

export function DashboardSidebar({ open, onOpenChange, onOpenQuickCapture }: IDashboardSidebarProps) {
  const location = useLocation();
  const { settings } = useStudyStore();
  const theme = getThemeDefinition(settings.themeId);
  const drawerRef = useRef<HTMLElement>(null);
  const [workspaces, setWorkspaces] = useState<IWorkspaceDefinition[]>([]);

  // Completely transparent glass so the sidebar shows the exact theme behind it with zero color tint.
  const glassBackground = 'transparent';
  const glassBorder = 'var(--border-subtle)';
  const glassShadow = 'none';

  const activePillStyle = {
    background: 'transparent',
    borderColor: 'var(--border-strong)',
    boxShadow: 'none',
  };

  const triggerStyle = open
    ? {
        background: 'transparent',
        borderColor: 'var(--border-strong)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }
    : {
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      };

  const normalized = location.pathname.replace(/\/+$/, '');
  const isBlocker = normalized.startsWith('/app/blocker');
  const isWorkspaceIndex = normalized === '/app/workspace';
  const isWorkspaceSection = normalized.startsWith('/app/workspace');
  const isTogether = normalized.startsWith('/app/together');
  const isHome = !isBlocker && !isWorkspaceSection && !isTogether;

  // Refresh saved workspaces whenever the drawer opens so new/renamed ones appear immediately.
  useEffect(() => {
    if (open) {
      setWorkspaces(loadWorkspaces());
    }
  }, [open, normalized]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onOpenChange(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (drawerRef.current?.contains(target)) return;
      if (target.closest('[data-sidebar-trigger]')) return;
      onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onOpenChange, open]);

  const itemReveal = (delayMs: number) => ({
    transitionDelay: open ? `${delayMs}ms` : '0ms',
  });

  return (
    <>
      <button
        type="button"
        data-sidebar-trigger="true"
        aria-expanded={open}
        aria-label={open ? 'Close sidebar' : 'Open sidebar'}
        title="Menu"
        onClick={() => onOpenChange(!open)}
        style={triggerStyle}
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-nav)] transition-all duration-200 active:scale-95 hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
          open ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]',
        )}
      >
        <PanelLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Clear backdrop scrim */}
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        style={{
          backgroundColor: 'transparent',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)',
        }}
        className={cn(
          'fixed inset-0 z-40 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      {/* Floating theme-tinted frosted glass sheet */}
      <aside
        ref={drawerRef}
        aria-label="Thermometer sidebar"
        aria-hidden={!open}
        style={{
          background: glassBackground,
          borderColor: glassBorder,
          boxShadow: glassShadow,
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col overflow-hidden border-r p-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:inset-y-3 sm:left-3 sm:rounded-2xl sm:border',
          open ? 'translate-x-0' : '-translate-x-[112%] pointer-events-none',
        )}
      >
        {/* Brand Header */}
        <div className="relative flex items-center justify-between gap-2 pb-5">
          <Link
            to="/app"
            tabIndex={open ? 0 : -1}
            onClick={() => onOpenChange(false)}
            className="inline-flex items-center gap-2 rounded-lg transition-opacity hover:opacity-90"
          >
            <ThermometerLogo size="sm" />
          </Link>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => onOpenChange(false)}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[var(--ink-muted)] transition-all duration-200 hover:border-white/15 hover:bg-white/10 hover:text-[var(--ink-primary)] active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Hairline specular divider */}
        <div
          aria-hidden="true"
          className="relative h-px w-full bg-gradient-to-r from-white/18 via-white/10 to-transparent"
        />

        {/* Section label */}
        <p className="relative mt-6 px-1.5 text-[10px] font-semibold tracking-[0.16em] text-[var(--ink-muted)]/85 uppercase">
          Navigation
        </p>

        {/* Primary navigation */}
        <nav className="relative mt-3 flex flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
          <SidebarNavItem
            to="/app"
            label="Home"
            icon={Home}
            active={isHome}
            open={open}
            accentColor={theme.previewAccent}
            activePillStyle={activePillStyle}
            delayMs={40}
            onSelect={() => onOpenChange(false)}
          />

          <SidebarNavItem
            to="/app/blocker"
            label="Distraction Blocker"
            icon={Shield}
            active={isBlocker}
            open={open}
            accentColor={theme.previewAccent}
            activePillStyle={activePillStyle}
            delayMs={60}
            onSelect={() => onOpenChange(false)}
          />

          <div
            style={itemReveal(80)}
            className={cn(
              'flex flex-col gap-2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
              open ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0',
            )}
          >
            <SidebarNavItem
              to="/app/workspace"
              label="Workspace"
              icon={Layers}
              active={isWorkspaceIndex}
              open={open}
              accentColor={theme.previewAccent}
              activePillStyle={activePillStyle}
              onSelect={() => onOpenChange(false)}
            />

            {workspaces.length > 0 ? (
              <div
                style={{ borderColor: `color-mix(in srgb, ${theme.previewAccent} 22%, rgba(255,255,255,0.12))` }}
                className="ml-7 flex flex-col gap-1 border-l pl-4"
              >
                {workspaces.map((ws) => {
                  const wsPath = `/app/workspace/${ws.id}`;
                  const active = normalized === wsPath;
                  return (
                    <Link
                      key={ws.id}
                      to={wsPath}
                      tabIndex={open ? 0 : -1}
                      onClick={() => onOpenChange(false)}
                      style={active ? activePillStyle : undefined}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[13px] font-medium tracking-[0.005em] transition-all duration-200',
                        active
                          ? 'text-[var(--ink-primary)]'
                          : 'border-transparent text-[var(--ink-muted)] hover:border-white/10 hover:bg-white/[0.06] hover:text-[var(--ink-primary)]',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        style={
                          active
                            ? {
                                backgroundColor: theme.previewAccent,
                                boxShadow: `0 0 8px ${theme.previewAccent}`,
                              }
                            : undefined
                        }
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full transition-colors',
                          active ? '' : 'bg-white/25',
                        )}
                      />
                      <span className="truncate">{ws.name}</span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>

          <SidebarNavItem
            to="/app/together"
            label="Focus Together"
            icon={Users}
            active={isTogether}
            open={open}
            accentColor={theme.previewAccent}
            activePillStyle={activePillStyle}
            delayMs={120}
            onSelect={() => onOpenChange(false)}
          />
        </nav>

        {/* Quiet theme indicator footer with Quick Capture & Esc hint */}
        {onOpenQuickCapture ? (
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => {
              onOpenChange(false);
              onOpenQuickCapture();
            }}
            className="relative mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-200 hover:border-white/15 hover:bg-white/[0.08] hover:text-[var(--ink-primary)]"
          >
            <PlusSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-left">Quick Capture</span>
          </button>
        ) : null}

        <div
          aria-hidden="true"
          className="relative mt-4 h-px w-full bg-gradient-to-r from-white/14 via-white/8 to-transparent"
        />
        <div className="relative mt-3.5 flex items-center justify-between px-1 text-[11px] text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-2">
            <span
              style={{
                backgroundColor: theme.previewAccent,
                boxShadow: `0 0 8px ${theme.previewAccent}`,
              }}
              className="h-2 w-2 rounded-full"
            />
            <span>{theme.name}</span>
          </span>
          <Kbd keys="Esc" />
        </div>
      </aside>
    </>
  );
}

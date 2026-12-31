import { CheckCircle2, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { BlockerPermissionStatus, IBlockerPermissionEntry } from '../../engine/blockerPolicy';
import { buttonClasses } from '@/shared/ui';

export interface IBlockerPermissionsSectionProps {
  permissions: IBlockerPermissionEntry[];
  loading: boolean;
  onRefresh: () => void;
  onRequest: (id: IBlockerPermissionEntry['id']) => void;
  onDisableStartup: () => void;
}

const STATUS_LABELS: Record<BlockerPermissionStatus, string> = {
  not_requested: 'Not requested',
  required: 'Required',
  granted: 'Granted',
  denied: 'Denied',
  revoked: 'Revoked',
  not_supported: 'Not supported',
};

export function BlockerPermissionsSection({
  permissions,
  loading,
  onRefresh,
  onRequest,
  onDisableStartup,
}: IBlockerPermissionsSectionProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-[var(--ink-primary)]">
            Permissions & system status
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Permissions are checked directly from your operating system and never guessed.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className={buttonClasses({ variant: 'secondary', size: 'sm' })}
        >
          <RefreshCw className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} aria-hidden="true" />
          Recheck
        </button>
      </div>

      <div className="space-y-3">
        {permissions.map((perm) => {
          const isGranted = perm.status === 'granted';
          const needsAction = perm.status === 'required' || perm.status === 'denied' || perm.status === 'revoked' || perm.status === 'not_requested';
          return (
            <div
              key={perm.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 shrink-0 text-[var(--ink-secondary)]">
                    {isGranted ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
                    ) : perm.optional ? (
                      <ShieldCheck className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-[var(--ink-secondary)]" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-medium text-[var(--ink-primary)]">
                        {perm.title}
                      </h3>
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {STATUS_LABELS[perm.status]}
                        {perm.optional ? ' (optional)' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-secondary)]">{perm.description}</p>
                    <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                      Why: {perm.whyNeeded}
                    </p>
                    <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                      Access: {perm.dataAccessed}
                    </p>
                    <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                      Revoke: {perm.howToRevoke}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {perm.id === 'auto_startup' && isGranted ? (
                    <button
                      type="button"
                      onClick={onDisableStartup}
                      className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                    >
                      Disable
                    </button>
                  ) : needsAction && perm.status !== 'not_supported' ? (
                    <button
                      type="button"
                      onClick={() => onRequest(perm.id)}
                      className={buttonClasses({
                        variant: perm.optional ? 'secondary' : 'primary',
                        size: 'sm',
                      })}
                    >
                      {perm.id === 'auto_startup' ? 'Enable startup' : 'Open settings'}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

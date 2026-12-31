import { useState } from 'react';
import { Copy, Mic, MicOff, Users, Video, VideoOff } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

const PARTICIPANTS = [
  { name: 'Aarav', initials: 'AR', status: 'Focusing', mic: false, cam: true },
  { name: 'Maya', initials: 'MY', status: 'Focusing', mic: true, cam: true },
  { name: 'Dev', initials: 'DV', status: 'On break', mic: false, cam: false },
  { name: 'Riya', initials: 'RY', status: 'Focusing', mic: false, cam: true },
] as const;

export function StudyTogetherVisual() {
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [reacted, setReacted] = useState(false);

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7">
      {/* Room header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
            <Users className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">Finals Study Room</p>
            <p className="font-mono text-[11px] text-[var(--ink-muted)]">
              Private · 4 / 8 studying
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-secondary)]">
          FINALS-24
          <Copy className="h-3 w-3 text-[var(--ink-muted)]" aria-hidden="true" />
        </span>
      </div>

      {/* Synced shared countdown */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)] px-4 py-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.06em] text-[var(--accent-teal)] uppercase">
            {phase === 'focus' ? 'Shared focus' : 'Shared short break'}
          </p>
          <p className="mt-0.5 font-mono text-2xl font-medium tracking-[-0.03em] text-[var(--ink-primary)] tabular-nums">
            {phase === 'focus' ? '42:18' : '04:52'}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs">
          <button
            type="button"
            aria-pressed={phase === 'focus'}
            onClick={() => setPhase('focus')}
            className={cn(
              'rounded-md px-3 py-1.5 font-medium transition-colors',
              phase === 'focus'
                ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
            )}
          >
            Focus
          </button>
          <button
            type="button"
            aria-pressed={phase === 'break'}
            onClick={() => setPhase('break')}
            className={cn(
              'rounded-md px-3 py-1.5 font-medium transition-colors',
              phase === 'break'
                ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
            )}
          >
            Break
          </button>
        </div>
      </div>

      {/* Participant grid */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {PARTICIPANTS.map((person) => (
          <div
            key={person.name}
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 px-3 py-2.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                {person.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                  {person.name}
                </p>
                <p className="truncate text-[10px] text-[var(--ink-muted)]">{person.status}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 text-[var(--ink-muted)]">
              {person.mic ? (
                <Mic className="h-3.5 w-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
              ) : (
                <MicOff className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              )}
              {person.cam ? (
                <Video className="h-3.5 w-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
              ) : (
                <VideoOff className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quiet room chat snippet with reaction */}
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/50 px-3.5 py-2.5 text-xs">
        <p className="truncate text-[var(--ink-secondary)]">
          <span className="font-medium text-[var(--ink-primary)]">Maya:</span> Finishing chapter 4 before the break.
        </p>
        <button
          type="button"
          aria-pressed={reacted}
          onClick={() => setReacted((prev) => !prev)}
          className={cn(
            'shrink-0 rounded-full border px-2 py-0.5 font-mono text-[11px] transition-colors',
            reacted
              ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
          )}
        >
          {reacted ? '👍 3' : '👍 2'}
        </button>
      </div>
    </div>
  );
}

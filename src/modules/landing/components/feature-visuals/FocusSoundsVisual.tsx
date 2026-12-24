import { useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { AMBIENT_CHANNELS, type AmbientCategory } from '@/modules/study-app/audio/noiseEngine';
import { cn } from '@/shared/utils/cn';

const BAR_HEIGHTS = [0.45, 0.85, 0.62, 0.96, 0.54, 0.78, 0.42, 0.68];
const CATEGORIES: readonly ('All' | AmbientCategory)[] = ['All', 'Nature', 'Spaces', 'Noise', 'Music'];

export function FocusSoundsVisual() {
  const [category, setCategory] = useState<'All' | AmbientCategory>('All');
  const [selectedId, setSelectedId] = useState<string>('brown');
  const [muted, setMuted] = useState(false);

  const visible = useMemo(() => {
    const list =
      category === 'All'
        ? AMBIENT_CHANNELS
        : AMBIENT_CHANNELS.filter((ch) => ch.category === category);
    return list.slice(0, 4);
  }, [category]);

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-well)] p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
          Ambient audio · {AMBIENT_CHANNELS.length} local channels
        </span>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-pressed={muted}
          aria-label={muted ? 'Unmute ambient sound preview' : 'Mute ambient sound preview'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Category filter pills mirroring MusicPopover */}
      <div
        role="group"
        aria-label="Preview sound categories"
        className="mb-3.5 flex gap-1 overflow-x-auto pb-1"
      >
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => setCategory(cat)}
            className={cn(
              'h-6 shrink-0 rounded-md px-2 text-[10px] font-medium transition-colors',
              category === cat
                ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-secondary)]',
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Subtle CSS equalizer waveform */}
      <div
        aria-hidden="true"
        className="mb-3.5 flex h-10 items-end justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2"
      >
        {BAR_HEIGHTS.map((height, idx) => (
          <span
            key={idx}
            style={{
              height: `${Math.round(height * 100)}%`,
              animationDelay: `${idx * 140}ms`,
              animationPlayState: muted ? 'paused' : 'running',
            }}
            className={cn(
              'w-1.5 rounded-full transition-colors duration-300',
              muted ? 'bg-[var(--control-bar-muted)]' : 'sound-bar bg-[var(--accent-teal)] opacity-80',
            )}
          />
        ))}
      </div>

      <div className="space-y-1.5">
        {visible.map((channel) => {
          const active = selectedId === channel.id;
          return (
            <button
              key={channel.id}
              type="button"
              onClick={() => {
                setSelectedId(channel.id);
                setMuted(false);
              }}
              aria-pressed={active && !muted}
              className={cn(
                'flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors duration-200',
                active && !muted
                  ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]',
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--ink-primary)]">{channel.title}</p>
                <p className="truncate text-[10px] text-[var(--ink-muted)]">{channel.subtitle}</p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-[var(--ink-secondary)]">
                {active && !muted ? 'Active' : channel.category}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

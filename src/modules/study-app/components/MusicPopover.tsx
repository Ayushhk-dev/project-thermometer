import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { Slider } from '@astryxdesign/core/Slider';
import { useStudyStore } from '../hooks/useStudyStore';
import {
  AMBIENT_CHANNELS,
  getAmbientChannelMeta,
  type AmbientCategory,
} from '../audio/noiseEngine';
import { cn } from '@/shared/utils/cn';

const CATEGORY_ORDER: readonly AmbientCategory[] = ['Nature', 'Spaces', 'Noise', 'Music'];

export function MusicPopover() {
  const {
    activeOverlay,
    closeOverlays,
    audio,
    audioSupported,
    selectNoiseChannel,
    setAudioVolume,
    toggleAudioMute,
  } = useStudyStore();

  const panelRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<'All' | AmbientCategory>('All');
  const open = activeOverlay === 'music';

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeOverlays();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest('[data-overlay-trigger="music"]')) return;
      closeOverlays();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [closeOverlays, open]);

  const visibleChannels = useMemo(
    () =>
      activeCategory === 'All'
        ? AMBIENT_CHANNELS
        : AMBIENT_CHANNELS.filter((ch) => ch.category === activeCategory),
    [activeCategory],
  );

  if (!open) return null;

  const activeMeta = getAmbientChannelMeta(audio.channel);
  const activeLabel = activeMeta ? activeMeta.title : 'Nothing playing';

  return (
    <div
      ref={panelRef}
      id="music-popover"
      role="dialog"
      aria-label="Ambient audio controls"
      aria-modal="false"
      style={{
        borderRadius: 'var(--surface-radius)',
        backdropFilter: 'blur(var(--surface-blur))',
      }}
      className="dashboard-overlay-enter fixed right-4 bottom-20 left-4 z-40 mx-auto flex max-h-[min(520px,calc(100svh-112px))] w-auto max-w-[356px] flex-col overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-panel)] shadow-[var(--shadow-panel)] lg:right-auto lg:bottom-[76px] lg:left-6 lg:mx-0 lg:w-[352px] xl:left-8"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 pt-3.5 pb-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-[var(--ink-primary)]">Ambient audio</h2>
          <p className="truncate text-[11px] text-[var(--ink-muted)]">
            {audioSupported ? `${activeLabel} · Local Web Audio` : 'Web Audio unavailable'}
          </p>
        </div>
        <button
          type="button"
          onClick={closeOverlays}
          aria-label="Close ambient audio popover"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {!audioSupported ? (
        <p className="p-4 text-xs text-[var(--ink-secondary)]">
          Web Audio API is not supported in this browser.
        </p>
      ) : (
        <>
          {/* Category filter pills */}
          <div
            role="group"
            aria-label="Filter sound categories"
            className="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--border-subtle)] px-3.5 py-2"
          >
            {(['All', ...CATEGORY_ORDER] as const).map((cat) => {
              const selected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    'h-7 shrink-0 rounded-md px-2.5 text-[11px] font-medium transition-colors',
                    selected
                      ? 'bg-[var(--accent-teal-active)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--accent-teal-soft)] hover:text-[var(--ink-secondary)]',
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Scrollable channel list */}
          <div
            role="group"
            aria-label="Ambient sound selection"
            className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3.5 py-3"
          >
            {visibleChannels.map((ch) => {
              const active = audio.channel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectNoiseChannel(ch.id)}
                  className={cn(
                    'flex w-full min-h-11 items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors',
                    active
                      ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-well)]/70 hover:border-[var(--border-strong)]',
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                      {ch.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-muted)]">{ch.subtitle}</p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                      active
                        ? 'border-[var(--border-teal)] bg-[var(--ink-primary)] text-[var(--ink-control-dark)]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-secondary)]',
                    )}
                  >
                    {active ? (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sticky volume & mute control footer */}
          <div className="flex shrink-0 items-center gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-well)]/55 px-3.5 py-3">
            <button
              type="button"
              onClick={toggleAudioMute}
              aria-pressed={audio.muted}
              aria-label={audio.muted ? 'Unmute ambient audio' : 'Mute ambient audio'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              {audio.muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <Slider
                label="Volume"
                isLabelHidden
                min={0}
                max={100}
                step={1}
                value={Math.round(audio.volume * 100)}
                valueDisplay="text"
                formatValue={(v: number) => (audio.muted ? 'Muted' : `${v}%`)}
                width="100%"
                onChange={(v: number) => setAudioVolume(v / 100)}
              />
            </div>

            {audio.channel !== null ? (
              <button
                type="button"
                onClick={() => selectNoiseChannel(null)}
                className="h-9 shrink-0 rounded-lg border border-[var(--border-subtle)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              >
                Stop
              </button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

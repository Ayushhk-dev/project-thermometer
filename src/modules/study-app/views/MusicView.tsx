import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useStudyStore } from '../hooks/useStudyStore';
import type { NoiseChannelId } from '../types/domain';
import { cn } from '@/shared/utils/cn';

const CHANNELS: readonly { id: NoiseChannelId; title: string; description: string }[] = [
  {
    id: 'brown',
    title: 'Brown noise',
    description: 'Deep, low-frequency rumble generated locally. Well suited for long reading blocks.',
  },
  {
    id: 'white',
    title: 'White noise',
    description: 'Even spectrum sound mask that softens sudden background noises nearby.',
  },
];

export function MusicView() {
  const {
    audio,
    audioSupported,
    selectNoiseChannel,
    setAudioVolume,
    toggleAudioMute,
  } = useStudyStore();

  const isPlaying = audio.channel !== null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col px-5 pt-8 pb-28 lg:pt-10 lg:pb-24">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-3xl">
          Ambient audio
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Generated locally in your browser using the Web Audio API. Zero streams, zero external connections.
        </p>
      </header>

      {!audioSupported ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--ink-secondary)]">
          Web Audio API is not supported in this browser environment.
        </div>
      ) : (
        <div className="space-y-6">
          <div
            role="group"
            aria-label="Ambient noise channels"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {CHANNELS.map((ch) => {
              const active = audio.channel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectNoiseChannel(ch.id)}
                  aria-pressed={active}
                  className={cn(
                    'flex flex-col items-start justify-between gap-5 rounded-2xl border p-5 text-left transition-colors duration-200',
                    active
                      ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]',
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="text-base font-medium text-[var(--ink-primary)]">
                      {ch.title}
                    </span>
                    <span
                      className={cn(
                        'inline-flex h-9 w-9 items-center justify-center rounded-lg border',
                        active
                          ? 'border-[var(--border-teal)] bg-[var(--ink-primary)] text-[var(--ink-control-dark)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--ink-secondary)]',
                      )}
                    >
                      {active ? (
                        <Pause className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                  <p className="text-xs leading-5 text-[var(--ink-secondary)]">{ch.description}</p>
                </button>
              );
            })}
          </div>

          {/* Volume and mute bar */}
          <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <button
              type="button"
              onClick={toggleAudioMute}
              aria-pressed={audio.muted}
              aria-label={audio.muted ? 'Unmute ambient audio' : 'Mute ambient audio'}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] lg:h-10 lg:w-10"
            >
              {audio.muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[var(--accent-teal)]" aria-hidden="true" />
              )}
            </button>

            <div className="flex flex-1 flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="ambient-volume" className="text-[var(--ink-secondary)]">
                  Output volume
                </label>
                <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                  {audio.muted ? 'Muted' : `${Math.round(audio.volume * 100)}%`}
                </span>
              </div>
              <div className="flex min-h-11 items-center lg:min-h-7">
                <input
                  id="ambient-volume"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(audio.volume * 100)}
                  aria-valuetext={audio.muted ? 'Muted' : `${Math.round(audio.volume * 100)} percent`}
                  onChange={(e) => setAudioVolume(Number(e.target.value) / 100)}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--bg-well)] accent-[var(--accent-teal)]"
                />
              </div>
            </div>

            {isPlaying ? (
              <button
                type="button"
                onClick={() => selectNoiseChannel(null)}
                className="min-h-11 shrink-0 rounded-lg border border-[var(--border-subtle)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)] lg:min-h-9"
              >
                Stop
              </button>
            ) : null}
          </div>

          <p className="text-xs leading-5 text-[var(--ink-muted)]">
            Audio playback starts only after you click a channel and continues while you switch between Focus, Break, Schedule, and Analytics. Leaving /app stops and cleans up audio resources.
          </p>
        </div>
      )}
    </div>
  );
}

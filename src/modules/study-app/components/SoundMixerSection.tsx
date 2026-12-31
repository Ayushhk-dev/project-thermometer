import { useEffect, useState } from 'react';
import { Pause, Play, Plus, Save, Square, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { Slider } from '@astryxdesign/core/Slider';
import {
  BUILT_IN_MIXER_PRESETS,
  MIXER_SOUNDS,
  focusSoundMixerEngine,
  loadMixerState,
  saveMixerState,
  type IMixerLayerState,
  type IMixerPersistedState,
  type IMixerPreset,
  type MixerSoundId,
} from '../audio/mixerEngine';
import { cn } from '@/shared/utils/cn';

export function SoundMixerSection({
  showToast,
}: {
  showToast: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
}) {
  const [state, setState] = useState<IMixerPersistedState>(() => loadMixerState());
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');

  const persist = (updater: (prev: IMixerPersistedState) => IMixerPersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      saveMixerState(next);
      return next;
    });
  };

  useEffect(() => {
    focusSoundMixerEngine.setMasterVolume(state.masterVolume);
  }, [state.masterVolume]);

  const allPresets: IMixerPreset[] = [...BUILT_IN_MIXER_PRESETS, ...state.customPresets];
  const activeCount = state.layers.filter((l) => l.playing && !l.muted).length;

  const addLayer = (soundId: MixerSoundId) => {
    if (state.layers.some((l) => l.soundId === soundId)) {
      setShowAddPicker(false);
      return;
    }
    const newLayer: IMixerLayerState = { soundId, volume: 0.5, muted: false, playing: true };
    focusSoundMixerEngine.startLayer(soundId, newLayer.volume, false);
    persist((prev) => ({
      ...prev,
      activePresetId: null,
      layers: [...prev.layers, newLayer],
    }));
    setShowAddPicker(false);
  };

  const toggleLayerPlay = (soundId: MixerSoundId) => {
    persist((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        if (l.soundId !== soundId) return l;
        const nextPlaying = !l.playing;
        if (nextPlaying) focusSoundMixerEngine.startLayer(soundId, l.volume, l.muted);
        else focusSoundMixerEngine.stopLayer(soundId);
        return { ...l, playing: nextPlaying };
      }),
    }));
  };

  const updateLayerVolume = (soundId: MixerSoundId, volume: number) => {
    persist((prev) => ({
      ...prev,
      activePresetId: null,
      layers: prev.layers.map((l) => {
        if (l.soundId !== soundId) return l;
        focusSoundMixerEngine.updateLayerVolume(soundId, volume, l.muted);
        return { ...l, volume };
      }),
    }));
  };

  const toggleLayerMute = (soundId: MixerSoundId) => {
    persist((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        if (l.soundId !== soundId) return l;
        const nextMuted = !l.muted;
        focusSoundMixerEngine.updateLayerVolume(soundId, l.volume, nextMuted);
        return { ...l, muted: nextMuted };
      }),
    }));
  };

  const removeLayer = (soundId: MixerSoundId) => {
    focusSoundMixerEngine.stopLayer(soundId);
    persist((prev) => ({
      ...prev,
      activePresetId: null,
      layers: prev.layers.filter((l) => l.soundId !== soundId),
    }));
  };

  const loadPreset = (preset: IMixerPreset) => {
    focusSoundMixerEngine.stopAll();
    focusSoundMixerEngine.setMasterVolume(preset.masterVolume);
    const nextLayers: IMixerLayerState[] = preset.layers.map((l) => {
      focusSoundMixerEngine.startLayer(l.soundId, l.volume, false);
      return { soundId: l.soundId, volume: l.volume, muted: false, playing: true };
    });
    persist((prev) => ({
      ...prev,
      masterVolume: preset.masterVolume,
      activePresetId: preset.id,
      layers: nextLayers,
    }));
  };

  const saveCustomPreset = () => {
    const name = newPresetName.trim();
    if (!name || state.layers.length === 0) return;
    const preset: IMixerPreset = {
      id: `mix_${Date.now().toString(36)}`,
      name,
      builtIn: false,
      masterVolume: state.masterVolume,
      layers: state.layers.map((l) => ({ soundId: l.soundId, volume: l.volume })),
    };
    persist((prev) => ({
      ...prev,
      activePresetId: preset.id,
      customPresets: [preset, ...prev.customPresets],
    }));
    setNewPresetName('');
    showToast(`Saved mixer preset "${name}".`, 'success');
  };

  const playAll = () => {
    persist((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        focusSoundMixerEngine.startLayer(l.soundId, l.volume, l.muted);
        return { ...l, playing: true };
      }),
    }));
  };

  const stopAll = () => {
    focusSoundMixerEngine.stopAll();
    persist((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => ({ ...l, playing: false })),
    }));
  };

  const availableToAdd = MIXER_SOUNDS.filter(
    (s) => !state.layers.some((l) => l.soundId === s.id),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3.5 py-2.5">
      {/* Presets row */}
      <div className="flex flex-wrap gap-1.5">
        {allPresets.map((preset) => {
          const active = state.activePresetId === preset.id;
          return (
            <div key={preset.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => loadPreset(preset)}
                className={cn(
                  'h-7 rounded-md border px-2 text-[11px] font-medium transition-colors',
                  active
                    ? 'border-[var(--border-teal)] bg-[var(--accent-teal-soft)] text-[var(--ink-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-well)]/70 text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]',
                )}
              >
                {preset.name}
              </button>
              {!preset.builtIn ? (
                <button
                  type="button"
                  aria-label={`Delete preset ${preset.name}`}
                  onClick={() =>
                    persist((prev) => ({
                      ...prev,
                      customPresets: prev.customPresets.filter((p) => p.id !== preset.id),
                      activePresetId: prev.activePresetId === preset.id ? null : prev.activePresetId,
                    }))
                  }
                  className="ml-0.5 rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--status-danger)]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Controls toolbar */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[var(--ink-muted)]">
          {activeCount} active layer{activeCount === 1 ? '' : 's'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowAddPicker((s) => !s)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-teal)] bg-[var(--accent-teal-soft)] px-2 text-[11px] font-medium text-[var(--ink-primary)]"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add sound
          </button>
          {state.layers.length > 0 ? (
            <>
              <button
                type="button"
                aria-label="Play all mixer layers"
                onClick={playAll}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <Play className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Stop all mixer layers"
                onClick={stopAll}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Add sound picker */}
      {showAddPicker ? (
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/90 p-2">
          {availableToAdd.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => addLayer(s.id)}
              className="truncate rounded-md border border-[var(--border-subtle)] px-2 py-1.5 text-left text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-teal)] hover:text-[var(--ink-primary)]"
            >
              {s.name}
            </button>
          ))}
        </div>
      ) : null}

      {/* Active layers */}
      {state.layers.length === 0 ? (
        <p className="py-5 text-center text-xs text-[var(--ink-muted)]">
          Pick a preset above or click <strong>Add sound</strong> to layer rain, fireplace, wind, and more.
        </p>
      ) : (
        <div className="space-y-2">
          {state.layers.map((layer) => {
            const meta = MIXER_SOUNDS.find((s) => s.id === layer.soundId);
            return (
              <div
                key={layer.soundId}
                className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-well)]/70 px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[var(--ink-primary)]">
                    {meta?.name ?? layer.soundId}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={layer.playing ? `Pause ${meta?.name}` : `Play ${meta?.name}`}
                      onClick={() => toggleLayerPlay(layer.soundId)}
                      className="rounded p-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      {layer.playing ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={layer.muted ? `Unmute ${meta?.name}` : `Mute ${meta?.name}`}
                      onClick={() => toggleLayerMute(layer.soundId)}
                      className="rounded p-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      {layer.muted ? (
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5 text-[var(--accent-teal)]" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${meta?.name}`}
                      onClick={() => removeLayer(layer.soundId)}
                      className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--status-danger)]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <Slider
                  label={`${meta?.name ?? layer.soundId} volume`}
                  isLabelHidden
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(layer.volume * 100)}
                  valueDisplay="text"
                  formatValue={(v: number) => (layer.muted ? 'Muted' : `${v}%`)}
                  width="100%"
                  onChange={(v: number) => updateLayerVolume(layer.soundId, v / 100)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Save custom preset */}
      {state.layers.length > 0 ? (
        <div className="flex gap-1.5 border-t border-[var(--border-subtle)] pt-2">
          <input
            type="text"
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            placeholder="Save current mix as..."
            className="h-8 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-well)] px-2.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="button"
            onClick={saveCustomPreset}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <Save className="h-3 w-3" aria-hidden="true" />
            Save
          </button>
        </div>
      ) : null}

      {/* Master volume */}
      <div className="border-t border-[var(--border-subtle)] pt-2">
        <Slider
          label="Mixer master volume"
          min={0}
          max={100}
          step={1}
          value={Math.round(state.masterVolume * 100)}
          valueDisplay="text"
          formatValue={(v: number) => `${v}%`}
          width="100%"
          onChange={(v: number) => persist((prev) => ({ ...prev, masterVolume: v / 100 }))}
        />
      </div>
    </div>
  );
}

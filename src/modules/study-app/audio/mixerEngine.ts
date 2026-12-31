/**
 * Independent multi-layer Web Audio API Focus Sound Mixer engine.
 *
 * Runs alongside the existing Music Player without resetting it.
 * Each active layer owns its own GainNode and AudioNode graph, routed through
 * a gentle master compressor/gain stage to prevent clipping when combining layers.
 */

export type MixerCategory = 'Nature' | 'Environment' | 'Noise';

export type MixerSoundId =
  // Nature (9)
  | 'rain'
  | 'heavy-rain'
  | 'thunderstorm'
  | 'ocean-waves'
  | 'flowing-river'
  | 'forest'
  | 'wind'
  | 'birds'
  | 'crickets'
  // Environment (6)
  | 'fireplace'
  | 'fan'
  | 'ac'
  | 'library'
  | 'cafe'
  | 'train'
  // Noise (3)
  | 'white'
  | 'pink'
  | 'brown';

export interface IMixerSoundMeta {
  id: MixerSoundId;
  name: string;
  category: MixerCategory;
}

export const MIXER_SOUNDS: readonly IMixerSoundMeta[] = [
  // Nature
  { id: 'rain', name: 'Rain', category: 'Nature' },
  { id: 'heavy-rain', name: 'Heavy Rain', category: 'Nature' },
  { id: 'thunderstorm', name: 'Thunderstorm', category: 'Nature' },
  { id: 'ocean-waves', name: 'Ocean Waves', category: 'Nature' },
  { id: 'flowing-river', name: 'Flowing River', category: 'Nature' },
  { id: 'forest', name: 'Forest Ambience', category: 'Nature' },
  { id: 'wind', name: 'Wind', category: 'Nature' },
  { id: 'birds', name: 'Birds', category: 'Nature' },
  { id: 'crickets', name: 'Crickets', category: 'Nature' },
  // Environment
  { id: 'fireplace', name: 'Fireplace', category: 'Environment' },
  { id: 'fan', name: 'Fan', category: 'Environment' },
  { id: 'ac', name: 'Air Conditioner', category: 'Environment' },
  { id: 'library', name: 'Library', category: 'Environment' },
  { id: 'cafe', name: 'Café', category: 'Environment' },
  { id: 'train', name: 'Train', category: 'Environment' },
  // Noise
  { id: 'white', name: 'White Noise', category: 'Noise' },
  { id: 'pink', name: 'Pink Noise', category: 'Noise' },
  { id: 'brown', name: 'Brown Noise', category: 'Noise' },
] as const;

export interface IMixerLayerState {
  soundId: MixerSoundId;
  volume: number; // 0..1
  muted: boolean;
  playing: boolean;
}

export interface IMixerPreset {
  id: string;
  name: string;
  builtIn: boolean;
  masterVolume: number;
  layers: Array<{ soundId: MixerSoundId; volume: number }>;
}

export const BUILT_IN_MIXER_PRESETS: readonly IMixerPreset[] = [
  {
    id: 'rainy-study',
    name: 'Rainy Study',
    builtIn: true,
    masterVolume: 0.75,
    layers: [
      { soundId: 'rain', volume: 0.55 },
      { soundId: 'fireplace', volume: 0.3 },
      { soundId: 'brown', volume: 0.2 },
    ],
  },
  {
    id: 'deep-focus',
    name: 'Deep Focus',
    builtIn: true,
    masterVolume: 0.7,
    layers: [
      { soundId: 'brown', volume: 0.5 },
      { soundId: 'fan', volume: 0.28 },
    ],
  },
  {
    id: 'forest-calm',
    name: 'Forest Calm',
    builtIn: true,
    masterVolume: 0.75,
    layers: [
      { soundId: 'forest', volume: 0.5 },
      { soundId: 'birds', volume: 0.35 },
      { soundId: 'flowing-river', volume: 0.32 },
    ],
  },
  {
    id: 'fireplace',
    name: 'Fireplace',
    builtIn: true,
    masterVolume: 0.8,
    layers: [
      { soundId: 'fireplace', volume: 0.65 },
      { soundId: 'wind', volume: 0.25 },
    ],
  },
  {
    id: 'night-ambience',
    name: 'Night Ambience',
    builtIn: true,
    masterVolume: 0.7,
    layers: [
      { soundId: 'crickets', volume: 0.38 },
      { soundId: 'wind', volume: 0.28 },
      { soundId: 'pink', volume: 0.16 },
    ],
  },
  {
    id: 'ocean-escape',
    name: 'Ocean Escape',
    builtIn: true,
    masterVolume: 0.78,
    layers: [
      { soundId: 'ocean-waves', volume: 0.68 },
      { soundId: 'wind', volume: 0.22 },
    ],
  },
] as const;

export const MIXER_STORAGE_KEY = 'thermometer_sound_mixer_v1';

export interface IMixerPersistedState {
  masterVolume: number;
  activePresetId: string | null;
  focusPresetId: string | null;
  breakPresetId: string | null;
  layers: IMixerLayerState[];
  customPresets: IMixerPreset[];
}

export function createDefaultMixerState(): IMixerPersistedState {
  return {
    masterVolume: 0.75,
    activePresetId: null,
    focusPresetId: 'rainy-study',
    breakPresetId: 'forest-calm',
    layers: [],
    customPresets: [],
  };
}

export function loadMixerState(): IMixerPersistedState {
  if (typeof window === 'undefined') return createDefaultMixerState();
  try {
    const raw = window.localStorage.getItem(MIXER_STORAGE_KEY);
    if (!raw) return createDefaultMixerState();
    const parsed = JSON.parse(raw) as Partial<IMixerPersistedState>;
    return {
      ...createDefaultMixerState(),
      ...parsed,
      layers: Array.isArray(parsed.layers) ? parsed.layers.map((l) => ({ ...l, playing: false })) : [],
      customPresets: Array.isArray(parsed.customPresets) ? parsed.customPresets : [],
    };
  } catch {
    return createDefaultMixerState();
  }
}

export function saveMixerState(state: IMixerPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MIXER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

interface IActiveLayerGraph {
  gain: GainNode;
  sources: Array<AudioBufferSourceNode | OscillatorNode>;
  nodes: AudioNode[];
}

class FocusSoundMixerEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private activeLayers = new Map<MixerSoundId, IActiveLayerGraph>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.75 * 0.45, this.ctx.currentTime);
        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext, kind: 'white' | 'pink' | 'brown' | 'crackle'): AudioBuffer {
    const cached = this.buffers.get(kind);
    if (cached) return cached;

    const durationSec = 5;
    const length = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'white') {
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.3;
    } else if (kind === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.06;
        b6 = w * 0.115926;
      }
    } else if (kind === 'brown') {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        data[i] = last * 2.0;
      }
    } else {
      let decay = 0;
      for (let i = 0; i < length; i++) {
        if (Math.random() < 0.0007) decay = 0.4 + Math.random() * 0.55;
        data[i] = decay > 0.002 ? (Math.random() * 2 - 1) * decay : 0;
        decay *= 0.96;
      }
    }

    // Seamless cross-fade loop tail
    const fade = Math.floor(ctx.sampleRate * 0.2);
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      const tail = length - fade + i;
      data[tail] = data[tail]! * (1 - t) + data[i]! * t;
    }

    this.buffers.set(kind, buffer);
    return buffer;
  }

  public setMasterVolume(volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const clamped = Math.min(1, Math.max(0, volume));
    this.masterGain.gain.setTargetAtTime(clamped * 0.45, this.ctx.currentTime, 0.06);
  }

  public startLayer(soundId: MixerSoundId, volume: number, muted: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const existing = this.activeLayers.get(soundId);
    if (existing) {
      existing.gain.gain.setTargetAtTime(muted ? 0 : Math.min(1, Math.max(0, volume)), ctx.currentTime, 0.05);
      return;
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(muted ? 0 : Math.min(1, Math.max(0, volume)), ctx.currentTime + 0.18);
    gain.connect(this.masterGain);

    const sources: Array<AudioBufferSourceNode | OscillatorNode> = [];
    const nodes: AudioNode[] = [gain];

    const addFiltered = (
      kind: 'white' | 'pink' | 'brown' | 'crackle',
      type: BiquadFilterType,
      freq: number,
      Q = 0.7,
      scale = 1,
      lfoRate?: number,
      lfoDepth?: number,
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx, kind);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, ctx.currentTime);
      filter.Q.setValueAtTime(Q, ctx.currentTime);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(scale, ctx.currentTime);
      src.connect(filter);
      filter.connect(sg);
      sg.connect(gain);
      if (lfoRate && lfoDepth) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.setValueAtTime(lfoRate, ctx.currentTime);
        lg.gain.setValueAtTime(lfoDepth * scale, ctx.currentTime);
        lfo.connect(lg);
        lg.connect(sg.gain);
        lfo.start();
        sources.push(lfo);
        nodes.push(lfo, lg);
      }
      src.start();
      sources.push(src);
      nodes.push(src, filter, sg);
    };

    switch (soundId) {
      case 'white': addFiltered('white', 'allpass', 1000, 0.7, 0.65); break;
      case 'pink': addFiltered('pink', 'allpass', 1000, 0.7, 0.9); break;
      case 'brown': addFiltered('brown', 'allpass', 1000, 0.7, 0.95); break;
      case 'rain': addFiltered('pink', 'bandpass', 1550, 0.5, 0.85); break;
      case 'heavy-rain':
        addFiltered('pink', 'lowpass', 2300, 0.6, 0.85);
        addFiltered('brown', 'lowpass', 380, 0.7, 0.45);
        break;
      case 'thunderstorm':
        addFiltered('pink', 'lowpass', 1800, 0.6, 0.75);
        addFiltered('brown', 'lowpass', 160, 0.9, 0.65, 0.14, 0.45);
        break;
      case 'ocean-waves':
        addFiltered('brown', 'lowpass', 340, 0.6, 0.8, 0.12, 0.55);
        addFiltered('pink', 'bandpass', 920, 0.5, 0.4, 0.12, 0.5);
        break;
      case 'flowing-river':
        addFiltered('pink', 'bandpass', 980, 0.8, 0.7, 0.5, 0.25);
        addFiltered('white', 'bandpass', 2400, 1.3, 0.22, 1.1, 0.3);
        break;
      case 'forest':
        addFiltered('pink', 'bandpass', 1100, 0.55, 0.55, 0.18, 0.38);
        addFiltered('brown', 'lowpass', 220, 0.6, 0.3);
        break;
      case 'wind':
        addFiltered('pink', 'bandpass', 460, 2.0, 0.6, 0.14, 0.45);
        break;
      case 'birds': {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2450, ctx.currentTime);
        og.gain.setValueAtTime(0.025, ctx.currentTime);
        lfo.frequency.setValueAtTime(2.6, ctx.currentTime);
        lg.gain.setValueAtTime(0.022, ctx.currentTime);
        osc.connect(og);
        og.connect(gain);
        lfo.connect(lg);
        lg.connect(og.gain);
        osc.start();
        lfo.start();
        sources.push(osc, lfo);
        nodes.push(osc, og, lfo, lg);
        break;
      }
      case 'crickets': {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(3980, ctx.currentTime);
        og.gain.setValueAtTime(0.02, ctx.currentTime);
        lfo.frequency.setValueAtTime(3.2, ctx.currentTime);
        lg.gain.setValueAtTime(0.018, ctx.currentTime);
        osc.connect(og);
        og.connect(gain);
        lfo.connect(lg);
        lg.connect(og.gain);
        osc.start();
        lfo.start();
        sources.push(osc, lfo);
        nodes.push(osc, og, lfo, lg);
        break;
      }
      case 'fireplace':
        addFiltered('brown', 'lowpass', 260, 0.6, 0.72);
        addFiltered('crackle', 'bandpass', 1800, 0.8, 0.55);
        break;
      case 'fan':
        addFiltered('brown', 'lowpass', 320, 0.7, 0.68);
        addFiltered('pink', 'bandpass', 420, 1.2, 0.4, 1.5, 0.14);
        break;
      case 'ac':
        addFiltered('brown', 'lowpass', 210, 0.8, 0.65);
        addFiltered('pink', 'lowpass', 580, 0.7, 0.25);
        break;
      case 'library':
        addFiltered('brown', 'lowpass', 220, 0.7, 0.35);
        addFiltered('pink', 'bandpass', 720, 0.8, 0.18);
        break;
      case 'cafe':
        addFiltered('brown', 'bandpass', 480, 0.5, 0.6, 0.25, 0.25);
        addFiltered('pink', 'lowpass', 880, 0.6, 0.25);
        break;
      case 'train':
        addFiltered('brown', 'lowpass', 190, 0.8, 0.85, 0.85, 0.18);
        addFiltered('pink', 'bandpass', 380, 1.1, 0.25, 0.85, 0.22);
        break;
    }

    this.activeLayers.set(soundId, { gain, sources, nodes });
  }

  public updateLayerVolume(soundId: MixerSoundId, volume: number, muted: boolean): void {
    const graph = this.activeLayers.get(soundId);
    if (!graph || !this.ctx) return;
    graph.gain.gain.setTargetAtTime(muted ? 0 : Math.min(1, Math.max(0, volume)), this.ctx.currentTime, 0.05);
  }

  public stopLayer(soundId: MixerSoundId): void {
    const graph = this.activeLayers.get(soundId);
    if (!graph) return;
    for (const src of graph.sources) {
      try { src.stop(); } catch { /* ignore */ }
    }
    for (const node of graph.nodes) {
      try { node.disconnect(); } catch { /* ignore */ }
    }
    this.activeLayers.delete(soundId);
  }

  public stopAll(): void {
    for (const id of Array.from(this.activeLayers.keys())) {
      this.stopLayer(id);
    }
  }

  public getActiveLayerIds(): MixerSoundId[] {
    return Array.from(this.activeLayers.keys());
  }
}

export const focusSoundMixerEngine = new FocusSoundMixerEngine();

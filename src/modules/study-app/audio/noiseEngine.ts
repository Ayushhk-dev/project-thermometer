import type { NoiseChannelId } from '../types/domain';

export type AmbientCategory =
  | 'Lo-fi'
  | 'Classical'
  | 'Nature'
  | 'Spaces'
  | 'Ambient'
  | 'Frequency'
  | 'Atmosphere'
  | 'Noise'
  | 'Music';

export interface IAmbientChannelMeta {
  id: NoiseChannelId;
  title: string;
  subtitle: string;
  category: AmbientCategory;
  /** Indicative loop character label (built-in channels loop seamlessly). */
  durationLabel: string;
}

/**
 * Exactly 40 built-in offline Web Audio tracks:
 * - 13 preserved original channels
 * - 27 new tracks: Lo-fi (5), Classical (4), Nature (5), Ambient (4),
 *   Frequency-inspired (5), Atmospheric (4)
 *
 * Zero external streaming URLs. Zero copyrighted material. Zero medical claims.
 */
export const AMBIENT_CHANNELS: readonly IAmbientChannelMeta[] = [
  // Existing 13 preserved
  { id: 'heavy-rain', title: 'Heavy Rain', subtitle: 'Dense steady downpour', category: 'Nature', durationLabel: 'Loop' },
  { id: 'thunderstorm', title: 'Thunderstorm', subtitle: 'Rain with distant rumbles', category: 'Nature', durationLabel: 'Loop' },
  { id: 'light-rain', title: 'Light Rain', subtitle: 'Soft window drizzle', category: 'Nature', durationLabel: 'Loop' },
  { id: 'fireplace', title: 'Fireplace', subtitle: 'Warm hearth & gentle crackle', category: 'Nature', durationLabel: 'Loop' },
  { id: 'coffee-shop', title: 'Coffee Shop', subtitle: 'Soft filtered murmur bed', category: 'Spaces', durationLabel: 'Loop' },
  { id: 'library', title: 'Library Ambience', subtitle: 'Hushed quiet room tone', category: 'Spaces', durationLabel: 'Loop' },
  { id: 'exam-hall', title: 'Exam Hall', subtitle: 'Calm airy hall stillness', category: 'Spaces', durationLabel: 'Loop' },
  { id: 'room-fan', title: 'Room Fan', subtitle: 'Steady modulated airflow', category: 'Spaces', durationLabel: 'Loop' },
  { id: 'airport', title: 'Airport Terminal', subtitle: 'Distant wide terminal wash', category: 'Spaces', durationLabel: 'Loop' },
  { id: 'pink', title: 'Pink Noise', subtitle: 'Balanced -3 dB/oct mask', category: 'Noise', durationLabel: 'Loop' },
  { id: 'brown', title: 'Brown Noise', subtitle: 'Deep low-frequency rumble', category: 'Noise', durationLabel: 'Loop' },
  { id: 'white', title: 'White Noise', subtitle: 'Even classic sound mask', category: 'Noise', durationLabel: 'Loop' },
  { id: 'ambient-piano', title: 'Ambient Piano', subtitle: 'Slow original felt-piano chords', category: 'Music', durationLabel: 'Loop' },

  // A. Lo-fi — 5 tracks
  { id: 'lofi-midnight-tape', title: 'Midnight Tape', subtitle: '72 BPM dusty keys & soft pulse', category: 'Lo-fi', durationLabel: 'Loop' },
  { id: 'lofi-rainy-desk', title: 'Rainy Desk', subtitle: 'Mellow electric keys in light rain', category: 'Lo-fi', durationLabel: 'Loop' },
  { id: 'lofi-warm-rhodes', title: 'Warm Rhodes', subtitle: 'Jazzy seventh chords & gentle brush', category: 'Lo-fi', durationLabel: 'Loop' },
  { id: 'lofi-dusty-vinyl', title: 'Dusty Vinyl', subtitle: 'Muted tape chords & vinyl warmth', category: 'Lo-fi', durationLabel: 'Loop' },
  { id: 'lofi-slow-walk', title: 'Slow Walk', subtitle: 'Laid-back minor groove & sub pulse', category: 'Lo-fi', durationLabel: 'Loop' },

  // B. Classical — 4 tracks
  { id: 'classical-nocturne', title: 'Still Nocturne', subtitle: 'Delicate solo felt-piano nocturne', category: 'Classical', durationLabel: 'Loop' },
  { id: 'classical-strings', title: 'Soft Strings', subtitle: 'Slow chamber string harmonies', category: 'Classical', durationLabel: 'Loop' },
  { id: 'classical-adagio', title: 'Evening Adagio', subtitle: 'Warm cello & sustained voicings', category: 'Classical', durationLabel: 'Loop' },
  { id: 'classical-harp', title: 'Glass Harp', subtitle: 'Sparse plucked arpeggio study', category: 'Classical', durationLabel: 'Loop' },

  // C. Noise & Nature — 5 tracks
  { id: 'nature-rainfall', title: 'Natural Rainfall', subtitle: 'Layered steady outdoor rain', category: 'Nature', durationLabel: 'Loop' },
  { id: 'nature-monsoon', title: 'Monsoon Canopy', subtitle: 'Rich heavy rain & low wind bed', category: 'Nature', durationLabel: 'Loop' },
  { id: 'nature-river-stream', title: 'Flowing Stream', subtitle: 'Gentle modulated brook water', category: 'Nature', durationLabel: 'Loop' },
  { id: 'nature-forest-breeze', title: 'Forest Breeze', subtitle: 'Rustling leaves & distant air', category: 'Nature', durationLabel: 'Loop' },
  { id: 'nature-canyon-wind', title: 'Canyon Wind', subtitle: 'Slow sweeping open-air gusts', category: 'Nature', durationLabel: 'Loop' },

  // D. Ambient — 4 tracks
  { id: 'ambient-deep-drift', title: 'Deep Drift', subtitle: 'Subtle detuned low atmosphere', category: 'Ambient', durationLabel: 'Loop' },
  { id: 'ambient-orbital', title: 'Orbital Silence', subtitle: 'Wide space-inspired harmonic drone', category: 'Ambient', durationLabel: 'Loop' },
  { id: 'ambient-cinema-pad', title: 'Cinema Horizon', subtitle: 'Soft evolving warm string pad', category: 'Ambient', durationLabel: 'Loop' },
  { id: 'ambient-twilight-mist', title: 'Twilight Mist', subtitle: 'Airy low-contrast dusk soundscape', category: 'Ambient', durationLabel: 'Loop' },

  // E. Frequency-inspired — 5 tracks (gentle, low-intensity; no medical claims)
  { id: 'freq-40hz-hum', title: '40 Hz Low Hum', subtitle: 'Gentle 40 Hz modulated drone', category: 'Frequency', durationLabel: 'Loop' },
  { id: 'freq-174hz-calm', title: '174 Hz Ground', subtitle: 'Soft low warm sine bed', category: 'Frequency', durationLabel: 'Loop' },
  { id: 'freq-285hz-soft', title: '285 Hz Still', subtitle: 'Quiet filtered harmonic tone', category: 'Frequency', durationLabel: 'Loop' },
  { id: 'freq-432hz-warm', title: '432 Hz Warmth', subtitle: 'Rounded mellow tonal hum', category: 'Frequency', durationLabel: 'Loop' },
  { id: 'freq-528hz-glass', title: '528 Hz Air', subtitle: 'Light airy crystalline tone bed', category: 'Frequency', durationLabel: 'Loop' },

  // F. Additional Atmospheric Collection — 4 tracks
  { id: 'atmos-hearth-embers', title: 'Hearth Embers', subtitle: 'Deep glowing coals & soft pops', category: 'Atmosphere', durationLabel: 'Loop' },
  { id: 'atmos-ocean-waves', title: 'Ocean Waves', subtitle: 'Slow rolling shoreline surf', category: 'Atmosphere', durationLabel: 'Loop' },
  { id: 'atmos-night-crickets', title: 'Night Crickets', subtitle: 'Quiet evening field chorus', category: 'Atmosphere', durationLabel: 'Loop' },
  { id: 'atmos-window-drizzle', title: 'Window Drizzle', subtitle: 'Soft rain tapping on glass', category: 'Atmosphere', durationLabel: 'Loop' },
] as const;

export function getAmbientChannelMeta(id: NoiseChannelId | null): IAmbientChannelMeta | null {
  if (!id) return null;
  return AMBIENT_CHANNELS.find((c) => c.id === id) ?? null;
}

class AmbientNoiseEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: Array<AudioBufferSourceNode | OscillatorNode> = [];
  private schedulerId: number | null = null;
  private currentChannel: NoiseChannelId | null = null;
  private buffers = new Map<string, AudioBuffer>();

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return (
      typeof window.AudioContext === 'function' ||
      typeof (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ===
        'function'
    );
  }

  private ensureContext(): AudioContext | null {
    if (!this.isSupported()) return null;
    if (!this.ctx) {
      try {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyCrossFade(data: Float32Array, sampleRate: number, seconds = 0.2): void {
    const fadeSamples = Math.min(Math.floor(sampleRate * seconds), Math.floor(data.length / 4));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = data.length - fadeSamples + i;
      data[tailIdx] = data[tailIdx]! * (1 - t) + data[i]! * t;
    }
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    key: 'white' | 'pink' | 'brown' | 'crackle' | 'murmur' | 'droplets',
    durationSec = 4,
  ): AudioBuffer {
    const cacheKey = `${key}-${durationSec}`;
    const cached = this.buffers.get(cacheKey);
    if (cached) return cached;

    const length = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (key === 'white') {
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.34;
    } else if (key === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.065;
        b6 = w * 0.115926;
      }
      this.applyCrossFade(data, ctx.sampleRate);
    } else if (key === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * w) / 1.02;
        data[i] = lastOut * 2.2;
      }
      this.applyCrossFade(data, ctx.sampleRate);
    } else if (key === 'crackle') {
      let decay = 0;
      for (let i = 0; i < length; i++) {
        if (Math.random() < 0.00055) decay = 0.45 + Math.random() * 0.55;
        data[i] = decay > 0.002 ? (Math.random() * 2 - 1) * decay : 0;
        decay *= 0.965;
      }
    } else if (key === 'droplets') {
      let decay = 0;
      for (let i = 0; i < length; i++) {
        if (Math.random() < 0.0012) decay = 0.25 + Math.random() * 0.5;
        data[i] = decay > 0.002 ? (Math.random() * 2 - 1) * decay : 0;
        decay *= 0.92;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const t = i / ctx.sampleRate;
        const swell = 0.62 + 0.22 * Math.sin(t * Math.PI * 0.5) + 0.16 * Math.sin(t * Math.PI * 1.25 + 1.1);
        const w = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.08 * w) / 1.08;
        data[i] = lastOut * 1.15 * swell;
      }
      this.applyCrossFade(data, ctx.sampleRate, 0.2);
    }

    this.buffers.set(cacheKey, buffer);
    return buffer;
  }

  private addNoiseLayer(
    ctx: AudioContext,
    dest: AudioNode,
    kind: 'white' | 'pink' | 'brown' | 'crackle' | 'murmur' | 'droplets',
    gainLevel: number,
    filter?: { type: BiquadFilterType; frequency: number; Q?: number },
    durationSec = 4,
    lfo?: { rateHz: number; depth: number },
  ): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, kind, durationSec);
    src.loop = true;

    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(gainLevel, ctx.currentTime);

    let tail: AudioNode = src;
    if (filter) {
      const bq = ctx.createBiquadFilter();
      bq.type = filter.type;
      bq.frequency.setValueAtTime(filter.frequency, ctx.currentTime);
      if (filter.Q !== undefined) bq.Q.setValueAtTime(filter.Q, ctx.currentTime);
      tail.connect(bq);
      tail = bq;
      this.activeNodes.push(bq);
    }

    if (lfo) {
      const modOsc = ctx.createOscillator();
      const modGain = ctx.createGain();
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(gainLevel, ctx.currentTime);
      modOsc.type = 'sine';
      modOsc.frequency.setValueAtTime(lfo.rateHz, ctx.currentTime);
      modGain.gain.setValueAtTime(lfo.depth * gainLevel, ctx.currentTime);
      tail.connect(amp);
      amp.connect(dest);
      modOsc.connect(modGain);
      modGain.connect(amp.gain);
      modOsc.start();
      this.activeSources.push(modOsc);
      this.activeNodes.push(modOsc, modGain, amp);
    } else {
      tail.connect(layerGain);
      layerGain.connect(dest);
    }

    src.start();
    this.activeSources.push(src);
    this.activeNodes.push(src, layerGain);
    return src;
  }

  private addDronePad(
    ctx: AudioContext,
    dest: AudioNode,
    freqs: number[],
    wave: OscillatorType,
    gainLevel: number,
    cutoffHz: number,
    lfoRateHz?: number,
  ): void {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoffHz, ctx.currentTime);
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(gainLevel / Math.max(1, freqs.length), ctx.currentTime);
    lp.connect(padGain);
    padGain.connect(dest);
    this.activeNodes.push(lp, padGain);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.connect(lp);
      osc.start();
      this.activeSources.push(osc);
      this.activeNodes.push(osc);
    }

    if (lfoRateHz) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(lfoRateHz, ctx.currentTime);
      lfoGain.gain.setValueAtTime(cutoffHz * 0.35, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);
      lfo.start();
      this.activeSources.push(lfo);
      this.activeNodes.push(lfo, lfoGain);
    }
  }

  private triggerThunder(ctx: AudioContext, dest: AudioNode): void {
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 6);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(140, ctx.currentTime);
      lp.frequency.exponentialRampToValueAtTime(58, ctx.currentTime + 4.2);
      const env = ctx.createGain();
      const now = ctx.currentTime;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.55, now + 0.65);
      env.gain.exponentialRampToValueAtTime(0.18, now + 1.9);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
      src.connect(lp);
      lp.connect(env);
      env.connect(dest);
      src.onended = () => { src.disconnect(); lp.disconnect(); env.disconnect(); };
      src.start(now);
      src.stop(now + 5.0);
    } catch { /* ignore */ }
  }

  private triggerChord(
    ctx: AudioContext,
    dest: AudioNode,
    chords: number[][],
    idx: number,
    opts: { wave?: OscillatorType; cutoff?: number; peak?: number; sustain?: number; spread?: number } = {},
  ): void {
    const notes = chords[idx % chords.length]!;
    const now = ctx.currentTime;
    const wave = opts.wave ?? 'triangle';
    const cutoff = opts.cutoff ?? 1100;
    const peak = opts.peak ?? 0.1;
    const sustain = opts.sustain ?? 4.2;
    const spread = opts.spread ?? 0.12;

    notes.forEach((freq, i) => {
      try {
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        const onset = now + i * spread;
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, onset);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, onset);
        const otGain = ctx.createGain();
        otGain.gain.setValueAtTime(0.12, onset);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(cutoff, onset);
        lp.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.35), onset + sustain);
        env.gain.setValueAtTime(0.0001, onset);
        env.gain.linearRampToValueAtTime(peak, onset + 0.09);
        env.gain.exponentialRampToValueAtTime(0.0001, onset + sustain + 0.3);
        osc.connect(lp);
        overtone.connect(otGain);
        otGain.connect(lp);
        lp.connect(env);
        env.connect(dest);
        osc.onended = () => {
          osc.disconnect(); overtone.disconnect(); otGain.disconnect(); lp.disconnect(); env.disconnect();
        };
        osc.start(onset); overtone.start(onset);
        osc.stop(onset + sustain + 0.5); overtone.stop(onset + sustain + 0.5);
      } catch { /* ignore */ }
    });
  }

  private triggerSoftPulse(ctx: AudioContext, dest: AudioNode, isAccent: boolean): void {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isAccent ? 115 : 88, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(isAccent ? 0.16 : 0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(now);
      osc.stop(now + 0.2);
    } catch { /* ignore */ }
  }

  private scheduleProgression(
    channel: NoiseChannelId,
    ctx: AudioContext,
    dest: AudioNode,
    chords: number[][],
    intervalMs: number,
    opts: { wave?: OscillatorType; cutoff?: number; peak?: number; sustain?: number; spread?: number; withPulse?: boolean } = {},
  ): void {
    let idx = 0;
    this.triggerChord(ctx, dest, chords, idx++, opts);
    if (opts.withPulse) this.triggerSoftPulse(ctx, dest, true);
    this.schedulerId = window.setInterval(() => {
      if (this.currentChannel === channel && this.ctx && this.masterGain) {
        this.triggerChord(this.ctx, this.masterGain, chords, idx, opts);
        if (opts.withPulse) this.triggerSoftPulse(this.ctx, this.masterGain, idx % 2 === 0);
        idx += 1;
      }
    }, intervalMs);
  }

  public start(channel: NoiseChannelId, volume: number, muted: boolean): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.stopSource();

    const master = ctx.createGain();
    const target = muted ? 0 : Math.min(1, Math.max(0, volume)) * 0.5;
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.22);
    master.connect(ctx.destination);
    this.masterGain = master;

    switch (channel) {
      // Original 13
      case 'white': this.addNoiseLayer(ctx, master, 'white', 0.72); break;
      case 'pink': this.addNoiseLayer(ctx, master, 'pink', 0.95); break;
      case 'brown': this.addNoiseLayer(ctx, master, 'brown', 0.95); break;
      case 'heavy-rain':
        this.addNoiseLayer(ctx, master, 'pink', 0.92, { type: 'lowpass', frequency: 2400 });
        this.addNoiseLayer(ctx, master, 'white', 0.24, { type: 'highpass', frequency: 2800 });
        this.addNoiseLayer(ctx, master, 'brown', 0.36, { type: 'lowpass', frequency: 420 });
        break;
      case 'light-rain':
        this.addNoiseLayer(ctx, master, 'pink', 0.52, { type: 'bandpass', frequency: 1900, Q: 0.6 });
        this.addNoiseLayer(ctx, master, 'white', 0.14, { type: 'highpass', frequency: 3400 });
        break;
      case 'thunderstorm':
        this.addNoiseLayer(ctx, master, 'pink', 0.85, { type: 'lowpass', frequency: 2100 });
        this.addNoiseLayer(ctx, master, 'brown', 0.44, { type: 'lowpass', frequency: 360 });
        this.triggerThunder(ctx, master);
        this.schedulerId = window.setInterval(() => {
          if (this.currentChannel === 'thunderstorm' && this.ctx && this.masterGain && Math.random() < 0.72) {
            this.triggerThunder(this.ctx, this.masterGain);
          }
        }, 7200);
        break;
      case 'fireplace':
        this.addNoiseLayer(ctx, master, 'brown', 0.72, { type: 'lowpass', frequency: 280 });
        this.addNoiseLayer(ctx, master, 'crackle', 0.48, { type: 'bandpass', frequency: 1800, Q: 0.8 }, 5);
        break;
      case 'coffee-shop':
        this.addNoiseLayer(ctx, master, 'murmur', 0.85, { type: 'bandpass', frequency: 580, Q: 0.55 }, 6);
        this.addNoiseLayer(ctx, master, 'pink', 0.26, { type: 'lowpass', frequency: 900 });
        break;
      case 'library':
        this.addNoiseLayer(ctx, master, 'brown', 0.34, { type: 'lowpass', frequency: 240 });
        this.addNoiseLayer(ctx, master, 'pink', 0.18, { type: 'bandpass', frequency: 750, Q: 0.7 });
        this.addNoiseLayer(ctx, master, 'crackle', 0.08, { type: 'highpass', frequency: 2600 }, 6);
        break;
      case 'exam-hall':
        this.addNoiseLayer(ctx, master, 'brown', 0.36, { type: 'lowpass', frequency: 190 });
        this.addNoiseLayer(ctx, master, 'pink', 0.22, { type: 'bandpass', frequency: 520, Q: 0.9 });
        break;
      case 'room-fan':
        this.addNoiseLayer(ctx, master, 'brown', 0.68, { type: 'lowpass', frequency: 340 });
        this.addNoiseLayer(ctx, master, 'pink', 0.42, { type: 'bandpass', frequency: 420, Q: 1.2 }, 4, { rateHz: 1.6, depth: 0.14 });
        break;
      case 'airport':
        this.addNoiseLayer(ctx, master, 'brown', 0.58, { type: 'lowpass', frequency: 260 });
        this.addNoiseLayer(ctx, master, 'murmur', 0.45, { type: 'bandpass', frequency: 480, Q: 0.5 }, 6);
        this.addNoiseLayer(ctx, master, 'pink', 0.2, { type: 'bandpass', frequency: 1300, Q: 0.8 });
        break;
      case 'ambient-piano':
        this.addNoiseLayer(ctx, master, 'brown', 0.14, { type: 'lowpass', frequency: 220 });
        this.scheduleProgression('ambient-piano', ctx, master, [
          [174.61, 220.0, 261.63, 329.63], [146.83, 220.0, 261.63, 349.23],
          [130.81, 196.0, 246.94, 329.63], [196.0, 246.94, 293.66, 392.0],
        ], 5200, { cutoff: 1100, peak: 0.11, sustain: 4.4, spread: 0.14 });
        break;

      // A. Lo-fi (5 distinct progressions, keys, tempos)
      case 'lofi-midnight-tape':
        this.addNoiseLayer(ctx, master, 'crackle', 0.16, { type: 'bandpass', frequency: 2400, Q: 1.0 }, 5);
        this.scheduleProgression(channel, ctx, master, [
          [130.81, 155.56, 196.0, 233.08], [116.54, 146.83, 174.61, 220.0],
          [110.0, 130.81, 164.81, 196.0], [130.81, 155.56, 174.61, 220.0],
        ], 3300, { wave: 'triangle', cutoff: 780, peak: 0.11, sustain: 2.8, spread: 0.06, withPulse: true });
        break;
      case 'lofi-rainy-desk':
        this.addNoiseLayer(ctx, master, 'pink', 0.24, { type: 'bandpass', frequency: 1600, Q: 0.7 });
        this.scheduleProgression(channel, ctx, master, [
          [164.81, 196.0, 246.94, 293.66], [146.83, 185.0, 220.0, 261.63],
          [130.81, 164.81, 196.0, 246.94], [123.47, 146.83, 185.0, 220.0],
        ], 4000, { wave: 'sine', cutoff: 980, peak: 0.12, sustain: 3.4, spread: 0.1 });
        break;
      case 'lofi-warm-rhodes':
        this.addNoiseLayer(ctx, master, 'brown', 0.16, { type: 'lowpass', frequency: 260 });
        this.scheduleProgression(channel, ctx, master, [
          [196.0, 246.94, 293.66, 369.99], [164.81, 207.65, 246.94, 329.63],
          [174.61, 220.0, 261.63, 329.63], [146.83, 185.0, 220.0, 293.66],
        ], 3600, { wave: 'triangle', cutoff: 640, peak: 0.11, sustain: 3.1, spread: 0.08, withPulse: true });
        break;
      case 'lofi-dusty-vinyl':
        this.addNoiseLayer(ctx, master, 'crackle', 0.26, { type: 'highpass', frequency: 2100 }, 6);
        this.scheduleProgression(channel, ctx, master, [
          [155.56, 185.0, 233.08, 277.18], [138.59, 174.61, 207.65, 246.94],
          [123.47, 155.56, 185.0, 233.08], [146.83, 174.61, 220.0, 261.63],
        ], 4400, { wave: 'triangle', cutoff: 580, peak: 0.1, sustain: 3.8, spread: 0.16 });
        break;
      case 'lofi-slow-walk':
        this.addNoiseLayer(ctx, master, 'pink', 0.12, { type: 'lowpass', frequency: 600 });
        this.scheduleProgression(channel, ctx, master, [
          [110.0, 164.81, 196.0, 246.94], [130.81, 196.0, 246.94, 293.66],
          [146.83, 174.61, 220.0, 261.63], [123.47, 164.81, 196.0, 246.94],
        ], 3100, { wave: 'sine', cutoff: 720, peak: 0.12, sustain: 2.6, spread: 0.05, withPulse: true });
        break;

      // B. Classical (4 distinct voices & arrangements)
      case 'classical-nocturne':
        this.scheduleProgression(channel, ctx, master, [
          [196.0, 233.08, 293.66], [174.61, 220.0, 261.63],
          [155.56, 196.0, 233.08], [146.83, 185.0, 220.0],
        ], 5600, { wave: 'triangle', cutoff: 1400, peak: 0.11, sustain: 5.0, spread: 0.34 });
        break;
      case 'classical-strings':
        this.addDronePad(ctx, master, [130.81, 196.0, 261.63, 329.63], 'sawtooth', 0.18, 420, 0.08);
        break;
      case 'classical-adagio':
        this.addDronePad(ctx, master, [110.0, 164.81, 220.0], 'triangle', 0.22, 340, 0.06);
        this.scheduleProgression(channel, ctx, master, [
          [220.0, 261.63, 329.63], [196.0, 246.94, 293.66],
        ], 6800, { wave: 'sine', cutoff: 820, peak: 0.08, sustain: 5.8, spread: 0.5 });
        break;
      case 'classical-harp':
        this.scheduleProgression(channel, ctx, master, [
          [261.63, 329.63, 392.0, 523.25], [220.0, 261.63, 329.63, 440.0],
          [174.61, 261.63, 349.23, 440.0], [196.0, 246.94, 293.66, 392.0],
        ], 4200, { wave: 'sine', cutoff: 1900, peak: 0.09, sustain: 3.4, spread: 0.28 });
        break;

      // C. Noise & Nature (5 distinct environmental beds)
      case 'nature-rainfall':
        this.addNoiseLayer(ctx, master, 'pink', 0.72, { type: 'bandpass', frequency: 1450, Q: 0.45 });
        this.addNoiseLayer(ctx, master, 'droplets', 0.28, { type: 'highpass', frequency: 2600 }, 5);
        break;
      case 'nature-monsoon':
        this.addNoiseLayer(ctx, master, 'pink', 0.88, { type: 'lowpass', frequency: 1950 });
        this.addNoiseLayer(ctx, master, 'brown', 0.52, { type: 'lowpass', frequency: 310 }, 6, { rateHz: 0.14, depth: 0.28 });
        this.addNoiseLayer(ctx, master, 'droplets', 0.32, { type: 'bandpass', frequency: 3100, Q: 0.7 }, 5);
        break;
      case 'nature-river-stream':
        this.addNoiseLayer(ctx, master, 'pink', 0.62, { type: 'bandpass', frequency: 980, Q: 0.8 }, 5, { rateHz: 0.55, depth: 0.25 });
        this.addNoiseLayer(ctx, master, 'white', 0.22, { type: 'bandpass', frequency: 2400, Q: 1.4 }, 4, { rateHz: 1.15, depth: 0.32 });
        break;
      case 'nature-forest-breeze':
        this.addNoiseLayer(ctx, master, 'pink', 0.48, { type: 'bandpass', frequency: 1100, Q: 0.55 }, 6, { rateHz: 0.18, depth: 0.38 });
        this.addNoiseLayer(ctx, master, 'brown', 0.28, { type: 'lowpass', frequency: 240 }, 6, { rateHz: 0.09, depth: 0.3 });
        break;
      case 'nature-canyon-wind':
        this.addNoiseLayer(ctx, master, 'pink', 0.56, { type: 'bandpass', frequency: 420, Q: 2.2 }, 6, { rateHz: 0.11, depth: 0.48 });
        this.addNoiseLayer(ctx, master, 'brown', 0.4, { type: 'lowpass', frequency: 180 }, 6, { rateHz: 0.07, depth: 0.35 });
        break;

      // D. Ambient (4 distinct atmospheric worlds)
      case 'ambient-deep-drift':
        this.addDronePad(ctx, master, [65.41, 98.0, 131.1], 'sine', 0.28, 280, 0.05);
        this.addNoiseLayer(ctx, master, 'brown', 0.18, { type: 'lowpass', frequency: 160 });
        break;
      case 'ambient-orbital':
        this.addDronePad(ctx, master, [110.0, 165.1, 220.4, 330.0], 'sine', 0.22, 620, 0.04);
        break;
      case 'ambient-cinema-pad':
        this.addDronePad(ctx, master, [146.83, 220.0, 293.66, 369.99], 'triangle', 0.2, 540, 0.07);
        break;
      case 'ambient-twilight-mist':
        this.addDronePad(ctx, master, [123.47, 185.0, 246.94], 'sine', 0.2, 480, 0.06);
        this.addNoiseLayer(ctx, master, 'pink', 0.14, { type: 'bandpass', frequency: 720, Q: 0.6 }, 6);
        break;

      // E. Frequency-inspired (5 gentle low-intensity tone beds; no medical claims)
      case 'freq-40hz-hum':
        this.addDronePad(ctx, master, [40, 80, 120], 'sine', 0.22, 220, 0.05);
        this.addNoiseLayer(ctx, master, 'brown', 0.1, { type: 'lowpass', frequency: 140 });
        break;
      case 'freq-174hz-calm':
        this.addDronePad(ctx, master, [174, 348], 'sine', 0.2, 420, 0.04);
        break;
      case 'freq-285hz-soft':
        this.addDronePad(ctx, master, [285, 142.5], 'sine', 0.16, 520, 0.05);
        break;
      case 'freq-432hz-warm':
        this.addDronePad(ctx, master, [216, 432], 'sine', 0.16, 680, 0.04);
        break;
      case 'freq-528hz-glass':
        this.addDronePad(ctx, master, [264, 528], 'sine', 0.12, 860, 0.03);
        break;

      // F. Additional Atmospheric Collection (4 tracks)
      case 'atmos-hearth-embers':
        this.addNoiseLayer(ctx, master, 'brown', 0.64, { type: 'lowpass', frequency: 210 });
        this.addNoiseLayer(ctx, master, 'crackle', 0.34, { type: 'bandpass', frequency: 1400, Q: 1.0 }, 5);
        break;
      case 'atmos-ocean-waves':
        this.addNoiseLayer(ctx, master, 'brown', 0.72, { type: 'lowpass', frequency: 320 }, 6, { rateHz: 0.12, depth: 0.55 });
        this.addNoiseLayer(ctx, master, 'pink', 0.36, { type: 'bandpass', frequency: 920, Q: 0.5 }, 6, { rateHz: 0.12, depth: 0.5 });
        break;
      case 'atmos-night-crickets':
        this.addNoiseLayer(ctx, master, 'brown', 0.16, { type: 'lowpass', frequency: 180 });
        this.addDronePad(ctx, master, [3950, 4080], 'sine', 0.025, 4800, 3.2);
        break;
      case 'atmos-window-drizzle':
        this.addNoiseLayer(ctx, master, 'pink', 0.42, { type: 'lowpass', frequency: 1400 });
        this.addNoiseLayer(ctx, master, 'droplets', 0.44, { type: 'bandpass', frequency: 2100, Q: 1.2 }, 5);
        break;
    }

    this.currentChannel = channel;
    return true;
  }

  public setGain(volume: number, muted: boolean): void {
    if (!this.ctx || !this.masterGain) return;
    const target = muted ? 0 : Math.min(1, Math.max(0, volume)) * 0.5;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  public stop(): void {
    this.stopSource();
    this.currentChannel = null;
  }

  public getActiveChannel(): NoiseChannelId | null {
    return this.currentChannel;
  }

  private stopSource(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    for (const src of this.activeSources) {
      try { src.stop(); } catch { /* ignore */ }
    }
    this.activeSources = [];
    for (const node of this.activeNodes) {
      try { node.disconnect(); } catch { /* ignore */ }
    }
    this.activeNodes = [];
    if (this.masterGain) {
      try { this.masterGain.disconnect(); } catch { /* ignore */ }
      this.masterGain = null;
    }
  }

  /** Tactile mechanical clock-latch click when starting/resuming a session (no per-second tick). */
  public playClockStart(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const peak = Math.min(1, Math.max(0.05, volume)) * 0.28;
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(peak, now + 0.004);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      const osc2 = ctx.createOscillator();
      const osc2Gain = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(760, now + 0.048);
      osc2.frequency.exponentialRampToValueAtTime(320, now + 0.088);
      osc2Gain.gain.setValueAtTime(0.0001, now + 0.048);
      osc2Gain.gain.linearRampToValueAtTime(peak * 0.52, now + 0.052);
      osc2Gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.092);
      osc2.connect(osc2Gain);
      osc2Gain.connect(ctx.destination);
      osc.onended = () => { osc.disconnect(); oscGain.disconnect(); };
      osc2.onended = () => { osc2.disconnect(); osc2Gain.disconnect(); };
      osc.start(now); osc.stop(now + 0.065);
      osc2.start(now + 0.048); osc2.stop(now + 0.1);
    } catch { /* ignore */ }
  }

  /** Soft damped mechanical click when pausing or stopping a session. */
  public playClockStop(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const peak = Math.min(1, Math.max(0.05, volume)) * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.05);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch { /* ignore */ }
  }

  public playChime(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(396, ctx.currentTime + 0.85);
      const peak = Math.min(1, Math.max(0, volume)) * 0.22;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.15);
    } catch { /* ignore */ }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.buffers.clear();
    }
  }
}

export const ambientNoiseEngine = new AmbientNoiseEngine();

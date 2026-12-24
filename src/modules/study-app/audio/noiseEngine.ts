import type { NoiseChannelId } from '../types/domain';

export type AmbientCategory = 'Nature' | 'Spaces' | 'Noise' | 'Music';

export interface IAmbientChannelMeta {
  id: NoiseChannelId;
  title: string;
  subtitle: string;
  category: AmbientCategory;
}

export const AMBIENT_CHANNELS: readonly IAmbientChannelMeta[] = [
  // Nature
  { id: 'heavy-rain', title: 'Heavy Rain', subtitle: 'Dense steady downpour', category: 'Nature' },
  { id: 'thunderstorm', title: 'Thunderstorm', subtitle: 'Rain with distant rumbles', category: 'Nature' },
  { id: 'light-rain', title: 'Light Rain', subtitle: 'Soft window drizzle', category: 'Nature' },
  { id: 'fireplace', title: 'Fireplace', subtitle: 'Warm hearth & gentle crackle', category: 'Nature' },
  // Spaces
  { id: 'coffee-shop', title: 'Coffee Shop', subtitle: 'Soft filtered murmur bed', category: 'Spaces' },
  { id: 'library', title: 'Library Ambience', subtitle: 'Hushed quiet room tone', category: 'Spaces' },
  { id: 'exam-hall', title: 'Exam Hall', subtitle: 'Calm airy hall stillness', category: 'Spaces' },
  { id: 'room-fan', title: 'Room Fan', subtitle: 'Steady modulated airflow', category: 'Spaces' },
  { id: 'airport', title: 'Airport Terminal', subtitle: 'Distant wide terminal wash', category: 'Spaces' },
  // Noise
  { id: 'pink', title: 'Pink Noise', subtitle: 'Balanced -3 dB/oct mask', category: 'Noise' },
  { id: 'brown', title: 'Brown Noise', subtitle: 'Deep low-frequency rumble', category: 'Noise' },
  { id: 'white', title: 'White Noise', subtitle: 'Even classic sound mask', category: 'Noise' },
  // Music
  { id: 'ambient-piano', title: 'Ambient Piano', subtitle: 'Slow original felt-piano chords', category: 'Music' },
] as const;

export function getAmbientChannelMeta(id: NoiseChannelId | null): IAmbientChannelMeta | null {
  if (!id) return null;
  return AMBIENT_CHANNELS.find((c) => c.id === id) ?? null;
}

/**
 * Local Web Audio API ambient sound engine & subtle mechanical clock SFX.
 * Zero external streaming URLs, zero copyrighted audio, clean teardown on stop/dispose.
 */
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

  private applyCrossFade(data: Float32Array, sampleRate: number, seconds = 0.15): void {
    const fadeSamples = Math.min(Math.floor(sampleRate * seconds), Math.floor(data.length / 4));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = data.length - fadeSamples + i;
      data[tailIdx] = data[tailIdx]! * (1 - t) + data[i]! * t;
    }
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    key: 'white' | 'pink' | 'brown' | 'crackle' | 'murmur',
    durationSec = 4,
  ): AudioBuffer {
    const cacheKey = `${key}-${durationSec}`;
    const cached = this.buffers.get(cacheKey);
    if (cached) return cached;

    const length = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (key === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.34;
      }
    } else if (key === 'pink') {
      // Paul Kellet refined pink noise filter (-3 dB/octave)
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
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
      // Sparse soft wood crackles for Fireplace & subtle paper texture
      let decay = 0;
      for (let i = 0; i < length; i++) {
        if (Math.random() < 0.00055) {
          decay = 0.45 + Math.random() * 0.55;
        }
        data[i] = decay > 0.002 ? (Math.random() * 2 - 1) * decay : 0;
        decay *= 0.965;
      }
    } else {
      // Modulated soft crowd murmur bed
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const t = i / ctx.sampleRate;
        const swell =
          0.62 +
          0.22 * Math.sin(t * Math.PI * 0.5) +
          0.16 * Math.sin(t * Math.PI * 1.25 + 1.1);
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
    kind: 'white' | 'pink' | 'brown' | 'crackle' | 'murmur',
    gainLevel: number,
    filter?: { type: BiquadFilterType; frequency: number; Q?: number },
    durationSec = 4,
  ): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, kind, durationSec);
    src.loop = true;

    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(gainLevel, ctx.currentTime);

    if (filter) {
      const bq = ctx.createBiquadFilter();
      bq.type = filter.type;
      bq.frequency.setValueAtTime(filter.frequency, ctx.currentTime);
      if (filter.Q !== undefined) bq.Q.setValueAtTime(filter.Q, ctx.currentTime);
      src.connect(bq);
      bq.connect(layerGain);
      this.activeNodes.push(bq);
    } else {
      src.connect(layerGain);
    }

    layerGain.connect(dest);
    src.start();
    this.activeSources.push(src);
    this.activeNodes.push(src, layerGain);
    return src;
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
      src.onended = () => {
        src.disconnect();
        lp.disconnect();
        env.disconnect();
      };
      src.start(now);
      src.stop(now + 5.0);
    } catch {
      // Ignore transient thunder failure
    }
  }

  private triggerPianoChord(ctx: AudioContext, dest: AudioNode, chordIndex: number): void {
    // Original calm pentatonic/maj7 ambient progression (zero copyrighted melodies)
    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 220.0, 261.63, 349.23], // Dm7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
    ];
    const notes = chords[chordIndex % chords.length]!;
    const now = ctx.currentTime;

    notes.forEach((freq, i) => {
      try {
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();

        const onset = now + i * 0.14;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, onset);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2, onset);

        const otGain = ctx.createGain();
        otGain.gain.setValueAtTime(0.14, onset);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1100, onset);
        lp.frequency.exponentialRampToValueAtTime(340, onset + 4.4);

        env.gain.setValueAtTime(0.0001, onset);
        env.gain.linearRampToValueAtTime(0.11, onset + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, onset + 4.6);

        osc.connect(lp);
        overtone.connect(otGain);
        otGain.connect(lp);
        lp.connect(env);
        env.connect(dest);

        osc.onended = () => {
          osc.disconnect();
          overtone.disconnect();
          otGain.disconnect();
          lp.disconnect();
          env.disconnect();
        };

        osc.start(onset);
        overtone.start(onset);
        osc.stop(onset + 4.8);
        overtone.stop(onset + 4.8);
      } catch {
        // Ignore transient oscillator errors
      }
    });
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
      case 'white':
        this.addNoiseLayer(ctx, master, 'white', 0.72);
        break;
      case 'pink':
        this.addNoiseLayer(ctx, master, 'pink', 0.95);
        break;
      case 'brown':
        this.addNoiseLayer(ctx, master, 'brown', 0.95);
        break;
      case 'heavy-rain':
        this.addNoiseLayer(ctx, master, 'pink', 0.92, { type: 'lowpass', frequency: 2400 });
        this.addNoiseLayer(ctx, master, 'white', 0.24, { type: 'highpass', frequency: 2800 });
        this.addNoiseLayer(ctx, master, 'brown', 0.36, { type: 'lowpass', frequency: 420 });
        break;
      case 'light-rain':
        this.addNoiseLayer(ctx, master, 'pink', 0.52, { type: 'bandpass', frequency: 1900, Q: 0.6 });
        this.addNoiseLayer(ctx, master, 'white', 0.14, { type: 'highpass', frequency: 3400 });
        break;
      case 'thunderstorm': {
        this.addNoiseLayer(ctx, master, 'pink', 0.85, { type: 'lowpass', frequency: 2100 });
        this.addNoiseLayer(ctx, master, 'brown', 0.44, { type: 'lowpass', frequency: 360 });
        this.triggerThunder(ctx, master);
        this.schedulerId = window.setInterval(() => {
          if (this.currentChannel === 'thunderstorm' && this.ctx && this.masterGain) {
            if (Math.random() < 0.72) this.triggerThunder(this.ctx, this.masterGain);
          }
        }, 7200);
        break;
      }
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
      case 'room-fan': {
        this.addNoiseLayer(ctx, master, 'brown', 0.68, { type: 'lowpass', frequency: 340 });
        const midLayer = this.addNoiseLayer(ctx, master, 'pink', 0.42, {
          type: 'bandpass',
          frequency: 420,
          Q: 1.2,
        });
        // Subtle rhythmic airflow oscillation
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const ampGain = ctx.createGain();
        lfo.frequency.setValueAtTime(1.6, ctx.currentTime);
        lfoGain.gain.setValueAtTime(0.08, ctx.currentTime);
        ampGain.gain.setValueAtTime(0.85, ctx.currentTime);
        midLayer.disconnect();
        midLayer.connect(ampGain);
        ampGain.connect(master);
        lfo.connect(lfoGain);
        lfoGain.connect(ampGain.gain);
        lfo.start();
        this.activeSources.push(lfo);
        this.activeNodes.push(lfo, lfoGain, ampGain);
        break;
      }
      case 'airport':
        this.addNoiseLayer(ctx, master, 'brown', 0.58, { type: 'lowpass', frequency: 260 });
        this.addNoiseLayer(ctx, master, 'murmur', 0.45, { type: 'bandpass', frequency: 480, Q: 0.5 }, 6);
        this.addNoiseLayer(ctx, master, 'pink', 0.2, { type: 'bandpass', frequency: 1300, Q: 0.8 });
        break;
      case 'ambient-piano': {
        let idx = 0;
        this.addNoiseLayer(ctx, master, 'brown', 0.14, { type: 'lowpass', frequency: 220 });
        this.triggerPianoChord(ctx, master, idx++);
        this.schedulerId = window.setInterval(() => {
          if (this.currentChannel === 'ambient-piano' && this.ctx && this.masterGain) {
            this.triggerPianoChord(this.ctx, this.masterGain, idx++);
          }
        }, 5200);
        break;
      }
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
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
    }
    this.activeSources = [];
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    this.activeNodes = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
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

      // Crisp short woody transient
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

      // Tiny second latch echo 48ms later for authentic mechanical feel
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

      osc.onended = () => {
        osc.disconnect();
        oscGain.disconnect();
      };
      osc2.onended = () => {
        osc2.disconnect();
        osc2Gain.disconnect();
      };

      osc.start(now);
      osc.stop(now + 0.065);
      osc2.start(now + 0.048);
      osc2.stop(now + 0.1);
    } catch {
      // Ignore autoplay blocks
    }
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

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch {
      // Ignore autoplay blocks
    }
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

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.15);
    } catch {
      // Ignore audio failures when blocked by autoplay policy
    }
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

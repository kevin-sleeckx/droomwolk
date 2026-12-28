// Local Web Audio API synthesizer for melatonin-safe sleep sounds.
// No external audio files or network calls needed.

export type SoundChannelId = 'brown' | 'rain' | 'lullaby';

class SleepAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private brownGain: GainNode | null = null;
  private brownSource: AudioBufferSourceNode | null = null;

  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;

  private lullabyGain: GainNode | null = null;
  private lullabyTimer: number | null = null;
  private lullabyStep = 0;

  private volumes: Record<SoundChannelId, number> = {
    brown: 0.45,
    rain: 0.35,
    lullaby: 0.35,
  };

  private active: Record<SoundChannelId, boolean> = {
    brown: false,
    rain: false,
    lullaby: false,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    return buffer;
  }

  private createPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private startBrown() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.brownSource) return;

    const source = ctx.createBufferSource();
    source.buffer = this.createBrownNoiseBuffer(ctx);
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, this.volumes.brown * 0.55), ctx.currentTime + 0.6);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.brownSource = source;
    this.brownGain = gain;
  }

  private stopBrown() {
    if (!this.ctx || !this.brownSource || !this.brownGain) return;
    const src = this.brownSource;
    const g = this.brownGain;
    this.brownSource = null;
    this.brownGain = null;
    try {
      g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      window.setTimeout(() => {
        try { src.stop(); } catch { /* noop */ }
        try { src.disconnect(); } catch { /* noop */ }
      }, 450);
    } catch { /* noop */ }
  }

  private startRain() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.rainSource) return;

    const source = ctx.createBufferSource();
    source.buffer = this.createPinkNoiseBuffer(ctx);
    source.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 420;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, this.volumes.rain * 0.5), ctx.currentTime + 0.6);

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.rainSource = source;
    this.rainGain = gain;
  }

  private stopRain() {
    if (!this.ctx || !this.rainSource || !this.rainGain) return;
    const src = this.rainSource;
    const g = this.rainGain;
    this.rainSource = null;
    this.rainGain = null;
    try {
      g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      window.setTimeout(() => {
        try { src.stop(); } catch { /* noop */ }
        try { src.disconnect(); } catch { /* noop */ }
      }, 450);
    } catch { /* noop */ }
  }

  private playMusicBoxNote(freq: number, duration: number, softLevel: number) {
    const ctx = this.ctx;
    if (!ctx || !this.lullabyGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Subtle music-box chime overtone
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.06, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(softLevel, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.lullabyGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  private startLullaby() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.lullabyTimer !== null) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, this.volumes.lullaby * 0.45), ctx.currentTime);
    gain.connect(this.masterGain);
    this.lullabyGain = gain;

    // Gentle pentatonic music-box pattern in F major (warm, dreamy, no sharp tones)
    const melody: (number | null)[] = [
      349.23, 440.0, 523.25, 440.0,
      587.33, null, 523.25, 440.0,
      392.0, 440.0, 523.25, null,
      349.23, null, 293.66, 349.23,
    ];
    const bass: (number | null)[] = [
      174.61, null, null, null,
      146.83, null, null, null,
      196.0, null, null, null,
      174.61, null, null, null,
    ];

    const stepMs = 1150;
    const playStep = () => {
      if (!this.active.lullaby) return;
      const idx = this.lullabyStep % melody.length;
      const note = melody[idx];
      const bassNote = bass[idx];
      if (note) {
        this.playMusicBoxNote(note, 2.8, 0.24);
      }
      if (bassNote) {
        this.playMusicBoxNote(bassNote, 3.8, 0.14);
      }
      this.lullabyStep += 1;
    };

    playStep();
    this.lullabyTimer = window.setInterval(playStep, stepMs);
  }

  private stopLullaby() {
    if (this.lullabyTimer !== null) {
      window.clearInterval(this.lullabyTimer);
      this.lullabyTimer = null;
    }
    if (this.ctx && this.lullabyGain) {
      const g = this.lullabyGain;
      this.lullabyGain = null;
      try {
        g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
      } catch { /* noop */ }
    }
  }

  public setChannelActive(channel: SoundChannelId, enabled: boolean) {
    this.active[channel] = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.2);
    }
    if (channel === 'brown') {
      if (enabled) this.startBrown();
      else this.stopBrown();
    } else if (channel === 'rain') {
      if (enabled) this.startRain();
      else this.stopRain();
    } else if (channel === 'lullaby') {
      if (enabled) this.startLullaby();
      else this.stopLullaby();
    }
  }

  public setChannelVolume(channel: SoundChannelId, value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this.volumes[channel] = clamped;
    if (!this.ctx) return;

    if (channel === 'brown' && this.brownGain) {
      this.brownGain.gain.setTargetAtTime(Math.max(0.0001, clamped * 0.55), this.ctx.currentTime, 0.08);
    } else if (channel === 'rain' && this.rainGain) {
      this.rainGain.gain.setTargetAtTime(Math.max(0.0001, clamped * 0.5), this.ctx.currentTime, 0.08);
    } else if (channel === 'lullaby' && this.lullabyGain) {
      this.lullabyGain.gain.setTargetAtTime(Math.max(0.0001, clamped * 0.45), this.ctx.currentTime, 0.08);
    }
  }

  private lastChimeTime = 0;

  public playSoftChime(normalizedY: number) {
    const nowMs = Date.now();
    // Gentle throttle so dragging stays serene and never chaotic
    if (nowMs - this.lastChimeTime < 140) return;
    this.lastChimeTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    // Warm F-major pentatonic scale (low at bottom, high at top)
    const scale = [261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46];
    const clamped = Math.max(0, Math.min(1, 1 - normalizedY));
    const freq = scale[Math.min(scale.length - 1, Math.floor(clamped * scale.length))];

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.06, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    osc.connect(env);
    env.connect(this.masterGain ?? ctx.destination);

    osc.start(now);
    osc.stop(now + 1.2);
  }

  public stopAll() {
    this.active = { brown: false, rain: false, lullaby: false };
    this.stopBrown();
    this.stopRain();
    this.stopLullaby();
  }
}

export const sleepAudio = new SleepAudioEngine();

export type ArenaMusicId = 'cny_festival' | 'mahabharata' | 'neon_dojo' | 'glacier_peak';

class ArenaMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timerId: number | null = null;
  private currentArena: ArenaMusicId = 'cny_festival';
  private step = 0;
  private active = false;

  private ensureContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.32, this.ctx.currentTime);

        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        // Pre-build noise buffer for gong shimmer, cymbals, snares, and temple blocks
        const length = Math.floor(this.ctx.sampleRate * 0.45);
        const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    attack = 0.01,
    filterFreq?: number,
    detuneCents = 0
  ) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detuneCents !== 0) {
      osc.detune.setValueAtTime(detuneCents, now);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (filterFreq) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playDrum(startFreq: number, endFreq: number, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.68);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playNoiseHit(duration: number, volume: number, highpassFreq: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpassFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  private tickChineseNewYear(step: number) {
    // Festive Chinese Major Pentatonic (C5 D5 E5 G5 A5 C6) — Guzheng pluck + Erhu harmony + Lion-Dance Taiko & Gong
    const melody: Array<number | null> = [
      523.25, 659.25, 783.99, 659.25,
      880.0,  783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99,
      1046.5, 880.0,  783.99, 659.25,
      880.0,  1046.5, 880.0,  783.99,
      659.25, 783.99, 659.25, 587.33,
      523.25, 659.25, 587.33, 440.0,
      523.25, null,   783.99, 659.25,
    ];
    const erhuHarmony: Array<number | null> = [
      261.63, null, null, null, 329.63, null, null, null,
      392.0,  null, null, null, 440.0,  null, null, null,
      392.0,  null, null, null, 329.63, null, null, null,
      293.66, null, 392.0, null, 261.63, null, null, null,
    ];

    const i = step % melody.length;
    const note = melody[i];
    if (note) {
      // Plucked Guzheng sound (triangle fundamental + shimmering octave overtone)
      this.playTone(note, 0.3, 'triangle', 0.36, 0.005, 3200);
      this.playTone(note * 2, 0.14, 'sine', 0.11, 0.004);
    }

    const harm = erhuHarmony[i];
    if (harm) {
      // Expressive bowed Erhu swell
      this.playTone(harm, 0.65, 'sawtooth', 0.14, 0.06, 1300, 6);
      this.playTone(harm * 0.5, 0.55, 'triangle', 0.24, 0.015, 650);
    }

    // Lion-Dance Taiko Drum + Brass Gong & Cymbals
    if (i % 4 === 0) {
      this.playDrum(128, 44, 0.24, 0.5);
    }
    if (i % 8 === 6 || i % 8 === 3) {
      this.playDrum(168, 72, 0.14, 0.3);
    }
    if (i === 0 || i === 16) {
      // Resonant Festival Brass Gong crash
      this.playTone(196.0, 0.85, 'sine', 0.2, 0.01);
      this.playTone(261.63, 0.72, 'triangle', 0.14, 0.01, 1400, 14);
      this.playNoiseHit(0.32, 0.2, 2200);
    } else if (i % 4 === 2) {
      // Crisp Lion-Dance Cymbal / Clapper strike
      this.playNoiseHit(0.065, 0.12, 3900);
    }
  }

  private tickMahabharata(step: number) {
    // Epic Kurukshetra Heroic Raga (Bhairav / Veer Ras) + War Conch (Shankha) + Tanpura Drone + War Dhol
    const lead: Array<number | null> = [
      293.66, null,   369.99, 440.0,
      466.16, 440.0,  369.99, 311.13,
      293.66, 311.13, 369.99, 440.0,
      587.33, 554.37, 466.16, 440.0,
      587.33, null,   466.16, 587.33,
      466.16, 440.0,  369.99, 311.13,
      369.99, 440.0,  466.16, 369.99,
      293.66, null,   293.66, null,
    ];

    const i = step % lead.length;
    const note = lead[i];

    // Deep Tanpura Fifth Drone (D2 + A2 + D3)
    if (i % 8 === 0) {
      this.playTone(73.42, 1.65, 'sawtooth', 0.22, 0.08, 340);
      this.playTone(110.0, 1.55, 'triangle', 0.16, 0.1, 520);
      this.playTone(146.83, 1.3, 'sine', 0.1, 0.12);
    }

    // Heroic Sitar / Shehnai battle melody with resonant fifth harmonic
    if (note) {
      this.playTone(note, 0.34, 'sawtooth', 0.26, 0.014, 1750);
      this.playTone(note, 0.28, 'triangle', 0.16, 0.01, 2200, -8);
      this.playTone(note * 1.5, 0.18, 'sine', 0.08, 0.018);
    }

    // Thunderous Kurukshetra War Dhol & Nagara percussion
    if (i % 4 === 0 || i % 8 === 3) {
      this.playDrum(112, 38, 0.28, 0.56);
    }
    if (i % 4 === 2 || i % 8 === 7) {
      this.playDrum(255, 132, 0.1, 0.3);
      this.playNoiseHit(0.065, 0.14, 2100);
    }
    if (i % 16 === 14 || i % 16 === 15) {
      // War drum roll flourish into next phrase
      this.playDrum(160, 68, 0.12, 0.34);
    }

    // Sacred War Conch (Shankha) call at phrase opening
    if (i === 0 || i === 16) {
      this.playTone(293.66, 1.05, 'triangle', 0.22, 0.14, 1100);
      this.playTone(587.33, 0.85, 'sine', 0.1, 0.18);
    }
  }

  private tickNeonDojo(step: number) {
    // High-energy Arcade Fighting Synthwave in D Minor
    const bass: number[] = [
      73.42, 73.42, 146.83, 73.42,
      87.31, 87.31, 174.61, 87.31,
      98.0,  98.0,  196.0,  98.0,
      65.41, 65.41, 130.81, 110.0,
    ];
    const lead: Array<number | null> = [
      293.66, 349.23, 440.0,  587.33,
      523.25, 440.0,  349.23, 440.0,
      392.0,  440.0,  523.25, 659.25,
      587.33, 523.25, 440.0,  392.0,
      587.33, null,   523.25, 440.0,
      349.23, 440.0,  523.25, 440.0,
      440.0,  392.0,  349.23, 329.63,
      293.66, null,   440.0,  523.25,
    ];

    const i = step % 32;
    const b = bass[i % bass.length];
    this.playTone(b, 0.18, 'sawtooth', 0.3, 0.005, 620);

    const a = lead[i];
    if (a) {
      this.playTone(a, 0.2, 'square', 0.17, 0.006, 2200);
      this.playTone(a * 0.5, 0.18, 'sawtooth', 0.1, 0.008, 1200, 7);
    }

    // Punchy Arcade Kick + Crisp Snare + Driving Hi-Hat
    if (i % 4 === 0) {
      this.playDrum(145, 38, 0.17, 0.52);
    }
    if (i % 4 === 2) {
      this.playNoiseHit(0.12, 0.22, 1500);
      this.playDrum(195, 92, 0.08, 0.2);
    }
    if (i % 2 === 1) {
      this.playNoiseHit(0.04, 0.08, 6200);
    }
  }

  private tickGlacierPeak(step: number) {
    // Icy Arctic Dragon Peak in F# Minor: Crystalline Frost Bells + Sub-Zero Drone + Crisp Ice Shatter Hats
    const frostLead: Array<number | null> = [
      369.99, 440.0,  554.37, 659.25,
      739.99, 659.25, 554.37, 440.0,
      369.99, 493.88, 554.37, 739.99,
      880.0,  739.99, 659.25, 554.37,
      493.88, 554.37, 659.25, 739.99,
      880.0,  987.77, 880.0,  739.99,
      659.25, 554.37, 493.88, 440.0,
      369.99, null,   554.37, 739.99,
    ];
    const arcticBass: Array<number | null> = [
      92.5, null, null, null, 92.5, null, 110.0, null,
      82.41, null, null, null, 82.41, null, 92.5, null,
      73.42, null, null, null, 92.5, null, 110.0, null,
      82.41, null, 92.5, null, 73.42, null, null, null,
    ];

    const i = step % 32;
    const chime = frostLead[i];
    if (chime) {
      this.playTone(chime, 0.28, 'sine', 0.24, 0.004);
      this.playTone(chime * 2, 0.16, 'triangle', 0.09, 0.004, 4800, 9);
    }

    const sub = arcticBass[i];
    if (sub) {
      this.playTone(sub, 0.45, 'sawtooth', 0.22, 0.02, 420);
      this.playTone(sub * 2, 0.38, 'triangle', 0.14, 0.02, 650);
    }

    if (i % 4 === 0) {
      this.playDrum(118, 36, 0.22, 0.48);
    }
    if (i % 4 === 2) {
      this.playNoiseHit(0.08, 0.15, 3200);
    }
    if (i === 0 || i === 16) {
      this.playTone(1108.73, 0.55, 'sine', 0.08, 0.01);
    }
  }

  private getStepIntervalMs(arena: ArenaMusicId): number {
    if (arena === 'cny_festival') return 205;
    if (arena === 'mahabharata') return 220;
    if (arena === 'glacier_peak') return 195;
    return 180;
  }

  private restartLoop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (!this.active) return;

    const runStep = () => {
      if (!this.active) return;
      if (this.currentArena === 'cny_festival') {
        this.tickChineseNewYear(this.step);
      } else if (this.currentArena === 'mahabharata') {
        this.tickMahabharata(this.step);
      } else if (this.currentArena === 'glacier_peak') {
        this.tickGlacierPeak(this.step);
      } else {
        this.tickNeonDojo(this.step);
      }
      this.step = (this.step + 1) % 32;
    };

    runStep();
    this.timerId = window.setInterval(runStep, this.getStepIntervalMs(this.currentArena));
  }

  public start(arena: ArenaMusicId) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(0.32, ctx.currentTime, 0.04);
    }
    const changed = this.currentArena !== arena;
    this.currentArena = arena;
    if (!this.active || changed) {
      this.active = true;
      this.step = 0;
      this.restartLoop();
    }
  }

  public setArena(arena: ArenaMusicId) {
    if (this.currentArena === arena) return;
    this.currentArena = arena;
    if (this.active) {
      this.step = 0;
      this.restartLoop();
    }
  }

  public stop() {
    this.active = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
      } catch {
        // ignore
      }
    }
  }
}

export const arenaMusicPlayer = new ArenaMusicPlayer();

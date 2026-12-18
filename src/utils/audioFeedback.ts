/**
 * Tactile Web Audio UI feedback synthesizer
 * Provides subtle, non-intrusive 'click', 'ping', and 'pop' feedback
 * when users click navigation links, interact with project cards, or toggle controls.
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/** Check if global audio is enabled */
export function isAudioEnabled(): boolean {
  try {
    const saved = localStorage.getItem('arcade-audio-enabled');
    return saved !== null ? saved === 'true' : true;
  } catch {
    return true;
  }
}

let lastClickTimestamp = 0;

/**
 * Subtle tactile mechanical click (tap / switch)
 * Crisp, low-latency, warm transient (~30ms)
 */
export function playUiClick(volume = 0.12) {
  if (!isAudioEnabled()) return;
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs - lastClickTimestamp < 35) return; // Prevent double-triggering
  lastClickTimestamp = nowMs;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    // Dual sweep: fast transient drop from 1400Hz to 380Hz for crisp physical button feel
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.028);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(1.4, now);

    // Fast exponential decay
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // Graceful fallback if audio is blocked
  }
}

/**
 * Card Pull Up Sound
 * Simulates a realistic mechanical lanyard tension recoil,
 * upward cord slide whoosh, and satisfying badge latch snap!
 */
export function playCardPullUpSound(volume = 0.16) {
  if (!isAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Component 1: Upward Cord Recoil Whoosh (220Hz gliding rapidly up to 720Hz)
    const cordOsc = ctx.createOscillator();
    const cordGain = ctx.createGain();
    const cordFilter = ctx.createBiquadFilter();

    cordOsc.type = 'triangle';
    cordOsc.frequency.setValueAtTime(240, now);
    cordOsc.frequency.exponentialRampToValueAtTime(680, now + 0.09);

    cordFilter.type = 'lowpass';
    cordFilter.frequency.setValueAtTime(800, now);
    cordFilter.frequency.linearRampToValueAtTime(1600, now + 0.09);

    cordGain.gain.setValueAtTime(volume * 0.7, now);
    cordGain.gain.linearRampToValueAtTime(volume * 0.9, now + 0.05);
    cordGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    cordOsc.connect(cordFilter);
    cordFilter.connect(cordGain);
    cordGain.connect(ctx.destination);

    cordOsc.start(now);
    cordOsc.stop(now + 0.12);

    // Component 2: Crisp Mechanical Latch Snap / Clip Click (arriving as card clicks into locked top position)
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    const snapFilter = ctx.createBiquadFilter();

    const snapStart = now + 0.065;
    snapOsc.type = 'sine';
    snapOsc.frequency.setValueAtTime(1450, snapStart);
    snapOsc.frequency.exponentialRampToValueAtTime(420, snapStart + 0.045);

    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(1200, snapStart);
    snapFilter.Q.setValueAtTime(2.2, snapStart);

    snapGain.gain.setValueAtTime(volume * 1.1, snapStart);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, snapStart + 0.05);

    snapOsc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(ctx.destination);

    snapOsc.start(snapStart);
    snapOsc.stop(snapStart + 0.055);
  } catch {
    // Graceful fallback
  }
}

/**
 * Card Pull Down Sound
 * Elastic lanyard cord stretch & downward tension slide
 */
export function playCardPullDownSound(volume = 0.14) {
  if (!isAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    // Downward elastic slide from 540Hz down to 220Hz
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.11);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, now);

    gain.gain.setValueAtTime(volume * 0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Graceful fallback
  }
}

let cachedNoiseBuffer: AudioBuffer | null = null;
let cachedNoiseSampleRate = 0;

function getNoiseBuffer(ctx: AudioContext, durationSec = 0.35): AudioBuffer {
  const targetLen = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  if (cachedNoiseBuffer && cachedNoiseSampleRate === ctx.sampleRate && cachedNoiseBuffer.length >= targetLen) {
    return cachedNoiseBuffer;
  }
  const buffer = ctx.createBuffer(1, targetLen, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < targetLen; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  cachedNoiseSampleRate = ctx.sampleRate;
  return buffer;
}

/**
 * Subtle crystal ping (bell / chime feedback)
 * Clean high-resonance sine wave (~80ms)
 */
export function playUiPing(freq = 1980, volume = 0.045, force = false) {
  if (!force && !isAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.08);

    // Clean exponential decay envelope
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.095);
  } catch {
    // Graceful fallback
  }
}

/**
 * Subtle soft pop (pill / filter tab feedback)
 */
export function playUiPop(volume = 0.045) {
  if (!isAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.045);
  } catch {
    // Graceful fallback
  }
}

/**
 * Synthesized airy jump / motion swoosh
 * Combines filtered white-noise sweep with an upward triangle pitch glide
 */
export function playJumpSwoosh(volume = 0.12) {
  if (!isAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Bandpass-swept air noise
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx, 0.25);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1750, now + 0.13);
    bp.Q.setValueAtTime(1.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(volume * 0.55, now + 0.025);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.16);

    // Subtle upward spring tone
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);

    oGain.gain.setValueAtTime(volume * 0.6, now);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  } catch {
    // Graceful fallback
  }
}

/**
 * Layered punch / impact hit synthesizer
 * Low-end body thump + crisp filtered noise smack transient
 */
export function playPunchImpact(heavy = false, volume = 0.18) {
  if (!isAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const dur = heavy ? 0.18 : 0.11;

    // Low-end kinetic body punch
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(heavy ? 145 : 185, now);
    thump.frequency.exponentialRampToValueAtTime(heavy ? 34 : 52, now + dur);

    tGain.gain.setValueAtTime(volume, now);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + dur + 0.01);

    // Noise transient smack
    const smack = ctx.createBufferSource();
    smack.buffer = getNoiseBuffer(ctx, 0.2);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 880 : 1280, now);
    bp.Q.setValueAtTime(0.85, now);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(volume * 0.85, now);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.12 : 0.07));

    smack.connect(bp);
    bp.connect(sGain);
    sGain.connect(ctx.destination);
    smack.start(now);
    smack.stop(now + (heavy ? 0.13 : 0.08));
  } catch {
    // Graceful fallback
  }
}

/**
 * Celebratory synthesized Victory Fanfare
 * Bright ascending C-major arcade arpeggio + warm harmonic chord resolve
 */
export function playVictoryFanfare(volume = 0.12) {
  if (!isAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes: Array<{ freq: number; offset: number; dur: number; peak: number }> = [
      { freq: 523.25, offset: 0.0, dur: 0.13, peak: volume * 0.85 },   // C5
      { freq: 659.25, offset: 0.09, dur: 0.13, peak: volume * 0.9 },   // E5
      { freq: 783.99, offset: 0.18, dur: 0.15, peak: volume * 0.95 },  // G5
      { freq: 1046.5, offset: 0.28, dur: 0.48, peak: volume * 1.1 },   // C6 hold
    ];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, now);
    lp.connect(ctx.destination);

    for (const n of notes) {
      const start = now + n.offset;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, start);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(n.freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(n.peak, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(n.peak * 0.25, start);
      overGain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur * 0.85);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(lp);
      overGain.connect(lp);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + n.dur + 0.02);
      overtone.stop(start + n.dur + 0.02);
    }

    // Warm supporting triumph chord under the final C6
    const chordStart = now + 0.28;
    for (const f of [523.25, 659.25, 783.99]) {
      const cOsc = ctx.createOscillator();
      const cGain = ctx.createGain();
      cOsc.type = 'sine';
      cOsc.frequency.setValueAtTime(f, chordStart);
      cGain.gain.setValueAtTime(0.0001, chordStart);
      cGain.gain.linearRampToValueAtTime(volume * 0.38, chordStart + 0.03);
      cGain.gain.exponentialRampToValueAtTime(0.0001, chordStart + 0.52);
      cOsc.connect(cGain);
      cGain.connect(lp);
      cOsc.start(chordStart);
      cOsc.stop(chordStart + 0.54);
    }
  } catch {
    // Graceful fallback
  }
}

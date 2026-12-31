/**
 * Procedural Web Audio utility for subtle celebratory firework pops/crackles
 * and a warm fallback winter music-box chime melody (never impersonates the copyrighted song).
 */

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private chimeTimer: number | null = null;
  private chimeStep = 0;
  private chimePlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        /* ignore autoplay gesture error until user interacts */
      });
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playFireworkBurst(volume = 0.25, isGrand = false) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const clampedVol = Math.max(0.02, Math.min(0.6, volume));

    // Soft low muffled boom
    const osc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    osc.type = 'sine';
    const startFreq = isGrand ? 95 + Math.random() * 25 : 120 + Math.random() * 30;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + (isGrand ? 0.55 : 0.35));

    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(clampedVol * (isGrand ? 0.55 : 0.35), now + 0.015);
    boomGain.gain.exponentialRampToValueAtTime(0.0008, now + (isGrand ? 0.6 : 0.4));

    osc.connect(boomGain);
    boomGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.65);

    // Filtered noise burst for airy sparkle crackle
    const duration = isGrand ? 0.9 : 0.55;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.pow(1 - i / sampleCount, 1.8);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isGrand ? 1150 : 1450, now);
    filter.Q.setValueAtTime(0.9, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(clampedVol * (isGrand ? 0.32 : 0.2), now + 0.02);
    noiseGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
  }

  public playMidnightChime(volume = 0.25) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(Math.min(0.18, volume * 0.4), t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.85);
    });
  }

  // Gentle music-box winter chord progression (original ambient fallback)
  private readonly melody = [
    523.25, 659.25, 783.99, 987.77,
    880.0, 659.25, 587.33, 783.99,
    659.25, 523.25, 587.33, 659.25,
    493.88, 587.33, 783.99, 1046.5,
  ];

  public startChimeLoop(volumePercent: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopChimeLoop();
    this.chimePlaying = true;
    this.chimeStep = 0;

    const triggerNote = () => {
      if (!this.chimePlaying) return;
      const activeCtx = this.ensureContext();
      if (!activeCtx || activeCtx.state !== 'running') return;

      const freq = this.melody[this.chimeStep % this.melody.length];
      const now = activeCtx.currentTime;
      const v = Math.max(0.01, (volumePercent / 100) * 0.16);

      const osc = activeCtx.createOscillator();
      const overtone = activeCtx.createOscillator();
      const gain = activeCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overGain = activeCtx.createGain();
      overGain.gain.setValueAtTime(0.18, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(v, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(activeCtx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.7);
      overtone.stop(now + 1.7);

      this.chimeStep += 1;
    };

    triggerNote();
    this.chimeTimer = window.setInterval(triggerNote, 680);
  }

  public stopChimeLoop() {
    this.chimePlaying = false;
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();

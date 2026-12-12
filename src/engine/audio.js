/**
 * Procedural HoYoverse-inspired Web Audio Cinematic Soundscape.
 * Zero external audio files required — synthesizes crystalline harp chimes,
 * Astral Express warp bass swells, chromatic rarity tells, and golden supernova chords in real time!
 */
export class AstralAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.06);
    }
  }

  _tone(freq, startTime, duration, type = 'sine', volume = 0.14, detune = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (detune) osc.detune.setValueAtTime(detune, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, volume), startTime + Math.min(0.04, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  _noiseSweep(startTime, duration, startFreq, endFreq, volume = 0.08) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + duration + 0.05);
  }

  /** Soft crystalline chime on UI hover */
  playHover(slotIdx = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const notes = [880, 1046.5, 1174.66]; // A5, C6, D6
    const t = ctx.currentTime;
    const f = notes[slotIdx % notes.length];
    this._tone(f, t, 0.35, 'sine', 0.06);
    this._tone(f * 2, t, 0.22, 'triangle', 0.025);
  }

  /** Crisp golden ticket / button click */
  playClick() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._tone(659.25, t, 0.22, 'sine', 0.1);
    this._tone(1318.5, t + 0.03, 0.28, 'triangle', 0.06);
  }

  /** Three-card ritual summon fan-out arpeggio */
  playDealThree() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.55, 350, 2600, 0.07);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this._tone(f, t + i * 0.065, 0.75, 'sine', 0.09);
      this._tone(f * 1.5, t + i * 0.065 + 0.02, 0.5, 'triangle', 0.035);
    });
  }

  /** Phase 1 of Warp Cutscene: Deep Astral Express engine hum + starlight ascent */
  playWarpLaunch() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Sub-bass swell
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(110, t);
    lpf.frequency.exponentialRampToValueAtTime(420, t + 1.45);
    sub.frequency.setValueAtTime(55, t);
    sub.frequency.exponentialRampToValueAtTime(98, t + 1.45);

    subGain.gain.setValueAtTime(0.001, t);
    subGain.gain.linearRampToValueAtTime(0.16, t + 0.9);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 1.85);

    sub.connect(lpf);
    lpf.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 1.9);

    this._noiseSweep(t + 0.1, 1.4, 240, 3200, 0.08);

    // Ascending celestial harp motif (D minor / F major dreamlike arpeggio)
    const arp = [293.66, 349.23, 440, 523.25, 659.25, 783.99, 880, 1046.5];
    arp.forEach((f, idx) => {
      this._tone(f, t + 0.18 + idx * 0.11, 0.85, 'sine', 0.075);
    });
  }

  /** Phase 2.5: The HoYoverse Rarity Tell chime! */
  playRarityTell(tier = '5star') {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (tier === '4star') {
      // Shimmering violet crystal triad
      [587.33, 880, 1174.66].forEach((f, i) => {
        this._tone(f, t + i * 0.04, 0.9, 'triangle', 0.1);
      });
      return;
    }

    // 5★ Gold / Prank / Teacher: unmistakable gleaming celestial bell swell!
    const bellNotes = tier === 'teacher'
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0]
      : [523.25, 783.99, 1046.5, 1318.5, 1567.98];

    bellNotes.forEach((f, i) => {
      this._tone(f, t + i * 0.035, 1.15, 'sine', 0.11);
      this._tone(f * 2, t + i * 0.035, 0.65, 'triangle', 0.04, 6);
    });
    this._noiseSweep(t, 0.85, 800, 5200, 0.09);
  }

  /** Phase 3: Impact Supernova + Triumphant Orchestral Pad Chord */
  playImpactReveal(tier = '5star') {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Deep resonant bass boom
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(125, t);
    boom.frequency.exponentialRampToValueAtTime(34, t + 0.65);
    boomGain.gain.setValueAtTime(0.32, t);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    boom.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(t);
    boom.stop(t + 0.95);

    this._noiseSweep(t, 0.6, 2800, 320, 0.12);

    // Glorious sustained resolution chord
    const chords = {
      '4star': [261.63, 311.13, 392.0, 523.25, 783.99], // C minor / mystical violet
      '5star': [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5], // Cmaj9 luminous gold
      prank: [293.66, 369.99, 440.0, 554.37, 659.25, 880.0], // Dmaj9 bright dramatic twist
      teacher: [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5], // Grand cathedral fanfare
    };

    const chord = chords[tier] || chords['5star'];
    chord.forEach((f, idx) => {
      this._tone(f, t + 0.02 + idx * 0.022, 2.4, 'sine', 0.085);
      this._tone(f, t + 0.04 + idx * 0.022, 1.9, 'triangle', 0.035, idx % 2 === 0 ? 5 : -5);
    });
  }

  /** Grand Finale Starlight Wave */
  playFinaleChime() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98];
    scale.forEach((f, i) => {
      this._tone(f, t + i * 0.09, 1.6, 'sine', 0.09);
      this._tone(f * 2, t + i * 0.09 + 0.02, 0.9, 'triangle', 0.03);
    });
  }
}

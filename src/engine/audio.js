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

  /** Phase 2.5: Celestial Domain Tell chime */
  playRarityTell(tier = 'wealth') {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const bellMap = {
      wisdom: [587.33, 880, 1174.66, 1396.91, 1760],
      wealth: [523.25, 783.99, 1046.5, 1318.5, 1567.98],
      romance: [523.25, 659.25, 987.77, 1318.5, 1661.22],
      elation: [587.33, 739.99, 880, 1174.66, 1479.98],
    };
    const bellNotes = bellMap[tier] || bellMap.wealth;

    bellNotes.forEach((f, i) => {
      this._tone(f, t + i * 0.035, 1.1, 'sine', 0.105);
      this._tone(f * 2, t + i * 0.035, 0.6, 'triangle', 0.038, 6);
    });
    this._noiseSweep(t, 0.8, 800, 5000, 0.085);
  }

  /** Phase 3: Impact Supernova + Triumphant Orchestral Pad Chord */
  playImpactReveal(tier = 'wealth') {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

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

    const chords = {
      wisdom: [293.66, 369.99, 440.0, 554.37, 659.25, 880.0], // Dmaj9 crystalline sapphire
      wealth: [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5], // Cmaj9 luminous gold
      romance: [329.63, 415.3, 493.88, 622.25, 739.99, 987.77], // Emaj9 warm aurora rose
      elation: [293.66, 369.99, 440.0, 523.25, 659.25, 880.0], // D9 bright playful sparkle
    };

    const chord = chords[tier] || chords.wealth;
    chord.forEach((f, idx) => {
      this._tone(f, t + 0.02 + idx * 0.022, 2.4, 'sine', 0.085);
      this._tone(f, t + 0.04 + idx * 0.022, 1.9, 'triangle', 0.035, idx % 2 === 0 ? 5 : -5);
    });
  }

  /** Act I: Cascading crystalline harp arpeggio as all 42 classmate stars awaken */
  playFinaleAwaken() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [
      261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99, 987.77,
      1046.5, 1174.66, 1318.5, 1567.98, 1760.0, 2093.0,
    ];
    notes.forEach((f, i) => {
      this._tone(f, t + i * 0.21, 1.85, 'sine', 0.065 + i * 0.004);
      this._tone(f * 2, t + i * 0.21 + 0.03, 0.9, 'triangle', 0.022);
    });
    // Rising warm orchestral pad underneath
    [130.81, 196.0, 261.63].forEach((f) => {
      this._tone(f, t + 0.1, 3.4, 'sine', 0.085);
    });
  }

  /** Act II: Interstellar-style gravitational vacuum implosion -> Supernova detonation */
  playFinaleImplosion() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Deep rising gravity-well hum (0.0s -> 0.78s)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(95, t);
    lpf.frequency.exponentialRampToValueAtTime(520, t + 0.72);
    sub.frequency.setValueAtTime(42, t);
    sub.frequency.exponentialRampToValueAtTime(84, t + 0.74);

    subGain.gain.setValueAtTime(0.001, t);
    subGain.gain.linearRampToValueAtTime(0.24, t + 0.65);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.82);

    sub.connect(lpf);
    lpf.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.85);

    this._noiseSweep(t, 0.75, 220, 4200, 0.1);

    // Supernova detonation boom right at +0.78s
    const boomT = t + 0.78;
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(140, boomT);
    boom.frequency.exponentialRampToValueAtTime(28, boomT + 1.35);
    boomGain.gain.setValueAtTime(0.42, boomT);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, boomT + 1.65);
    boom.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(boomT);
    boom.stop(boomT + 1.7);

    this._noiseSweep(boomT, 1.35, 3600, 180, 0.16);
  }

  /** Act III: Majestic cosmic cathedral chord blooming as SHANNON locks into 3D constellation */
  playFinaleShannonChord() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Rich Cmaj9(add13) wide symphonic swell
    const chord = [130.81, 196.0, 261.63, 329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this._tone(f, t + idx * 0.045, 4.6, 'sine', idx < 2 ? 0.11 : 0.068);
      this._tone(f, t + 0.06 + idx * 0.045, 3.8, 'triangle', 0.028, idx % 2 === 0 ? 6 : -6);
    });

    // Distant shimmering stellar bells
    [1318.5, 1567.98, 2093.0, 2637.0].forEach((f, i) => {
      this._tone(f, t + 0.35 + i * 0.18, 2.6, 'sine', 0.045);
    });
  }
}

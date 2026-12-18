/**
 * Procedural Sci-Fi Cinematic Web Audio Soundscape.
 * Zero external audio files required — synthesizes continuous warp fusion engines,
 * Roche Limit alarm pings, shield impact crunches, gravity slingshot harmonics,
 * dramatic Game Over hull breaches, and golden supernova chords in real time!
 */
export class AstralAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;

    // Continuous flight thruster nodes (created lazily on first gesture)
    this.engineStarted = false;
    this.engineSubOsc = null;
    this.engineSubFilter = null;
    this.engineSubGain = null;
    this.engineNoiseGain = null;
    this.engineNoiseFilter = null;
    this._lastWarningTime = 0;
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

  unlock() {
    this._ensureContext();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.06);
    }
  }

  _ensureEngineRig() {
    const ctx = this._ensureContext();
    if (!ctx || this.engineStarted) return !!ctx;
    this.engineStarted = true;

    // 1) Deep heavy-fusion engine sub-bass drone
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 44;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 110;
    lpf.Q.value = 1.4;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.0001;

    osc.connect(lpf);
    lpf.connect(subGain);
    subGain.connect(this.masterGain);
    osc.start();

    // 2) Looping filtered jet-roar noise buffer for Warp Overdrive
    const length = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 260;
    bpf.Q.value = 0.9;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.0001;

    noiseSrc.connect(bpf);
    bpf.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noiseSrc.start();

    this.engineSubOsc = osc;
    this.engineSubFilter = lpf;
    this.engineSubGain = subGain;
    this.engineNoiseFilter = bpf;
    this.engineNoiseGain = noiseGain;
    return true;
  }

  /**
   * Smoothly modulates continuous fusion thruster, Neptune supersonic wind howl & critical danger alarm every frame.
   */
  updateFlightAudio(speedNorm, warpFactor, criticalDanger, windIntensity = 0, active = true) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    if (!this.engineStarted) {
      if (!active) return;
      this._ensureEngineRig();
    }
    if (!this.engineSubOsc) return;

    const t = this.ctx.currentTime;
    if (!active) {
      this.engineSubGain.gain.setTargetAtTime(0.0001, t, 0.14);
      this.engineNoiseGain.gain.setTargetAtTime(0.0001, t, 0.14);
      return;
    }

    const clampedSpeed = Math.min(1.5, Math.max(0, speedNorm));
    const targetFreq = 38 + clampedSpeed * 28 + warpFactor * 36 + criticalDanger * 16;
    const targetLpf = 95 + clampedSpeed * 120 + warpFactor * 320 + criticalDanger * 90;
    const targetSubVol = 0.028 + clampedSpeed * 0.032 + warpFactor * 0.068 + criticalDanger * 0.055;

    // Neptune supersonic storm crosswind adds eerie howling roar into the bandpass noise channel!
    const targetNoiseFreq = 210 + warpFactor * 780 + windIntensity * 540 + criticalDanger * 220;
    const targetNoiseVol = 0.006 + warpFactor * 0.055 + windIntensity * 0.075 + criticalDanger * 0.025;

    this.engineSubOsc.frequency.setTargetAtTime(targetFreq, t, 0.08);
    this.engineSubFilter.frequency.setTargetAtTime(targetLpf, t, 0.08);
    this.engineSubGain.gain.setTargetAtTime(targetSubVol, t, 0.1);

    this.engineNoiseFilter.frequency.setTargetAtTime(targetNoiseFreq, t, 0.08);
    this.engineNoiseGain.gain.setTargetAtTime(targetNoiseVol, t, 0.1);

    if (criticalDanger > 0.06) {
      const interval = Math.max(0.28, 0.72 - criticalDanger * 0.42);
      if (t - this._lastWarningTime > interval) {
        this._lastWarningTime = t;
        this.playWarningPing(criticalDanger);
      }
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

  /** Crisp sci-fi Roche Limit proximity klaxon ping */
  playWarningPing(urgency = 0.5) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freq = 640 + urgency * 240;
    this._tone(freq, t, 0.14, 'triangle', 0.085);
    this._tone(freq * 0.5, t + 0.02, 0.16, 'sine', 0.06);
  }

  /** Heavy shield impact / boulder collision crunch */
  playHullHit(isHeavy = false) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isHeavy ? 115 : 145, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.45);
    gain.gain.setValueAtTime(isHeavy ? 0.34 : 0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 340;
    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.55);

    this._noiseSweep(t, 0.38, 1800, 160, isHeavy ? 0.16 : 0.11);
  }

  /** Euphoric Gravity Slingshot / Starlight Gate boost harmonic */
  playSlingshotBoost() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.85, 320, 4200, 0.09);
    const notes = [392.0, 587.33, 783.99, 1174.66];
    notes.forEach((f, i) => {
      this._tone(f, t + i * 0.045, 0.95, 'sine', 0.075);
    });
  }

  /** Majestic celestial discovery chord when entering orbit of a new world */
  playDiscoveryChime() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [261.63, 392.0, 493.88, 659.25, 987.77];
    notes.forEach((f, i) => {
      this._tone(f, t + i * 0.08, 1.85, 'sine', 0.072);
      this._tone(f * 2, t + i * 0.08 + 0.03, 1.1, 'triangle', 0.025);
    });
  }

  /** Crisp deep-space sonar ping when a USS signal, comet, or anomaly enters radar range */
  playRadarPing() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._tone(1046.5, t, 0.42, 'sine', 0.075);
    this._tone(1567.98, t + 0.11, 0.55, 'sine', 0.06);
  }

  /** Ominous geomagnetic swell when a Solar Flare CME storm erupts */
  playSolarFlareSiren() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 1.1, 180, 1800, 0.11);
    this._tone(220, t, 0.85, 'sawtooth', 0.055);
    this._tone(311.13, t + 0.22, 0.9, 'triangle', 0.065);
  }

  /** Heavy Dune/Interstellar deep brass horn + urgent klaxon for Extreme High-Difficulty Crises! */
  playExtremeCrisisAlarm() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Deep ominous sub-brass blast
    const horn = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const g = ctx.createGain();
    horn.type = 'sawtooth';
    horn.frequency.setValueAtTime(62, t);
    horn.frequency.exponentialRampToValueAtTime(55, t + 1.25);
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(420, t);
    lpf.frequency.exponentialRampToValueAtTime(160, t + 1.25);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
    horn.connect(lpf);
    lpf.connect(g);
    g.connect(this.masterGain);
    horn.start(t);
    horn.stop(t + 1.4);

    // Urgent double sci-fi danger klaxon
    this._tone(880, t + 0.06, 0.16, 'triangle', 0.09);
    this._tone(660, t + 0.26, 0.2, 'triangle', 0.085);
    this._tone(880, t + 0.52, 0.18, 'triangle', 0.09);
  }

  /** Triumphant luminous sci-fi chime upon completing Comet Sampling / USS Decoding / Event Survival */
  playEventSuccess() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this._tone(f, t + i * 0.055, 1.15, 'sine', 0.072);
    });
  }

  /** Grand Interstellar cathedral fanfare upon crossing the Omega Wormhole Gate (Victory!) */
  playVictoryFanfare() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 1.2, 420, 4800, 0.12);
    const fanfare = [196.0, 261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1567.98];
    fanfare.forEach((f, idx) => {
      this._tone(f, t + idx * 0.055, 3.8, 'sine', idx < 2 ? 0.105 : 0.072);
      this._tone(f, t + 0.04 + idx * 0.055, 2.8, 'triangle', 0.03, idx % 2 === 0 ? 5 : -5);
    });
  }

  /** Tactile sci-fi camera shutter click + crystalline capture chime */
  playCameraShutter() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.075, 4200, 1200, 0.14);
    this._noiseSweep(t + 0.055, 0.06, 2800, 900, 0.1);
    this._tone(1318.5, t + 0.06, 0.24, 'sine', 0.06);
  }

  /** Catastrophic Hull Breach / Game Over explosion + radio signal lost drop */
  playGameOverBreach() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Massive sub-bass structural explosion
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, t);
    boom.frequency.exponentialRampToValueAtTime(22, t + 1.45);
    boomGain.gain.setValueAtTime(0.45, t);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
    boom.connect(boomGain);
    boomGain.connect(this.masterGain);
    boom.start(t);
    boom.stop(t + 1.75);

    // Debris roar + telemetry static fade
    this._noiseSweep(t, 1.4, 2400, 120, 0.2);
    this._noiseSweep(t + 0.55, 0.9, 3200, 900, 0.07);

    // Power-down falling sci-fi pitch sweep
    const down = ctx.createOscillator();
    const downGain = ctx.createGain();
    down.type = 'sawtooth';
    down.frequency.setValueAtTime(320, t + 0.15);
    down.frequency.exponentialRampToValueAtTime(38, t + 1.25);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 600;
    downGain.gain.setValueAtTime(0.11, t + 0.15);
    downGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
    down.connect(lpf);
    lpf.connect(downGain);
    downGain.connect(this.masterGain);
    down.start(t + 0.15);
    down.stop(t + 1.4);
  }

  /** Soft crystalline chime on UI hover */
  playHover(slotIdx = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const notes = [880, 1046.5, 1174.66];
    const t = ctx.currentTime;
    const f = notes[slotIdx % notes.length];
    this._tone(f, t, 0.35, 'sine', 0.06);
    this._tone(f * 2, t, 0.22, 'triangle', 0.025);
  }

  /** Crisp golden button click */
  playClick() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._tone(659.25, t, 0.22, 'sine', 0.1);
    this._tone(1318.5, t + 0.03, 0.28, 'triangle', 0.06);
  }

  /** Phase 1 of Captain Warp Cutscene */
  playWarpLaunch() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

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
    const bellNotes = [523.25, 783.99, 1046.5, 1318.5, 1567.98];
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

    const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5];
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
    [130.81, 196.0, 261.63].forEach((f) => {
      this._tone(f, t + 0.1, 3.4, 'sine', 0.085);
    });
  }

  /** Act II (Makoto Shinkai Finale): Ethereal celesta/piano descending cascade + wind chime as Twin Comet splits! */
  playFinaleCometSplit() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Gentle airy cosmic breeze as the twin comet glides across the twilight sky
    this._noiseSweep(t, 2.2, 620, 2600, 0.055);

    // Warm translucent twilight pad chord (Fmaj9 -> G6)
    [174.61, 220.0, 261.63, 329.63, 392.0].forEach((f, idx) => {
      this._tone(f, t + idx * 0.05, 3.2, 'sine', idx < 2 ? 0.075 : 0.05);
    });

    // Shimmering Makoto Shinkai piano/celesta cascade synchronized right with the comet splitting!
    const cascade = [1567.98, 1318.5, 1174.66, 1046.5, 987.77, 1318.5, 1567.98, 1975.53, 2093.0];
    cascade.forEach((f, i) => {
      const at = t + 0.35 + i * 0.14;
      this._tone(f, at, 1.45, 'sine', 0.062);
      this._tone(f * 2, at + 0.02, 0.75, 'triangle', 0.022);
    });
  }

  /** Act II: Gravitational vacuum implosion -> Supernova detonation */
  playFinaleImplosion() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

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

    const chord = [130.81, 196.0, 261.63, 329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this._tone(f, t + idx * 0.045, 4.6, 'sine', idx < 2 ? 0.11 : 0.068);
      this._tone(f, t + 0.06 + idx * 0.045, 3.8, 'triangle', 0.028, idx % 2 === 0 ? 6 : -6);
    });

    [1318.5, 1567.98, 2093.0, 2637.0].forEach((f, i) => {
      this._tone(f, t + 0.35 + i * 0.18, 2.6, 'sine', 0.045);
    });
  }

  /** Soft ascending telemetry ping during conditional planetary landing lock-on */
  playDockingTick(progress = 0.5) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freq = 520 + Math.min(1, Math.max(0, progress)) * 540;
    this._tone(freq, t, 0.14, 'sine', 0.075);
    this._tone(freq * 1.5, t + 0.02, 0.1, 'triangle', 0.03);
  }

  /** Cinema retro-thruster landing touchdown + flag unfurl chord */
  playLandingTouchdown() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.85, 2200, 180, 0.14);
    const thump = ctx.createOscillator();
    const g = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(115, t + 0.12);
    thump.frequency.exponentialRampToValueAtTime(34, t + 0.55);
    g.gain.setValueAtTime(0.28, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    thump.connect(g);
    g.connect(this.masterGain);
    thump.start(t + 0.12);
    thump.stop(t + 0.7);

    [392.0, 493.88, 587.33, 783.99, 1174.66].forEach((f, i) => {
      this._tone(f, t + 0.22 + i * 0.06, 1.55, 'sine', 0.085);
    });
  }

  /** Thruster liftoff ignition off a landed planet back into deep space */
  playLiftoff() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.95, 280, 3600, 0.14);
    const rise = ctx.createOscillator();
    const g = ctx.createGain();
    rise.type = 'sawtooth';
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(140, t);
    lpf.frequency.exponentialRampToValueAtTime(1200, t + 0.85);
    rise.frequency.setValueAtTime(65, t);
    rise.frequency.exponentialRampToValueAtTime(220, t + 0.85);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    rise.connect(lpf);
    lpf.connect(g);
    g.connect(this.masterGain);
    rise.start(t);
    rise.stop(t + 1.0);
    this._tone(523.25, t + 0.18, 0.65, 'sine', 0.07);
    this._tone(783.99, t + 0.28, 0.75, 'sine', 0.075);
  }

  /** Einstein finite-unbounded space-time curvature fold whoosh + harmonic shimmer */
  playSpaceTimeFold() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 1.15, 3600, 260, 0.16);
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, t);
    sub.frequency.exponentialRampToValueAtTime(38, t + 0.95);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    sub.connect(g);
    g.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 1.15);
    [440, 659.25, 880, 1318.5].forEach((f, i) => {
      this._tone(f, t + 0.08 + i * 0.055, 1.4, 'triangle', 0.065);
    });
  }

  /** Crystalline Aegis Quantum Shield deflection saving a pilot in Realism mode! */
  playAegisSave() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.45, 4800, 900, 0.16);
    [880, 1174.66, 1567.98, 2093.0].forEach((f, i) => {
      this._tone(f, t + i * 0.035, 0.95, 'sine', 0.11);
      this._tone(f * 1.5, t + i * 0.035, 0.55, 'triangle', 0.045);
    });
  }

  /** Pressurized airlock hiss + awe-inspiring Martian horizon reveal chord when stepping onto Mars! */
  playAirlockOpen() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.85, 3400, 380, 0.14);
    const notes = [146.83, 220.0, 293.66, 369.99, 440.0, 587.33];
    notes.forEach((f, i) => {
      this._tone(f, t + 0.18 + i * 0.075, 2.4, 'sine', i < 2 ? 0.085 : 0.055);
    });
  }

  /** Continuous subtle low-pressure Martian canyon wind whisper during first-person EVA */
  setMarsWindActive(active) {
    if (!active) {
      if (this._marsWindGain && this.ctx) {
        this._marsWindGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.18);
      }
      return;
    }
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (!this._marsWindStarted) {
      this._marsWindStarted = true;
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        prev = (prev + 0.04 * (Math.random() * 2 - 1)) / 1.04;
        data[i] = prev * 2.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bpf = ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.value = 340;
      bpf.Q.value = 1.6;

      const g = ctx.createGain();
      g.gain.value = 0.0001;
      src.connect(bpf);
      bpf.connect(g);
      g.connect(this.masterGain);
      src.start();
      this._marsWindGain = g;
    }
    if (this._marsWindGain) {
      this._marsWindGain.gain.setTargetAtTime(0.075, ctx.currentTime, 0.45);
    }
  }

  /** Continuous tactile harmonic synth while tuning the Mars quantum frequency oscilloscope */
  updateResonanceSynth(matchQuality = 0, active = false) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    if (!active) {
      if (this._resGain) {
        this._resGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }
    if (!this._resStarted) {
      this._resStarted = true;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      oscA.type = 'sine';
      oscB.type = 'triangle';
      const g = this.ctx.createGain();
      g.gain.value = 0.0001;
      const gB = this.ctx.createGain();
      gB.gain.value = 0.35;
      oscA.connect(g);
      oscB.connect(gB);
      gB.connect(g);
      g.connect(this.masterGain);
      oscA.start();
      oscB.start();
      this._resOscA = oscA;
      this._resOscB = oscB;
      this._resGain = g;
    }
    const t = this.ctx.currentTime;
    const q = Math.max(0, Math.min(1, matchQuality));
    // Converges cleanly from rough detuned buzz into a crystalline pure fifth (440 Hz + 660 Hz)!
    this._resOscA.frequency.setTargetAtTime(340 + q * 100, t, 0.05);
    this._resOscB.frequency.setTargetAtTime(480 + q * 180, t, 0.05);
    this._resGain.gain.setTargetAtTime(0.024 + q * 0.055, t, 0.06);
  }

  /** Ascending crystalline lock chime upon synchronizing each Mars beacon (1/3, 2/3, 3/3) */
  playBeaconLocked(count = 1) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const base = count === 1 ? 523.25 : count === 2 ? 659.25 : 783.99;
    [base, base * 1.25, base * 1.5, base * 2].forEach((f, i) => {
      this._tone(f, t + i * 0.055, 1.05, 'sine', 0.09);
      this._tone(f * 2, t + i * 0.055, 0.45, 'triangle', 0.03);
    });
  }

  /** Monumental Singularity Key Acquisition Fanfare! */
  playKeyAcquired() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.9, 520, 4200, 0.11);
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this._tone(f, t + i * 0.06, 2.8, 'sine', i < 2 ? 0.1 : 0.075);
      this._tone(f, t + 0.03 + i * 0.06, 2.1, 'triangle', 0.03, i % 2 === 0 ? 5 : -5);
    });
  }

  /** Classic NeoGeo / KOF Arcade Fighting SFX Suite */
  playArcadeReady() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [392.0, 493.88, 587.33].forEach((f, i) => {
      this._tone(f, t + i * 0.08, 0.24, 'square', 0.055);
    });
  }

  playArcadeFight() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.28, 1200, 3800, 0.12);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone(f, t + i * 0.03, 0.45, 'sawtooth', 0.058);
    });
  }

  playArcadeWhoosh(heavy = false) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, heavy ? 0.22 : 0.13, heavy ? 1600 : 2600, heavy ? 340 : 720, heavy ? 0.12 : 0.075);
  }

  playArcadeHit(heavy = false) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 185 : 240, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + (heavy ? 0.22 : 0.12));
    g.gain.setValueAtTime(heavy ? 0.3 : 0.19, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (heavy ? 0.25 : 0.14));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
    this._noiseSweep(t, heavy ? 0.18 : 0.1, 3200, 420, heavy ? 0.18 : 0.12);
  }

  playArcadeBlock() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._tone(980, t, 0.11, 'triangle', 0.11);
    this._tone(1480, t + 0.015, 0.09, 'sine', 0.075);
  }

  playArcadeSuper() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.52, 480, 5200, 0.16);
    [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, i) => {
      this._tone(f, t + i * 0.032, 0.72, 'sawtooth', 0.065);
    });
  }

  playArcadeKO(playerWon = true) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.playHullHit(true);
    const seq = playerWon ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 349.23, 311.13, 220.0];
    seq.forEach((f, i) => {
      this._tone(f, t + 0.14 + i * 0.1, 0.75, 'sawtooth', 0.065);
    });
  }

  /** Deep quantum lock rejection pulse when rushing into the sealed Wormhole prematurely */
  playSealedBounce() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._tone(210, t, 0.22, 'sawtooth', 0.12);
    this._tone(145, t + 0.12, 0.3, 'sawtooth', 0.12);
    this._noiseSweep(t, 0.32, 920, 220, 0.09);
  }

  /** Monumental Spacetime Calibration & Final Stage (Wormhole Gate) Reveal Fanfare at Helix Eye! */
  playWormholeRevealFanfare() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 1.35, 360, 4800, 0.13);
    const notes = [196.0, 293.66, 392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, i) => {
      this._tone(f, t + i * 0.065, 3.4, 'sine', i < 2 ? 0.11 : 0.078);
      this._tone(f, t + 0.04 + i * 0.065, 2.4, 'triangle', 0.032, i % 2 === 0 ? 5 : -5);
    });
  }

  /** Mars Canyon Rover Runner SFX (Subway Surfers / Temple Run style!) */
  playRoverLaneSwap() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._noiseSweep(t, 0.12, 680, 1950, 0.07);
    this._tone(420, t, 0.09, 'triangle', 0.05);
  }

  playRoverJump() {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(590, t + 0.18);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.24);
    this._noiseSweep(t, 0.18, 420, 2200, 0.075);
  }

  playRoverOrbPickup(streak = 1) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const base = 587.33 * Math.pow(1.06, Math.min(8, streak));
    this._tone(base, t, 0.18, 'sine', 0.095);
    this._tone(base * 1.5, t + 0.045, 0.28, 'triangle', 0.065);
  }

  playRoverCrash() {
    this.playHullHit(false);
  }
}

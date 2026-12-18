import * as THREE from 'three';

const BEACON_SPECS = [
  {
    id: 'valles',
    code: 'NODE-01',
    name: '水手峡谷地脉信标',
    en: 'VALLES MARINERIS RIFT',
    yawDeg: -34, // Left sunlit canyon rim
    pitchDeg: -5,
    dist: 158,
    mode: 'freq', // 1-axis frequency tune
    hint: '拖动滑块或按 A / D 调节频率，使青色方舟波形与金色火星地脉波完全重合！',
    targetFreq: 0.68,
    targetPhase: 0.5,
    driftAmp: 0,
    driftSpeed: 0,
  },
  {
    id: 'olympus',
    code: 'NODE-02',
    name: '奥林匹斯断层信标',
    en: 'OLYMPUS MONS FAULT',
    yawDeg: 22, // Ahead-right overlooking Olympus Mons & canyon sunbeams
    pitchDeg: -3,
    dist: 168,
    mode: 'dual', // 2-axis frequency + phase lock
    hint: '按 A / D 调频、W / S 调相（或拖动双滑块），完成双轴量子谐振锁定！',
    targetFreq: 0.34,
    targetPhase: 0.74,
    driftAmp: 0,
    driftSpeed: 0,
  },
  {
    id: 'borealis',
    code: 'NODE-03',
    name: '赤砂冰冠核心信标',
    en: 'BOREALIS ANCIENT SEAL',
    yawDeg: 112, // Sweeping right-rear ridge rewarding true 360° exploration!
    pitchDeg: -4,
    dist: 150,
    mode: 'storm', // Dynamic drifting frequency during Martian dust-storm surge!
    hint: '火星沙暴导致目标频段漂移！实时微调频率（A / D 或滑块）持续追踪并锁死核心！',
    targetFreq: 0.56,
    targetPhase: 0.42,
    driftAmp: 0.14,
    driftSpeed: 0.85,
  },
];

function wrapDeg180(deg) {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  return d;
}

function createDustSpriteTexture() {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(255, 224, 185, 0.92)');
  g.addColorStop(0.35, 'rgba(232, 148, 92, 0.45)');
  g.addColorStop(1.0, 'rgba(180, 90, 48, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSolarFlareTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 0.48);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.14, 'rgba(218, 240, 255, 0.65)');
  g.addColorStop(0.42, 'rgba(255, 204, 142, 0.22)');
  g.addColorStop(1.0, 'rgba(255, 160, 96, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  const streak = ctx.createLinearGradient(0, cy, s, cy);
  streak.addColorStop(0, 'rgba(210, 238, 255, 0)');
  streak.addColorStop(0.5, 'rgba(240, 250, 255, 0.55)');
  streak.addColorStop(1, 'rgba(210, 238, 255, 0)');
  ctx.fillStyle = streak;
  ctx.beginPath();
  ctx.ellipse(cx, cy, s * 0.49, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 3A Photorealistic First-Person Mars Surface Explorer & Quantum Resonance Mini-Game.
 *
 * Uses a seamless 2048x1024 Unreal-Engine-5-grade equirectangular Mars panorama projected
 * onto an interactive 3D Three.js spherical dome, layered with real-time 3D windblown
 * Martian sand particles, 3D holographic ancient beacons anchored around the 360° canyon,
 * astronaut helmet visor HUD + 360° scrolling compass, and tactile oscilloscope tuning!
 */
export class MarsSurfaceExplorer {
  constructor({ audio, onKeyClaimed, onExitToOrbit }) {
    this.audio = audio;
    this.onKeyClaimed = onKeyClaimed;
    this.onExitToOrbit = onExitToOrbit;

    // DOM elements
    this.overlay = document.getElementById('mars-eva-overlay');
    this.canvas = document.getElementById('mars-eva-canvas');
    this.markersLayer = document.getElementById('mars-beacon-markers');
    this.compassStrip = document.getElementById('mars-compass-strip');
    this.compassHeading = document.getElementById('mars-compass-heading');
    this.beaconCounter = document.getElementById('mars-beacon-counter');
    this.reticle = document.getElementById('mars-visor-reticle');
    this.scanPrompt = document.getElementById('mars-scan-prompt');
    this.scanPromptTitle = document.getElementById('mars-scan-prompt-title');
    this.btnStartScan = document.getElementById('btn-mars-start-scan');
    this.btnReturnOrbit = document.getElementById('btn-mars-return-orbit');

    // Oscilloscope Mini-Game Panel
    this.tunerPanel = document.getElementById('mars-tuner-panel');
    this.tunerTitle = document.getElementById('mars-tuner-title');
    this.tunerHint = document.getElementById('mars-tuner-hint');
    this.oscCanvas = document.getElementById('mars-osc-canvas');
    this.oscCtx = this.oscCanvas ? this.oscCanvas.getContext('2d') : null;
    this.sliderFreq = document.getElementById('mars-slider-freq');
    this.sliderPhase = document.getElementById('mars-slider-phase');
    this.phaseRow = document.getElementById('mars-phase-row');
    this.lockMeterFill = document.getElementById('mars-lock-fill');
    this.lockMeterPct = document.getElementById('mars-lock-pct');
    this.btnCloseTuner = document.getElementById('btn-mars-close-tuner');

    // Ares Key Acquisition Victory Banner
    this.keyModal = document.getElementById('mars-key-modal');
    this.keyCaptainText = document.getElementById('mars-key-captain-text');
    this.btnKeyContinue = document.getElementById('btn-mars-key-continue');

    // Runtime state
    this.active = false;
    this.initialized3D = false;
    this.rafId = null;
    this.lastTs = 0;
    this.elapsed = 0;

    // First-person camera spherical orientation (yawDeg=0 faces straight ahead at Olympus Mons & Martian Sun!)
    this.yawDeg = 0;
    this.pitchDeg = -2;
    this.targetYawDeg = 0;
    this.targetPitchDeg = -2;
    this.currentFov = 68;
    this.targetFov = 68;

    this.dragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.keysDown = { left: false, right: false, up: false, down: false };

    // Beacon & mini-game state
    this.alreadyHadKey = false;
    this.captainName = '自由试飞员';
    this.beacons = [];
    this.focusedBeacon = null; // Beacon currently inside helmet center aim cone
    this.activeTunerBeacon = null; // Beacon currently being decoded in oscilloscope
    this.playerFreq = 0.2;
    this.playerPhase = 0.2;
    this.lockProgress = 0; // 0..1
    this.keyJustClaimed = false;

    this._markerElements = new Map();
    this._boundResize = () => this._resize();
    this._boundKeyDown = (e) => this._onKeyDown(e);
    this._boundKeyUp = (e) => this._onKeyUp(e);

    this._bindUI();
  }

  _bindUI() {
    this.btnReturnOrbit?.addEventListener('click', () => {
      this.audio?.playClick();
      this.close(false);
    });

    this.btnStartScan?.addEventListener('click', () => {
      if (this.focusedBeacon && !this.focusedBeacon.locked) {
        this._openTuner(this.focusedBeacon);
      }
    });

    this.btnCloseTuner?.addEventListener('click', () => {
      this.audio?.playClick();
      this._closeTuner();
    });

    this.btnKeyContinue?.addEventListener('click', () => {
      this.audio?.playClick();
      this.close(true);
    });

    this.sliderFreq?.addEventListener('input', () => {
      this.playerFreq = parseFloat(this.sliderFreq.value);
    });
    this.sliderPhase?.addEventListener('input', () => {
      this.playerPhase = parseFloat(this.sliderPhase.value);
    });

    // Smooth first-person mouse drag look on the 3D Mars canvas
    this.canvas?.addEventListener('pointerdown', (e) => {
      if (!this.active || this.activeTunerBeacon || this.keyJustClaimed) return;
      this.dragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.active || !this.dragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      // Natural grab-and-look rotation
      this.targetYawDeg -= dx * 0.22;
      this.targetPitchDeg = THREE.MathUtils.clamp(this.targetPitchDeg + dy * 0.16, -34, 46);
    });

    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });
  }

  _init3DScene() {
    if (this.initialized3D || !this.canvas) return;
    this.initialized3D = true;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x160a06);

    this.camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 1200);
    this.camera.rotation.order = 'YXZ';

    // 1) Photorealistic 360° Seamless Equirectangular Mars Panorama Dome (UE5 / The Martian grade!)
    const loader = new THREE.TextureLoader();
    const panoTex = loader.load('./art/mars-surface-360.jpg');
    panoTex.colorSpace = THREE.SRGBColorSpace;
    panoTex.minFilter = THREE.LinearMipmapLinearFilter;
    panoTex.magFilter = THREE.LinearFilter;
    panoTex.anisotropy = 8;

    const domeGeo = new THREE.SphereGeometry(420, 72, 48);
    // Flip inside-out so we stand inside the seamless panoramic world
    domeGeo.scale(-1, 1, 1);
    const domeMat = new THREE.MeshBasicMaterial({ map: panoTex, depthWrite: false });
    this.domeMesh = new THREE.Mesh(domeGeo, domeMat);
    // Align dome so yaw=0 looks straight at the center of our panorama (Valles Marineris + Olympus Mons + Sun!)
    this.domeMesh.rotation.y = Math.PI * 0.5;
    this.scene.add(this.domeMesh);

    // 2) Optical Martian Pale-Blue Sun Shimmer Sprite aligned to sun position in panorama (~yaw +14°, pitch +6°)
    const flareTex = createSolarFlareTexture();
    const sunSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flareTex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const sunAz = THREE.MathUtils.degToRad(13.5);
    const sunEl = THREE.MathUtils.degToRad(6.2);
    const sunR = 360;
    sunSprite.position.set(
      Math.sin(sunAz) * Math.cos(sunEl) * sunR,
      Math.sin(sunEl) * sunR,
      -Math.cos(sunAz) * Math.cos(sunEl) * sunR
    );
    sunSprite.scale.set(110, 110, 1);
    this.sunFlareSprite = sunSprite;
    this.scene.add(sunSprite);

    // 3) Real-Time 3D Windblown Martian Red Sand & Atmospheric Dust Motes (true 3D depth parallax!)
    const dustCount = 680;
    const dustPos = new Float32Array(dustCount * 3);
    const dustVel = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 10 + Math.random() * 145;
      const a = Math.random() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = (Math.random() - 0.42) * 58;
      dustPos[i * 3 + 2] = Math.sin(a) * r;

      dustVel[i * 3] = 5.5 + Math.random() * 8.5; // steady Martian crosswind!
      dustVel[i * 3 + 1] = (Math.random() - 0.45) * 1.4;
      dustVel[i * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      map: createDustSpriteTexture(),
      color: 0xffba82,
      size: 1.55,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.dustVel = dustVel;
    this.scene.add(this.dustPoints);

    // 4) 3 Monumental 3D Ancient Quantum Beacons anchored around the 360° Martian Canyon!
    this.beaconsGroup = new THREE.Group();
    this.scene.add(this.beaconsGroup);
    this._build3DBeacons();

    // 5) Skyward Convergence Halo (blazes gold overhead when all 3 beacons synchronize!)
    const skyHaloGeo = new THREE.TorusGeometry(28, 0.7, 12, 64);
    skyHaloGeo.rotateX(Math.PI / 2);
    this.skyHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffd275,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.skyHaloMesh = new THREE.Mesh(skyHaloGeo, this.skyHaloMat);
    this.skyHaloMesh.position.set(0, 88, -110);
    this.scene.add(this.skyHaloMesh);
  }

  _build3DBeacons() {
    this.beacons = BEACON_SPECS.map((spec) => {
      const yawRad = THREE.MathUtils.degToRad(spec.yawDeg);
      const pitchRad = THREE.MathUtils.degToRad(spec.pitchDeg);
      const pos = new THREE.Vector3(
        Math.sin(yawRad) * Math.cos(pitchRad) * spec.dist,
        Math.sin(pitchRad) * spec.dist,
        -Math.cos(yawRad) * Math.cos(pitchRad) * spec.dist
      );

      const grp = new THREE.Group();
      grp.position.copy(pos);

      // Vertical translucent quantum energy beam shooting up from the canyon floor
      const beamUniforms = {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(0x46e6ff) },
        uLocked: { value: 0 },
      };
      const beamGeo = new THREE.CylinderGeometry(1.15, 2.8, 128, 20, 1, true);
      beamGeo.translate(0, 56, 0);
      const beamMat = new THREE.ShaderMaterial({
        uniforms: beamUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uLocked;
          varying vec2 vUv;
          void main() {
            float fadeTop = smoothstep(1.0, 0.12, vUv.y);
            float fadeBot = smoothstep(0.0, 0.08, vUv.y);
            float pulse = sin(vUv.y * 24.0 - uTime * (4.5 + uLocked * 5.0)) * 0.5 + 0.5;
            float alpha = (0.14 + pulse * 0.24) * fadeTop * fadeBot * (0.85 + uLocked * 0.45);
            gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.88));
          }
        `,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      grp.add(beamMesh);

      // Floating glowing octahedral quantum crystal core
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0x7ef2ff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(3.4, 0), coreMat);
      coreMesh.position.y = 4.0;
      grp.add(coreMesh);

      // Twin counter-rotating holographic gyroscope rings
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x56e4ff,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.22, 8, 44), ringMat);
      ringA.position.y = 4.0;
      grp.add(ringA);

      const ringB = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.16, 8, 48), ringMat.clone());
      ringB.position.y = 4.0;
      ringB.rotation.x = Math.PI / 2.4;
      grp.add(ringB);

      this.beaconsGroup.add(grp);

      return {
        ...spec,
        pos,
        group: grp,
        beamUniforms,
        coreMesh,
        coreMat,
        ringA,
        ringB,
        ringMatA: ringMat,
        ringMatB: ringB.material,
        locked: false,
      };
    });
  }

  _rebuildMarkerElements() {
    if (!this.markersLayer) return;
    this.markersLayer.innerHTML = '';
    this._markerElements.clear();

    for (const b of this.beacons) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'mars-beacon-tag';
      el.innerHTML = `
        <span class="mbt-diamond"></span>
        <span class="mbt-body">
          <strong class="mbt-name">${b.name}</strong>
          <span class="mbt-sub">${b.code} · 点击或对准扫描</span>
        </span>
      `;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.locked || this.keyJustClaimed) return;
        // Smoothly swivel helmet camera straight onto the clicked beacon and open tuner!
        this.targetYawDeg = b.yawDeg;
        this.targetPitchDeg = b.pitchDeg + 2;
        this._openTuner(b);
      });
      this.markersLayer.appendChild(el);
      this._markerElements.set(b.id, el);
    }
  }

  open({ captainName = '自由试飞员', alreadyHasKey = false } = {}) {
    if (!this.overlay) return;
    this._init3DScene();

    this.active = true;
    this.captainName = captainName;
    this.alreadyHadKey = !!alreadyHasKey;
    this.keyJustClaimed = false;
    this.activeTunerBeacon = null;
    this.focusedBeacon = null;
    this.dragging = false;
    this.keysDown = { left: false, right: false, up: false, down: false };

    // Dramatic visor wake-up tilt sweeping smoothly onto the sunlit Valles Marineris vista!
    this.yawDeg = -10;
    this.pitchDeg = -14;
    this.targetYawDeg = 0;
    this.targetPitchDeg = -1.5;
    this.currentFov = 78;
    this.targetFov = 66;
    this.elapsed = 0;

    // Reset beacon states (if key already obtained on this run, start with all 3 locked as scenic vista!)
    this.beacons.forEach((b) => {
      b.locked = this.alreadyHadKey;
      this._applyBeaconVisual(b);
    });
    this.skyHaloMat.opacity = this.alreadyHadKey ? 0.55 : 0.0;

    this._rebuildMarkerElements();
    this._updateBeaconCounterUI();
    this.tunerPanel?.classList.add('hidden');
    this.keyModal?.classList.add('hidden');
    this.scanPrompt?.classList.add('hidden');

    this.overlay.classList.remove('hidden');
    this._resize();

    window.addEventListener('resize', this._boundResize);
    window.addEventListener('keydown', this._boundKeyDown, true);
    window.addEventListener('keyup', this._boundKeyUp, true);

    this.audio?.playAirlockOpen?.();
    this.audio?.setMarsWindActive?.(true);

    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  close(claimedKeyNow = false) {
    if (!this.active) return;
    this.active = false;
    this.dragging = false;
    this.activeTunerBeacon = null;
    cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this._boundResize);
    window.removeEventListener('keydown', this._boundKeyDown, true);
    window.removeEventListener('keyup', this._boundKeyUp, true);

    this.audio?.setMarsWindActive?.(false);
    this.audio?.updateResonanceSynth?.(0, false);

    this.overlay?.classList.add('hidden');
    this.tunerPanel?.classList.add('hidden');
    this.keyModal?.classList.add('hidden');
    this.onExitToOrbit?.({ claimedKeyNow });
  }

  _resize() {
    if (!this.renderer || !this.camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _onKeyDown(e) {
    if (!this.active) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (this.activeTunerBeacon) {
        this._closeTuner();
      } else if (this.keyJustClaimed) {
        this.close(true);
      } else {
        this.close(false);
      }
      return;
    }

    if (this.keyJustClaimed) {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        this.close(true);
      }
      return;
    }

    if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      this.keysDown.left = true;
      e.preventDefault();
      e.stopPropagation();
    } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      this.keysDown.right = true;
      e.preventDefault();
      e.stopPropagation();
    } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
      this.keysDown.up = true;
      e.preventDefault();
      e.stopPropagation();
    } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
      this.keysDown.down = true;
      e.preventDefault();
      e.stopPropagation();
    } else if ((e.code === 'Space' || e.code === 'Enter') && !this.activeTunerBeacon) {
      if (this.focusedBeacon && !this.focusedBeacon.locked) {
        e.preventDefault();
        e.stopPropagation();
        this._openTuner(this.focusedBeacon);
      }
    }
  }

  _onKeyUp(e) {
    if (!this.active) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keysDown.left = false;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keysDown.right = false;
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keysDown.up = false;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') this.keysDown.down = false;
  }

  _applyBeaconVisual(b) {
    const colHex = b.locked ? 0xffcf64 : 0x46e6ff;
    const coreHex = b.locked ? 0xffe9a6 : 0x8ef4ff;
    b.beamUniforms.uColor.value.setHex(colHex);
    b.beamUniforms.uLocked.value = b.locked ? 1.0 : 0.0;
    b.coreMat.color.setHex(coreHex);
    b.ringMatA.color.setHex(colHex);
    b.ringMatB.color.setHex(b.locked ? 0x58f7c8 : 0x56d8ff);

    const el = this._markerElements.get(b.id);
    if (el) {
      el.classList.toggle('is-locked', b.locked);
      const sub = el.querySelector('.mbt-sub');
      if (sub) {
        sub.textContent = b.locked ? '✓ 已完成量子谐振同步' : `${b.code} · 点击或对准按 SPACE 破译`;
      }
    }
  }

  _updateBeaconCounterUI() {
    const lockedCount = this.beacons.filter((b) => b.locked).length;
    if (this.beaconCounter) {
      this.beaconCounter.textContent = `${lockedCount} / ${this.beacons.length}`;
    }
  }

  _openTuner(beacon) {
    if (!beacon || beacon.locked) return;
    this.audio?.playClick();
    this.activeTunerBeacon = beacon;
    this.lockProgress = 0;

    // Pick initial player frequency far enough from target so player actively tunes it!
    this.playerFreq = beacon.targetFreq > 0.5 ? 0.18 : 0.82;
    this.playerPhase = beacon.mode === 'dual' ? (beacon.targetPhase > 0.5 ? 0.16 : 0.84) : beacon.targetPhase;

    if (this.sliderFreq) this.sliderFreq.value = String(this.playerFreq);
    if (this.sliderPhase) this.sliderPhase.value = String(this.playerPhase);
    if (this.phaseRow) this.phaseRow.classList.toggle('hidden', beacon.mode !== 'dual');
    if (this.tunerTitle) this.tunerTitle.textContent = `量子频谱破译 · ${beacon.name}`;
    if (this.tunerHint) this.tunerHint.textContent = beacon.hint;
    if (this.lockMeterFill) this.lockMeterFill.style.width = '0%';
    if (this.lockMeterPct) this.lockMeterPct.textContent = '0%';

    this.targetFov = 54; // Cinema zoom in slightly toward the glowing 3D Martian beacon!
    this.scanPrompt?.classList.add('hidden');
    this.tunerPanel?.classList.remove('hidden');
  }

  _closeTuner() {
    this.activeTunerBeacon = null;
    this.lockProgress = 0;
    this.targetFov = 66;
    this.tunerPanel?.classList.add('hidden');
    this.audio?.updateResonanceSynth?.(0, false);
  }

  _completeActiveBeacon() {
    const b = this.activeTunerBeacon;
    if (!b) return;
    b.locked = true;
    this._applyBeaconVisual(b);
    this._closeTuner();
    this._updateBeaconCounterUI();

    const lockedCount = this.beacons.filter((item) => item.locked).length;
    this.audio?.playBeaconLocked?.(lockedCount);

    if (lockedCount >= this.beacons.length && !this.alreadyHadKey) {
      this._triggerAresKeyReward();
    }
  }

  _triggerAresKeyReward() {
    this.keyJustClaimed = true;
    this.alreadyHadKey = true;
    this.targetYawDeg = 6;
    this.targetPitchDeg = 8;
    this.targetFov = 62;
    this.audio?.playKeyAcquired?.();
    this.onKeyClaimed?.();

    if (this.keyCaptainText) {
      this.keyCaptainText.textContent = `舰长 ${this.captainName} 已完成火星全境 3 处远古地脉信标谐振 · 成功同步第 1 枚时空奇点密钥！`;
    }
    setTimeout(() => {
      if (this.active && this.keyJustClaimed) {
        this.keyModal?.classList.remove('hidden');
      }
    }, 650);
  }

  _updateTunerAndOscilloscope(dt) {
    const b = this.activeTunerBeacon;
    if (!b) return;

    // Keyboard fine-tuning controls (A/D for frequency, W/S for phase)
    const tuneRate = 0.56;
    if (this.keysDown.left) this.playerFreq = Math.max(0.05, this.playerFreq - tuneRate * dt);
    if (this.keysDown.right) this.playerFreq = Math.min(0.95, this.playerFreq + tuneRate * dt);
    if (b.mode === 'dual') {
      if (this.keysDown.down) this.playerPhase = Math.max(0.0, this.playerPhase - tuneRate * dt);
      if (this.keysDown.up) this.playerPhase = Math.min(1.0, this.playerPhase + tuneRate * dt);
    }

    if (this.sliderFreq && (this.keysDown.left || this.keysDown.right)) {
      this.sliderFreq.value = this.playerFreq.toFixed(3);
    }
    if (this.sliderPhase && b.mode === 'dual' && (this.keysDown.up || this.keysDown.down)) {
      this.sliderPhase.value = this.playerPhase.toFixed(3);
    }

    // Dynamic drifting target frequency for Beacon 3 (Martian Dust Storm!)
    const liveTargetFreq = THREE.MathUtils.clamp(
      b.targetFreq + Math.sin(this.elapsed * b.driftSpeed) * b.driftAmp,
      0.14,
      0.86
    );
    const liveTargetPhase = b.targetPhase;

    const freqErr = Math.abs(this.playerFreq - liveTargetFreq);
    const phaseErr = b.mode === 'dual' ? Math.abs(this.playerPhase - liveTargetPhase) : 0;
    const combinedErr = Math.hypot(freqErr, phaseErr * 0.85);

    const matchQuality = THREE.MathUtils.clamp(1 - combinedErr / 0.28, 0, 1);
    const inLockWindow = freqErr < 0.068 && (b.mode !== 'dual' || phaseErr < 0.085);

    if (inLockWindow) {
      this.lockProgress = Math.min(1, this.lockProgress + dt / 1.25);
    } else {
      this.lockProgress = Math.max(0, this.lockProgress - dt * 0.48);
    }

    if (this.lockMeterFill) this.lockMeterFill.style.width = `${Math.round(this.lockProgress * 100)}%`;
    if (this.lockMeterPct) this.lockMeterPct.textContent = `${Math.round(this.lockProgress * 100)}%`;
    this.tunerPanel?.classList.toggle('is-resonating', inLockWindow);

    this.audio?.updateResonanceSynth?.(matchQuality, true);

    // Draw razor-sharp live dual-wave holographic oscilloscope
    this._drawOscilloscope(liveTargetFreq, liveTargetPhase, inLockWindow);

    if (this.lockProgress >= 1.0) {
      this._completeActiveBeacon();
    }
  }

  _drawOscilloscope(targetFreq, targetPhase, isLocked) {
    const c = this.oscCanvas;
    const ctx = this.oscCtx;
    if (!c || !ctx) return;

    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle holographic calibration grid
    ctx.strokeStyle = 'rgba(130, 210, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const drawWave = (freqNorm, phaseNorm, strokeStyle, lineWidth, glowColor) => {
      const cycles = 2.0 + freqNorm * 5.2;
      const phaseRad = phaseNorm * Math.PI * 2;
      const scroll = this.elapsed * 3.2;

      ctx.save();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.shadowBlur = 12;
      ctx.shadowColor = glowColor;
      ctx.beginPath();
      for (let px = 0; px <= w; px += 3) {
        const u = px / w;
        const env = Math.sin(u * Math.PI); // Smooth tapered ends
        const yVal =
          Math.sin(u * Math.PI * 2 * cycles + phaseRad - scroll) * 0.72 +
          Math.sin(u * Math.PI * 4 * cycles + phaseRad * 1.4 - scroll * 1.35) * 0.24;
        const py = h * 0.5 + yVal * (h * 0.36) * (0.28 + 0.72 * env);
        if (px === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    };

    // Target Ancient Martian Golden-Amber Wave
    drawWave(targetFreq, targetPhase, 'rgba(255, 198, 92, 0.88)', 2.4, 'rgba(255, 180, 62, 0.7)');

    // Player Ark Cyan (turns radiant Emerald-White when locked in resonance!)
    const playerCol = isLocked ? '#6effcc' : '#58e6ff';
    const playerGlow = isLocked ? 'rgba(110, 255, 204, 0.95)' : 'rgba(88, 230, 255, 0.8)';
    drawWave(this.playerFreq, this.playerPhase, playerCol, isLocked ? 3.2 : 2.5, playerGlow);
  }

  _updateCompassUI() {
    const heading = ((Math.round(this.yawDeg) % 360) + 360) % 360;
    if (this.compassHeading) {
      this.compassHeading.textContent = `${String(heading).padStart(3, '0')}°`;
    }
    if (!this.compassStrip) return;

    // Build crisp 180° visible azimuth compass strip centered on player's live yawDeg
    const cardinals = [
      { deg: 0, label: 'N · 奥林匹斯' },
      { deg: 45, label: 'NE' },
      { deg: 90, label: 'E' },
      { deg: 135, label: 'SE' },
      { deg: 180, label: 'S' },
      { deg: -135, label: 'SW' },
      { deg: -90, label: 'W' },
      { deg: -45, label: 'NW · 水手峡谷' },
    ];

    let html = '';
    for (const c of cardinals) {
      const diff = wrapDeg180(c.deg - this.yawDeg);
      if (Math.abs(diff) <= 78) {
        const leftPct = 50 + (diff / 78) * 48;
        html += `<span class="mc-tick" style="left:${leftPct.toFixed(1)}%">${c.label}</span>`;
      }
    }

    // Beacon directional pips right on the live visor compass!
    for (const b of this.beacons) {
      const diff = wrapDeg180(b.yawDeg - this.yawDeg);
      const clamped = THREE.MathUtils.clamp(diff, -76, 76);
      const leftPct = 50 + (clamped / 78) * 48;
      const cls = b.locked ? 'mc-pip is-locked' : 'mc-pip';
      html += `<span class="${cls}" style="left:${leftPct.toFixed(1)}%" title="${b.name}">◆</span>`;
    }
    this.compassStrip.innerHTML = html;
  }

  _updateProjectedBeaconMarkers() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const v = new THREE.Vector3();
    let bestFocus = null;
    let bestScreenDist = 148; // Generous reticle capture zone (px)

    for (const b of this.beacons) {
      const el = this._markerElements.get(b.id);
      if (!el) continue;

      v.copy(b.pos);
      v.y += 10;
      v.project(this.camera);

      if (v.z > 1.0) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const onScreen = sx > 48 && sx < w - 48 && sy > 70 && sy < h - 70;
      if (!onScreen) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      el.style.opacity = this.activeTunerBeacon ? '0.28' : '1';
      el.style.pointerEvents = this.activeTunerBeacon || b.locked ? 'none' : 'auto';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;

      const distToCenter = Math.hypot(sx - w * 0.5, sy - h * 0.5);
      if (!b.locked && distToCenter < bestScreenDist) {
        bestScreenDist = distToCenter;
        bestFocus = b;
      }
      el.classList.toggle('is-targeted', bestFocus === b);
    }

    this.focusedBeacon = bestFocus;
    if (this.reticle) {
      this.reticle.classList.toggle('is-locked-on', !!bestFocus && !this.activeTunerBeacon);
    }

    if (this.scanPrompt) {
      const showPrompt = !!bestFocus && !this.activeTunerBeacon && !this.keyJustClaimed;
      this.scanPrompt.classList.toggle('hidden', !showPrompt);
      if (showPrompt && this.scanPromptTitle) {
        this.scanPromptTitle.textContent = `${bestFocus.name} · 信号已捕获`;
      }
    }
  }

  _loop(ts) {
    if (!this.active) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += dt;

    // 1) Keyboard smooth 360° free-look when NOT actively tuning oscilloscope
    if (!this.activeTunerBeacon && !this.keyJustClaimed) {
      const yawSpd = 68;
      const pitchSpd = 42;
      if (this.keysDown.left) this.targetYawDeg -= yawSpd * dt;
      if (this.keysDown.right) this.targetYawDeg += yawSpd * dt;
      if (this.keysDown.up) this.targetPitchDeg = THREE.MathUtils.clamp(this.targetPitchDeg + pitchSpd * dt, -34, 46);
      if (this.keysDown.down) this.targetPitchDeg = THREE.MathUtils.clamp(this.targetPitchDeg - pitchSpd * dt, -34, 46);
    }

    // Silky damped astronaut head rotation + subtle living breathing sway
    const damp = Math.min(1, dt * 8.5);
    this.yawDeg += (this.targetYawDeg - this.yawDeg) * damp;
    this.pitchDeg += (this.targetPitchDeg - this.pitchDeg) * damp;
    const breathPitch = Math.sin(this.elapsed * 1.15) * 0.22;
    const breathRoll = Math.cos(this.elapsed * 0.85) * 0.16;

    this.camera.rotation.y = THREE.MathUtils.degToRad(-this.yawDeg);
    this.camera.rotation.x = THREE.MathUtils.degToRad(this.pitchDeg + breathPitch);
    this.camera.rotation.z = THREE.MathUtils.degToRad(breathRoll);

    if (Math.abs(this.currentFov - this.targetFov) > 0.05) {
      this.currentFov = THREE.MathUtils.lerp(this.currentFov, this.targetFov, Math.min(1, dt * 5.2));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 2) Animate real 3D windblown Martian red sand particles streaming around the astronaut!
    if (this.dustPoints) {
      const posAttr = this.dustPoints.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let x = posAttr.getX(i) + this.dustVel[i * 3] * dt;
        let y = posAttr.getY(i) + this.dustVel[i * 3 + 1] * dt;
        let z = posAttr.getZ(i) + this.dustVel[i * 3 + 2] * dt;
        if (x > 155) x -= 310;
        if (y > 32) y -= 58;
        if (y < -28) y += 58;
        if (z > 155) z -= 310;
        if (z < -155) z += 310;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }

    // 3) Animate 3D Ancient Beacons & convergence sky halo
    for (const b of this.beacons) {
      b.beamUniforms.uTime.value = this.elapsed;
      const spinMult = b.locked ? 2.4 : 1.0;
      b.coreMesh.rotation.y += dt * 1.2 * spinMult;
      b.coreMesh.position.y = 4.0 + Math.sin(this.elapsed * 2.2 + b.yawDeg) * 0.8;
      b.ringA.rotation.x += dt * 0.9 * spinMult;
      b.ringA.rotation.y += dt * 1.1 * spinMult;
      b.ringB.rotation.z -= dt * 1.3 * spinMult;
    }

    if (this.skyHaloMesh) {
      const targetHaloOp = this.keyJustClaimed || this.alreadyHadKey ? 0.68 : 0.0;
      this.skyHaloMat.opacity = THREE.MathUtils.lerp(this.skyHaloMat.opacity, targetHaloOp, Math.min(1, dt * 2.4));
      this.skyHaloMesh.rotation.z += dt * 0.45;
    }

    if (this.sunFlareSprite) {
      const sc = 108 + Math.sin(this.elapsed * 1.8) * 6;
      this.sunFlareSprite.scale.set(sc, sc, 1);
    }

    // 4) Update Tuner Mini-Game, Compass & Projected Beacon UI
    this._updateTunerAndOscilloscope(dt);
    this._updateCompassUI();
    this._updateProjectedBeaconMarkers();

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
}

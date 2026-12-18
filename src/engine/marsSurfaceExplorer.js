import * as THREE from 'three';

const LANE_X = [-4.6, 0, 4.6];
const GOAL_DISTANCE_M = 1600;
const BASE_SPEED = 48; // m/s (crisp exhilarating start)
const MAX_SPEED = 82; // m/s (high-octane canyon finale!)
const JUMP_VEL = 17.8;
const ROVER_GRAVITY = 48.0;

function wrapDeg180(deg) {
  return (((deg + 180) % 360) + 360) % 360 - 180;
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

function createMarsTrackTexture() {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Rich rusty Martian canyon floor with subtle basalt grit & tire tread texture
  ctx.fillStyle = '#7e3a20';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 1 + Math.random() * 4.5;
    const dark = Math.random() < 0.52;
    ctx.fillStyle = dark ? 'rgba(66, 24, 12, 0.28)' : 'rgba(216, 122, 68, 0.24)';
    ctx.fillRect(x, y, r * 1.4, r);
  }

  // Darkened central rover tracks in each of the 3 lanes
  for (const frac of [0.22, 0.5, 0.78]) {
    const cx = w * frac;
    ctx.fillStyle = 'rgba(42, 16, 9, 0.34)';
    ctx.fillRect(cx - 38, 0, 14, h);
    ctx.fillRect(cx + 24, 0, 14, h);
  }

  // Crisp glowing holographic lane divider strips (left/right edges & 2 inner dividers)
  const drawStrip = (x, color, dashed) => {
    ctx.fillStyle = color;
    if (!dashed) {
      ctx.fillRect(x - 4, 0, 8, h);
    } else {
      for (let y = 0; y < h; y += 64) {
        ctx.fillRect(x - 2.5, y, 5, 36);
      }
    }
  };
  drawStrip(16, 'rgba(255, 168, 86, 0.72)', false);
  drawStrip(w - 16, 'rgba(255, 168, 86, 0.72)', false);
  drawStrip(w * 0.36, 'rgba(104, 236, 255, 0.65)', true);
  drawStrip(w * 0.64, 'rgba(104, 236, 255, 0.65)', true);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 3A First-Person Mars Vista + 3D Martian Canyon Rover Runner (Subway Surfers / Temple Run style!)
 *
 * Mode 1 ('vista'):
 *   Stand on Valles Marineris ridge inside our seamless 2048x1024 UE5-grade 360° Mars panorama,
 *   freely look 360° around the sunlit red canyon & Olympus Mons with live 3D blowing red sand.
 * Mode 2 ('runner'):
 *   Launch the armored 6-wheel SHANNON ROVER-27 down a real 3D Martian canyon track!
 *   Switch 3 lanes (A/D), leap over magma chasms & laser barriers (Space/W), fast-drop (S),
 *   collect glowing Turbo Star Orbs, and smash through the 1,600m Ares Monolith Gate for Key #1!
 */
export class MarsSurfaceExplorer {
  constructor({ audio, onKeyClaimed, onExitToOrbit }) {
    this.audio = audio;
    this.onKeyClaimed = onKeyClaimed;
    this.onExitToOrbit = onExitToOrbit;

    // Root DOM
    this.overlay = document.getElementById('mars-eva-overlay');
    this.canvas = document.getElementById('mars-eva-canvas');

    // Vista HUD elements
    this.vistaHud = document.getElementById('mars-vista-hud');
    this.compassStrip = document.getElementById('mars-compass-strip');
    this.compassHeading = document.getElementById('mars-compass-heading');
    this.btnStartRunner = document.getElementById('btn-mars-start-runner');
    this.btnReturnOrbit = document.getElementById('btn-mars-return-orbit');

    // Runner HUD elements
    this.runnerHud = document.getElementById('mars-runner-hud');
    this.runDistText = document.getElementById('mr-dist-text');
    this.runDistBar = document.getElementById('mr-dist-bar');
    this.runSpeedText = document.getElementById('mr-speed-text');
    this.runShieldsEl = document.getElementById('mr-shields');
    this.runBannerEl = document.getElementById('mr-flash-banner');
    this.btnBackToVista = document.getElementById('btn-mr-back-vista');

    // Crash retry modal
    this.crashModal = document.getElementById('mars-crash-modal');
    this.crashDistText = document.getElementById('mars-crash-dist');
    this.btnCrashRetry = document.getElementById('btn-mars-crash-retry');
    this.btnCrashExit = document.getElementById('btn-mars-crash-exit');

    // Ares Key Acquisition Victory Banner
    this.keyModal = document.getElementById('mars-key-modal');
    this.keyCaptainText = document.getElementById('mars-key-captain-text');
    this.btnKeyContinue = document.getElementById('btn-mars-key-continue');

    // Core runtime state
    this.active = false;
    this.mode = 'vista'; // 'vista' | 'runner' | 'crash' | 'victory'
    this.initialized3D = false;
    this.rafId = null;
    this.lastTs = 0;
    this.elapsed = 0;

    // Vista 360° look state
    this.yawDeg = 0;
    this.pitchDeg = -2;
    this.targetYawDeg = 0;
    this.targetPitchDeg = -2;
    this.dragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.vistaKeys = { left: false, right: false, up: false, down: false };

    // Rover Runner gameplay state
    this.laneIndex = 1; // 0 = left, 1 = center, 2 = right
    this.roverX = 0;
    this.roverY = 0;
    this.roverVy = 0;
    this.roverBank = 0;
    this.roverPitch = 0;
    this.distanceM = 0;
    this.speedMS = BASE_SPEED;
    this.shields = 3;
    this.invulnTimer = 0;
    this.turboTimer = 0;
    this.orbStreak = 0;
    this.shakeMag = 0;
    this.nextSpawnZ = -65;
    this.finishGateSpawned = false;
    this.obstacles = [];
    this.orbs = [];
    this.canyonCliffs = [];
    this.runnerSparks = [];

    this.alreadyHadKey = false;
    this.captainName = '自由试飞员';
    this.keyJustClaimed = false;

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

    this.btnStartRunner?.addEventListener('click', () => {
      this.audio?.playClick();
      this._enterRunnerMode();
    });

    this.btnBackToVista?.addEventListener('click', () => {
      this.audio?.playClick();
      this._enterVistaMode();
    });

    this.btnCrashRetry?.addEventListener('click', () => {
      this.audio?.playClick();
      this._enterRunnerMode();
    });

    this.btnCrashExit?.addEventListener('click', () => {
      this.audio?.playClick();
      this._enterVistaMode();
    });

    this.btnKeyContinue?.addEventListener('click', () => {
      this.audio?.playClick();
      this.close(true);
    });

    // Clickable on-screen mobile/mouse runner pads
    document.querySelectorAll('[data-mr-action]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!this.active || this.mode !== 'runner') return;
        const act = btn.dataset.mrAction;
        if (act === 'left') this._shiftLane(-1);
        else if (act === 'right') this._shiftLane(1);
        else if (act === 'jump') this._triggerJump();
      });
    });

    // Smooth mouse-drag 360° look in Vista mode + swipe support in Runner mode!
    let swipeStartX = 0;
    let swipeStartY = 0;
    this.canvas?.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      if (this.mode === 'vista') {
        this.dragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.canvas.setPointerCapture?.(e.pointerId);
      } else if (this.mode === 'runner') {
        swipeStartX = e.clientX;
        swipeStartY = e.clientY;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.active || this.mode !== 'vista' || !this.dragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.targetYawDeg -= dx * 0.22;
      this.targetPitchDeg = THREE.MathUtils.clamp(this.targetPitchDeg + dy * 0.16, -34, 46);
    });

    window.addEventListener('pointerup', (e) => {
      if (this.mode === 'vista') {
        this.dragging = false;
      } else if (this.mode === 'runner' && swipeStartX) {
        const dx = e.clientX - swipeStartX;
        const dy = e.clientY - swipeStartY;
        swipeStartX = 0;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
          this._shiftLane(dx > 0 ? 1 : -1);
        } else if (dy < -36) {
          this._triggerJump();
        }
      }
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
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x160a06);
    this.scene.fog = new THREE.FogExp2(0x7c3e24, 0.0022);

    this.camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 1200);
    this.camera.rotation.order = 'YXZ';

    // Warm Martian sunlit directional + atmospheric hemisphere lighting for our 3D Canyon & Rover!
    const sunLight = new THREE.DirectionalLight(0xffdfc2, 2.6);
    sunLight.position.set(22, 46, -60);
    this.scene.add(sunLight);
    const fillLight = new THREE.HemisphereLight(0xffb478, 0x3b160c, 0.85);
    this.scene.add(fillLight);

    // 1) Photorealistic 360° Seamless Equirectangular Mars Panorama Dome (shared by Vista & Runner sky!)
    const loader = new THREE.TextureLoader();
    const panoTex = loader.load('./art/mars-surface-360.jpg');
    panoTex.colorSpace = THREE.SRGBColorSpace;
    panoTex.minFilter = THREE.LinearMipmapLinearFilter;
    panoTex.magFilter = THREE.LinearFilter;
    panoTex.anisotropy = 8;

    const domeGeo = new THREE.SphereGeometry(520, 72, 48);
    domeGeo.scale(-1, 1, 1);
    this.domeMesh = new THREE.Mesh(
      domeGeo,
      new THREE.MeshBasicMaterial({ map: panoTex, depthWrite: false, fog: false })
    );
    this.domeMesh.rotation.y = Math.PI * 0.5;
    this.scene.add(this.domeMesh);

    // 2) Optical Martian Sun Shimmer Sprite
    this.sunFlareSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSolarFlareTexture(),
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    const sunAz = THREE.MathUtils.degToRad(13.5);
    const sunEl = THREE.MathUtils.degToRad(6.2);
    this.sunFlareSprite.position.set(
      Math.sin(sunAz) * Math.cos(sunEl) * 440,
      Math.sin(sunEl) * 440,
      -Math.cos(sunAz) * Math.cos(sunEl) * 440
    );
    this.sunFlareSprite.scale.set(130, 130, 1);
    this.scene.add(this.sunFlareSprite);

    // 3) Real-Time 3D Windblown Martian Dust Motes
    const dustCount = 620;
    const dustPos = new Float32Array(dustCount * 3);
    const dustVel = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 160;
      dustPos[i * 3 + 1] = Math.random() * 44 - 4;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 180;
      dustVel[i * 3] = 5 + Math.random() * 7;
      dustVel[i * 3 + 1] = (Math.random() - 0.45) * 1.2;
      dustVel[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        map: createDustSpriteTexture(),
        color: 0xffba82,
        size: 1.45,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.dustVel = dustVel;
    this.scene.add(this.dustPoints);

    // 4) Real 3D Martian Canyon Runner World (hidden in Vista mode, active in Runner mode!)
    this.runnerGroup = new THREE.Group();
    this.runnerGroup.visible = false;
    this.scene.add(this.runnerGroup);

    this._buildRunnerTrackAndCliffs();
    this._buildArmoredMarsRover();
    this._buildSharedObstacleAssets();
  }

  _buildRunnerTrackAndCliffs() {
    // Endless scrolling 3-lane Martian Canyon Road
    this.trackTex = createMarsTrackTexture();
    const roadGeo = new THREE.PlaneGeometry(16.8, 280);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.trackTex,
      roughness: 0.88,
      metalness: 0.08,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -118);
    this.runnerGroup.add(roadMesh);

    // Broad outer Martian desert shoulders flanking the road
    const desertGeo = new THREE.PlaneGeometry(240, 300);
    desertGeo.rotateX(-Math.PI / 2);
    const desertMat = new THREE.MeshStandardMaterial({
      color: 0x6e311a,
      roughness: 0.96,
      metalness: 0.02,
    });
    const desertMesh = new THREE.Mesh(desertGeo, desertMat);
    desertMesh.position.set(0, -0.18, -120);
    this.runnerGroup.add(desertMesh);

    // Towering stratified crimson sandstone canyon cliffs rushing past on BOTH sides!
    const cliffMatA = new THREE.MeshStandardMaterial({ color: 0x9c4524, roughness: 0.92, metalness: 0.04 });
    const cliffMatB = new THREE.MeshStandardMaterial({ color: 0x763018, roughness: 0.94, metalness: 0.04 });
    this.canyonCliffs = [];

    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const w = 10 + Math.random() * 14;
      const h = 11 + Math.random() * 24;
      const d = 16 + Math.random() * 14;
      const geo = new THREE.CylinderGeometry(w * 0.55, w * 0.92, h, 6);
      const mesh = new THREE.Mesh(geo, i % 3 === 0 ? cliffMatB : cliffMatA);
      mesh.position.set(
        side * (16 + w * 0.48 + Math.random() * 8),
        h * 0.42 - 1,
        -i * 7.5 + 16
      );
      mesh.rotation.y = Math.random() * Math.PI;
      this.runnerGroup.add(mesh);
      this.canyonCliffs.push(mesh);
    }

    // Distant glowing Ares Key Finish Monolith Arch (moves in as you approach 1,600m!)
    const gate = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x261a24,
      metalness: 0.85,
      roughness: 0.25,
      emissive: 0x622614,
      emissiveIntensity: 0.5,
    });
    const goldGlow = new THREE.MeshBasicMaterial({
      color: 0xffd56e,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 22, 3.2), pillarMat);
    leftPillar.position.set(-10.5, 11, 0);
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 22, 3.2), pillarMat);
    rightPillar.position.set(10.5, 11, 0);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(24, 3.0, 3.4), pillarMat);
    topBeam.position.set(0, 21.5, 0);
    const energyCurtain = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.65, 10, 48, Math.PI), goldGlow);
    energyCurtain.position.set(0, 10.5, 0);
    gate.add(leftPillar, rightPillar, topBeam, energyCurtain);
    gate.visible = false;
    this.finishGate = gate;
    this.runnerGroup.add(gate);
  }

  _buildArmoredMarsRover() {
    // Sleek 6-wheel Armored Sci-Fi Mars Rover ("SHANNON ROVER-27")!
    this.roverGroup = new THREE.Group();
    this.roverBody = new THREE.Group();
    this.roverGroup.add(this.roverBody);

    const whiteArmor = new THREE.MeshStandardMaterial({ color: 0xf0f4ff, roughness: 0.28, metalness: 0.42 });
    const darkChassis = new THREE.MeshStandardMaterial({ color: 0x1e2538, roughness: 0.55, metalness: 0.65 });
    const goldAccent = new THREE.MeshStandardMaterial({
      color: 0xffc858,
      roughness: 0.24,
      metalness: 0.82,
      emissive: 0x4a2c08,
      emissiveIntensity: 0.35,
    });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x62f2ff });

    // Lower armored chassis
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 4.1), darkChassis);
    base.position.y = 0.92;
    this.roverBody.add(base);

    // Aerodynamic white-gold crew canopy
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.78, 2.5), whiteArmor);
    cab.position.set(0, 1.56, -0.15);
    this.roverBody.add(cab);

    // Sleek forward nose wedge
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.52, 1.25), whiteArmor);
    nose.position.set(0, 1.28, -1.65);
    nose.rotation.x = 0.28;
    this.roverBody.add(nose);

    // Glowing cyan rear visor strip & spoiler bar
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 0.52), goldAccent);
    spoiler.position.set(0, 2.08, 1.48);
    this.roverBody.add(spoiler);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.16, 0.12), cyanGlow);
    tailBar.position.set(0, 1.48, 1.98);
    this.roverBody.add(tailBar);

    // Twin Rear Plasma Boost Thrusters!
    this.thrusterFlames = [];
    const flameGeo = new THREE.ConeGeometry(0.32, 1.9, 12);
    flameGeo.rotateX(Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x64f4ff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sx of [-0.62, 0.62]) {
      const f = new THREE.Mesh(flameGeo, flameMat);
      f.position.set(sx, 1.0, 2.75);
      this.roverBody.add(f);
      this.thrusterFlames.push(f);
    }

    // 6 Chunky Spinning Mars Off-Road Wheels!
    this.roverWheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.9, metalness: 0.18 });
    const hubMat = new THREE.MeshBasicMaterial({ color: 0xffcc62 });
    for (const wz of [-1.45, 0.0, 1.45]) {
      for (const wx of [-1.34, 1.34]) {
        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.56, wz);
        wGrp.add(new THREE.Mesh(wheelGeo, tireMat));
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.48, 8).rotateZ(Math.PI / 2), hubMat);
        wGrp.add(hub);
        this.roverGroup.add(wGrp);
        this.roverWheels.push(wGrp);
      }
    }

    // Rover ground shadow
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x0a0402, transparent: true, opacity: 0.52 })
    );
    shadow.position.y = 0.04;
    this.roverShadow = shadow;
    this.runnerGroup.add(shadow);

    this.roverGroup.position.set(0, 0, 0);
    this.runnerGroup.add(this.roverGroup);
  }

  _buildSharedObstacleAssets() {
    // 1) Jagged Martian Basalt Boulder Geometry
    const bGeo = new THREE.DodecahedronGeometry(1.85, 1);
    const pos = bGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      v.multiplyScalar(0.82 + 0.34 * Math.sin(v.x * 3.1 + v.y * 2.7) * Math.cos(v.z * 3.5));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    bGeo.computeVertexNormals();
    this._boulderGeo = bGeo;
    this._boulderMat = new THREE.MeshStandardMaterial({ color: 0x5c2614, roughness: 0.92, metalness: 0.08 });

    // 2) Low Laser Energy Barrier Materials (Jump over with Space!)
    this._barrierPostMat = new THREE.MeshStandardMaterial({ color: 0x26283a, metalness: 0.8, roughness: 0.3 });
    this._barrierBeamMat = new THREE.MeshBasicMaterial({
      color: 0xff4668,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    });

    // 3) Glowing Magma Chasm Trench Material (Jump across with Space!)
    this._chasmMat = new THREE.MeshBasicMaterial({
      color: 0xff5a18,
      transparent: true,
      opacity: 0.92,
    });
    this._chasmRimMat = new THREE.MeshBasicMaterial({ color: 0x260804 });

    // 4) Collectible Golden-Cyan Turbo Star Orb!
    this._orbGeo = new THREE.OctahedronGeometry(0.92, 0);
    this._orbMat = new THREE.MeshBasicMaterial({ color: 0x72f6ff });
    this._orbHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffde72,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }

  open({ captainName = '自由试飞员', alreadyHasKey = false } = {}) {
    if (!this.overlay) return;
    this._init3DScene();

    this.active = true;
    this.captainName = captainName;
    this.alreadyHadKey = !!alreadyHasKey;
    this.keyJustClaimed = false;
    this.elapsed = 0;

    this.overlay.classList.remove('hidden');
    this._resize();
    this._enterVistaMode();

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
    cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this._boundResize);
    window.removeEventListener('keydown', this._boundKeyDown, true);
    window.removeEventListener('keyup', this._boundKeyUp, true);

    this.audio?.setMarsWindActive?.(false);
    this.overlay?.classList.add('hidden');
    this.keyModal?.classList.add('hidden');
    this.crashModal?.classList.add('hidden');

    this.onExitToOrbit?.({ claimedKeyNow: !!claimedKeyNow && this.keyJustClaimed });
  }

  _enterVistaMode() {
    this.mode = 'vista';
    this.dragging = false;
    this.vistaKeys = { left: false, right: false, up: false, down: false };
    this.yawDeg = -8;
    this.pitchDeg = -10;
    this.targetYawDeg = 0;
    this.targetPitchDeg = -1.5;

    if (this.runnerGroup) this.runnerGroup.visible = false;
    this.camera.position.set(0, 0, 0);
    this.camera.fov = 66;
    this.camera.updateProjectionMatrix();

    this.vistaHud?.classList.remove('hidden');
    this.runnerHud?.classList.add('hidden');
    this.crashModal?.classList.add('hidden');
    this.keyModal?.classList.add('hidden');

    if (this.btnStartRunner) {
      const sp = this.btnStartRunner.querySelector('span:last-child');
      if (sp) {
        sp.textContent = this.alreadyHadKey
          ? '🏎️ 再来一把火星峡谷越野跑酷'
          : '🏎️ 驾驶火星越野车 · 峡谷极速跑酷夺密钥';
      }
    }
  }

  _clearRunnerEntities() {
    for (const o of this.obstacles) this.runnerGroup.remove(o.mesh);
    for (const orb of this.orbs) this.runnerGroup.remove(orb.mesh);
    this.obstacles = [];
    this.orbs = [];
  }

  _enterRunnerMode() {
    this.mode = 'runner';
    this._clearRunnerEntities();

    this.laneIndex = 1;
    this.roverX = 0;
    this.roverY = 0;
    this.roverVy = 0;
    this.roverBank = 0;
    this.roverPitch = 0;
    this.distanceM = 0;
    this.speedMS = BASE_SPEED;
    this.shields = 3;
    this.invulnTimer = 0.8;
    this.turboTimer = 0;
    this.orbStreak = 0;
    this.shakeMag = 0;
    this.nextSpawnZ = -62;
    this.finishGateSpawned = false;

    if (this.finishGate) this.finishGate.visible = false;
    if (this.runnerGroup) this.runnerGroup.visible = true;

    this.vistaHud?.classList.add('hidden');
    this.crashModal?.classList.add('hidden');
    this.keyModal?.classList.add('hidden');
    this.runnerHud?.classList.remove('hidden');

    // Pre-populate upcoming canyon obstacles smoothly ahead
    for (let i = 0; i < 6; i++) {
      this._spawnTrackRow(-65 - i * 36);
    }
    this.nextSpawnZ = -65 - 6 * 36;

    this._syncRunnerHud();
    this._flashRunnerBanner('🏎️ 全速突袭 · 冲向 1,600m 赤穹遗迹！', 'cyan');
  }

  _flashRunnerBanner(text, tone = 'cyan') {
    if (!this.runBannerEl) return;
    this.runBannerEl.textContent = text;
    this.runBannerEl.dataset.tone = tone;
    this.runBannerEl.classList.remove('hidden', 'is-pop');
    void this.runBannerEl.offsetWidth;
    this.runBannerEl.classList.add('is-pop');
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => {
      this.runBannerEl?.classList.add('hidden');
    }, 1500);
  }

  _spawnTrackRow(zPos) {
    // Always guarantee at least 1 clearly passable lane (zero impossible walls!)
    const roll = Math.random();
    const lanes = [0, 1, 2];
    const safeLane = lanes[Math.floor(Math.random() * 3)];

    if (roll < 0.44) {
      // 1 or 2 Tall Basalt Boulders (dodge via A/D!)
      const count = this.distanceM > 350 && Math.random() < 0.55 ? 2 : 1;
      const blocked = lanes.filter((l) => l !== safeLane).slice(0, count);
      for (const l of blocked) {
        const mesh = new THREE.Mesh(this._boulderGeo, this._boulderMat);
        mesh.position.set(LANE_X[l], 1.55, zPos);
        mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        this.runnerGroup.add(mesh);
        this.obstacles.push({ type: 'boulder', lane: l, z: zPos, mesh, hit: false, jumpable: false, halfZ: 1.9 });
      }
    } else if (roll < 0.74) {
      // Low Crimson Laser Barrier (jump over with Space OR dodge!)
      const spanTwo = Math.random() < 0.52;
      const blocked = spanTwo ? lanes.filter((l) => l !== safeLane) : [lanes[(safeLane + 1) % 3]];
      for (const l of blocked) {
        const grp = new THREE.Group();
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.55, 0.32), this._barrierPostMat);
        postL.position.set(-1.95, 0.78, 0);
        const postR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.55, 0.32), this._barrierPostMat);
        postR.position.set(1.95, 0.78, 0);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.42, 0.22), this._barrierBeamMat);
        beam.position.set(0, 1.12, 0);
        grp.add(postL, postR, beam);
        grp.position.set(LANE_X[l], 0, zPos);
        this.runnerGroup.add(grp);
        this.obstacles.push({ type: 'barrier', lane: l, z: zPos, mesh: grp, hit: false, jumpable: true, halfZ: 1.2 });
      }
    } else {
      // Glowing Canyon Magma Chasm (Jump cleanly across with Space / W!)
      const blocked = Math.random() < 0.65 ? [0, 1, 2] : lanes.filter((l) => l !== safeLane);
      for (const l of blocked) {
        const grp = new THREE.Group();
        const outer = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.16, 6.2), this._chasmRimMat);
        outer.position.y = 0.04;
        const lava = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 4.8), this._chasmMat);
        lava.position.y = 0.06;
        grp.add(outer, lava);
        grp.position.set(LANE_X[l], 0, zPos);
        this.runnerGroup.add(grp);
        this.obstacles.push({ type: 'chasm', lane: l, z: zPos, mesh: grp, hit: false, jumpable: true, halfZ: 2.5 });
      }
    }

    // Spawn a tempting Turbo Star Orb in the safe lane (or floating high above a jumpable chasm!)
    if (Math.random() < 0.72) {
      const orbGrp = new THREE.Group();
      const core = new THREE.Mesh(this._orbGeo, this._orbMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 8, 24), this._orbHaloMat);
      orbGrp.add(core, ring);
      const jumpBonus = roll >= 0.74;
      const orbLane = jumpBonus ? 1 : safeLane;
      orbGrp.position.set(LANE_X[orbLane], jumpBonus ? 3.8 : 1.55, zPos - (jumpBonus ? 0 : 12));
      this.runnerGroup.add(orbGrp);
      this.orbs.push({ lane: orbLane, z: orbGrp.position.z, y: orbGrp.position.y, mesh: orbGrp, collected: false });
    }
  }

  _shiftLane(delta) {
    const next = THREE.MathUtils.clamp(this.laneIndex + delta, 0, 2);
    if (next !== this.laneIndex) {
      this.laneIndex = next;
      this.roverBank = -delta * 0.42;
      this.audio?.playRoverLaneSwap?.();
    }
  }

  _triggerJump() {
    if (this.roverY <= 0.12) {
      this.roverVy = JUMP_VEL;
      this.roverY = 0.14;
      this.audio?.playRoverJump?.();
    }
  }

  _triggerFastDrop() {
    if (this.roverY > 0.2) {
      this.roverVy = Math.min(this.roverVy, -26);
    }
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
      if (this.mode === 'runner' || this.mode === 'crash') {
        this._enterVistaMode();
      } else {
        this.close(this.mode === 'victory');
      }
      return;
    }

    if (this.mode === 'victory') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        this.close(true);
      }
      return;
    }

    if (this.mode === 'crash') {
      if (e.code === 'KeyR' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        this._enterRunnerMode();
      }
      return;
    }

    if (this.mode === 'vista') {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        this._enterRunnerMode();
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        this.vistaKeys.left = true;
        e.preventDefault();
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        this.vistaKeys.right = true;
        e.preventDefault();
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.vistaKeys.up = true;
        e.preventDefault();
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        this.vistaKeys.down = true;
        e.preventDefault();
      }
      return;
    }

    // Runner controls (instant zero-repeat lane swaps & crisp jumps!)
    if (this.mode === 'runner') {
      const codes = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
      if (codes.has(e.code)) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!e.repeat) {
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') this._shiftLane(-1);
        else if (e.code === 'KeyD' || e.code === 'ArrowRight') this._shiftLane(1);
        else if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') this._triggerJump();
        else if (e.code === 'KeyS' || e.code === 'ArrowDown') this._triggerFastDrop();
      }
    }
  }

  _onKeyUp(e) {
    if (!this.active) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.vistaKeys.left = false;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.vistaKeys.right = false;
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') this.vistaKeys.up = false;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') this.vistaKeys.down = false;
  }

  _syncRunnerHud() {
    const pct = Math.min(100, (this.distanceM / GOAL_DISTANCE_M) * 100);
    if (this.runDistText) this.runDistText.textContent = `${Math.floor(this.distanceM)} / ${GOAL_DISTANCE_M} m`;
    if (this.runDistBar) this.runDistBar.style.width = `${pct.toFixed(1)}%`;
    if (this.runSpeedText) this.runSpeedText.textContent = `${Math.round(this.speedMS * 3.6)} km/h`;
    if (this.runShieldsEl) {
      this.runShieldsEl.innerHTML = Array.from({ length: 3 }, (_, idx) =>
        `<span class="mr-shield-pip ${idx < this.shields ? 'is-active' : 'is-lost'}">🛡</span>`
      ).join('');
    }
  }

  _triggerRunnerVictory() {
    this.mode = 'victory';
    if (!this.alreadyHadKey) {
      this.keyJustClaimed = true;
      this.alreadyHadKey = true;
      this.onKeyClaimed?.();
    }
    this.audio?.playKeyAcquired?.();
    this.runnerHud?.classList.add('hidden');
    if (this.keyCaptainText) {
      this.keyCaptainText.textContent = `舰长 ${this.captainName} 驾驶火星越野车极限冲破 1,600m 水手峡谷，成功夺取第 1 枚时空奇点密钥！`;
    }
    setTimeout(() => {
      if (this.active && this.mode === 'victory') {
        this.keyModal?.classList.remove('hidden');
      }
    }, 360);
  }

  _triggerRunnerCrash() {
    this.mode = 'crash';
    this.shakeMag = 1.6;
    if (this.crashDistText) {
      this.crashDistText.textContent = `已突破水手峡谷 ${Math.floor(this.distanceM)} m / ${GOAL_DISTANCE_M} m · 越野车装甲耗尽！`;
    }
    this.crashModal?.classList.remove('hidden');
  }

  _updateCompassUI() {
    const heading = ((Math.round(this.yawDeg) % 360) + 360) % 360;
    if (this.compassHeading) this.compassHeading.textContent = `${String(heading).padStart(3, '0')}°`;
    if (!this.compassStrip) return;

    const cardinals = [
      { deg: 0, label: 'N · 奥林匹斯山' },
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
    this.compassStrip.innerHTML = html;
  }

  _updateRunner(dt) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.turboTimer > 0) this.turboTimer = Math.max(0, this.turboTimer - dt);
    this.shakeMag = Math.max(0, this.shakeMag - dt * 3.2);

    // Smooth speed escalation from 48 m/s up to 82 m/s (+ Turbo Star Orb Surge!)
    const progress = Math.min(1, this.distanceM / GOAL_DISTANCE_M);
    const targetSpeed = THREE.MathUtils.lerp(BASE_SPEED, MAX_SPEED, progress) + (this.turboTimer > 0 ? 24 : 0);
    this.speedMS = THREE.MathUtils.lerp(this.speedMS, targetSpeed, Math.min(1, dt * 4.5));
    const dz = this.speedMS * dt;
    this.distanceM += dz;

    // Scroll Martian canyon road texture & rushing cliff walls
    if (this.trackTex) {
      this.trackTex.offset.y += dz * 0.05;
    }
    for (const cliff of this.canyonCliffs) {
      cliff.position.z += dz;
      if (cliff.position.z > 28) {
        cliff.position.z -= 270;
      }
    }

    // Rover snappy lane spring interpolation + realistic banking roll & jump arc!
    const targetX = LANE_X[this.laneIndex];
    const prevX = this.roverX;
    this.roverX = THREE.MathUtils.lerp(this.roverX, targetX, Math.min(1, dt * 16));
    const latVel = (this.roverX - prevX) / Math.max(0.001, dt);
    this.roverBank = THREE.MathUtils.lerp(this.roverBank, -latVel * 0.015, Math.min(1, dt * 12));

    if (this.roverY > 0 || this.roverVy > 0) {
      this.roverY += this.roverVy * dt;
      this.roverVy -= ROVER_GRAVITY * dt;
      if (this.roverY <= 0) {
        this.roverY = 0;
        this.roverVy = 0;
      }
    }
    this.roverPitch = THREE.MathUtils.lerp(this.roverPitch, this.roverVy * 0.022, Math.min(1, dt * 10));

    this.roverGroup.position.set(this.roverX, this.roverY, 0);
    this.roverBody.rotation.set(this.roverPitch, -latVel * 0.008, this.roverBank);
    this.roverGroup.visible = this.invulnTimer <= 0 || Math.floor(this.elapsed * 20) % 2 === 0;

    // Ground shadow tracks rover X & scales gracefully during jumps
    if (this.roverShadow) {
      this.roverShadow.position.set(this.roverX, 0.04, 0);
      const sc = Math.max(0.45, 1 - this.roverY * 0.09);
      this.roverShadow.scale.set(sc, sc, 1);
    }

    // Spin 6 wheels & flicker twin plasma thruster jets!
    for (const w of this.roverWheels) {
      w.rotation.x -= dz * 1.4;
    }
    const jetScale = (this.turboTimer > 0 ? 1.85 : 1.0) + Math.sin(this.elapsed * 44) * 0.18;
    for (const f of this.thrusterFlames) {
      f.scale.set(1, 1, jetScale);
    }

    // Spawn ahead until finish gate approaches!
    const remainingM = GOAL_DISTANCE_M - this.distanceM;
    this.nextSpawnZ += dz;
    if (remainingM > 140 && this.nextSpawnZ > -220) {
      const gap = THREE.MathUtils.lerp(36, 26, progress);
      this.nextSpawnZ -= gap;
      this._spawnTrackRow(this.nextSpawnZ);
    }

    // Bring in the monumental Ares Monolith Finish Gate for the final 160m sprint!
    if (remainingM <= 180 && this.finishGate) {
      this.finishGate.visible = true;
      this.finishGate.position.set(0, 0, -remainingM);
    }

    // Update obstacles & collision checks
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      ob.z += dz;
      ob.mesh.position.z = ob.z;

      if (!ob.hit && Math.abs(ob.z) < ob.halfZ + 1.35) {
        const xDiff = Math.abs(this.roverX - LANE_X[ob.lane]);
        if (xDiff < 2.15) {
          const clearedByJump = ob.jumpable && this.roverY > 1.35;
          if (!clearedByJump && this.invulnTimer <= 0) {
            ob.hit = true;
            this.shields -= 1;
            this.orbStreak = 0;
            this.invulnTimer = 1.25;
            this.shakeMag = 1.15;
            this.audio?.playRoverCrash?.();
            this._flashRunnerBanner(
              this.shields > 0 ? `⚠ 撞击障碍！护盾剩余 ${this.shields} 格` : '💥 越野车护盾击穿！',
              'danger'
            );
            if (this.shields <= 0) {
              this._syncRunnerHud();
              this._triggerRunnerCrash();
              return;
            }
          }
        }
      }

      if (ob.z > 20) {
        this.runnerGroup.remove(ob.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Update Collectible Golden-Cyan Turbo Star Orbs!
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      orb.z += dz;
      orb.mesh.position.z = orb.z;
      orb.mesh.rotation.y += dt * 3.4;

      if (!orb.collected && Math.abs(orb.z) < 2.6) {
        const xDiff = Math.abs(this.roverX - LANE_X[orb.lane]);
        const yDiff = Math.abs(this.roverY + 1.2 - orb.y);
        if (xDiff < 2.4 && yDiff < 2.6) {
          orb.collected = true;
          this.runnerGroup.remove(orb.mesh);
          this.orbs.splice(i, 1);
          this.orbStreak += 1;
          this.turboTimer = 1.45;
          this.distanceM += 55; // Exciting forward surge!
          this.audio?.playRoverOrbPickup?.(this.orbStreak);
          this._flashRunnerBanner(`⚡ 涡轮加速！+55m 冲刺 (${this.orbStreak} 连击)`, 'gold');
          continue;
        }
      }

      if (orb.z > 18) {
        this.runnerGroup.remove(orb.mesh);
        this.orbs.splice(i, 1);
      }
    }

    // Dynamic low-slung Subway Surfers / OutRun chase camera looking straight down the Martian canyon!
    const shakeX = (Math.random() - 0.5) * this.shakeMag;
    const shakeY = (Math.random() - 0.5) * this.shakeMag;
    this.camera.position.set(this.roverX * 0.56 + shakeX, 5.4 + this.roverY * 0.35 + shakeY, 10.6);
    this.camera.lookAt(this.roverX * 0.28, 2.2 + this.roverY * 0.18, -38);

    const targetFov = this.turboTimer > 0 ? 79 : 68 + progress * 6;
    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }

    this._syncRunnerHud();

    // Crossed 1,600m Ares Monolith Gate -> VICTORY!!
    if (this.distanceM >= GOAL_DISTANCE_M) {
      this._triggerRunnerVictory();
    }
  }

  _loop(ts) {
    if (!this.active) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += dt;

    // Animate blowing 3D Martian sand motes (faster rush during Runner!)
    if (this.dustPoints) {
      const posAttr = this.dustPoints.geometry.attributes.position;
      const rushZ = this.mode === 'runner' ? this.speedMS * 1.1 : 0;
      for (let i = 0; i < posAttr.count; i++) {
        let x = posAttr.getX(i) + this.dustVel[i * 3] * dt;
        let y = posAttr.getY(i) + this.dustVel[i * 3 + 1] * dt;
        let z = posAttr.getZ(i) + (this.dustVel[i * 3 + 2] + rushZ) * dt;
        if (x > 80) x -= 160;
        if (y > 40) y -= 44;
        if (y < -4) y += 44;
        if (z > 40) z -= 180;
        if (z < -140) z += 180;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }

    if (this.mode === 'vista') {
      const yawSpd = 68;
      const pitchSpd = 42;
      if (this.vistaKeys.left) this.targetYawDeg -= yawSpd * dt;
      if (this.vistaKeys.right) this.targetYawDeg += yawSpd * dt;
      if (this.vistaKeys.up) this.targetPitchDeg = THREE.MathUtils.clamp(this.targetPitchDeg + pitchSpd * dt, -34, 46);
      if (this.vistaKeys.down) this.targetPitchDeg = THREE.MathUtils.clamp(this.targetPitchDeg - pitchSpd * dt, -34, 46);

      const damp = Math.min(1, dt * 8.5);
      this.yawDeg += (this.targetYawDeg - this.yawDeg) * damp;
      this.pitchDeg += (this.targetPitchDeg - this.pitchDeg) * damp;

      this.camera.position.set(0, 0, 0);
      this.camera.rotation.y = THREE.MathUtils.degToRad(-this.yawDeg);
      this.camera.rotation.x = THREE.MathUtils.degToRad(this.pitchDeg + Math.sin(this.elapsed * 1.1) * 0.2);
      this.camera.rotation.z = THREE.MathUtils.degToRad(Math.cos(this.elapsed * 0.85) * 0.14);
      this._updateCompassUI();
    } else if (this.mode === 'runner') {
      this._updateRunner(dt);
    } else if (this.mode === 'victory') {
      // Majestic slow victory orbit around the glowing Ares Monolith Gate!
      this.camera.position.set(Math.sin(this.elapsed * 0.5) * 8, 6.2, 12);
      this.camera.lookAt(0, 3.2, -14);
    }

    if (this.sunFlareSprite) {
      const sc = 126 + Math.sin(this.elapsed * 1.8) * 6;
      this.sunFlareSprite.scale.set(sc, sc, 1);
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
}

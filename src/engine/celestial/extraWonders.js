import * as THREE from 'three';
import { createLandingBeaconRig } from './homeWorlds.js';

function createSoftStarTex() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(180,235,255,0.75)');
  g.addColorStop(0.55, 'rgba(110,165,255,0.18)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1) SUPERNOVA REMNANT (SN-2027 · Veil / Crab Nebula Expanding Shockwave Shell)
 * Shattered lacy 3D O-III turquoise & H-alpha crimson filament shock-shell with a pulsing remnant core!
 */
export class SupernovaRemnantSystem {
  constructor(quality = 'cinematic') {
    this.id = 'supernova_remnant';
    this.name = '超新星爆发遗迹 · SN-2027';
    this.subtitle = '外星文明遗迹要塞 · 可着陆决斗夺取【原初密钥】';
    this.waypointColor = '#ff5e88';
    this.isLandable = true;

    this.radius = 250;
    this.position = new THREE.Vector3(2780, 420, 660);
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.shellUniforms = { uTime: { value: 0 } };
    this._buildShockShell();
    this._buildRemnantCoreAndEjecta();
    this._buildAlienCitadelAndLandingBeacon();
  }

  _buildShockShell() {
    const segs = this.quality === 'performance' ? 48 : 72;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.shellUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vLocal = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vView;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
                mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 4; i++) {
            v += a * noise3(p);
            p = p * 2.15 + vec3(11.3, 19.7, 7.1);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 p = normalize(vLocal);
          // Veil Nebula shredded plasma lace filaments (ridged FBM!)
          float n1 = fbm(p * 4.2 + vec3(uTime * 0.02));
          float n2 = fbm(p * 8.6 + vec3(n1 * 2.4));
          float ridge1 = 1.0 - abs(n1 * 2.0 - 1.0);
          float ridge2 = 1.0 - abs(n2 * 2.0 - 1.0);
          float lace = pow(ridge1, 2.6) * 0.65 + pow(ridge2, 3.2) * 0.55;

          // Limb-brightened translucent expanding shockwave shell!
          float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 1.75);
          float holes = smoothstep(0.24, 0.72, n1);

          vec3 colO3Cyan    = vec3(0.16, 0.84, 0.96);
          vec3 colHAlphaRed = vec3(0.96, 0.24, 0.42);
          vec3 colGoldShock = vec3(1.0, 0.74, 0.34);

          vec3 col = mix(colO3Cyan, colHAlphaRed, smoothstep(0.32, 0.75, n2));
          col = mix(col, colGoldShock, pow(ridge2, 4.0) * 0.65);

          float alpha = (lace * (0.28 + fresnel * 0.85) + fresnel * 0.22) * holes;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, clamp(alpha * 0.82, 0.0, 0.88));
        }
      `,
    });

    this.shellMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.shellMesh);

    // Secondary slightly smaller inner teal O-III synchrotron shell
    const innerMesh = new THREE.Mesh(new THREE.SphereGeometry(this.radius * 0.84, 40, 30), mat);
    innerMesh.rotation.set(1.2, 0.8, 0.5);
    this.group.add(innerMesh);
  }

  _buildRemnantCoreAndEjecta() {
    const tex = createSoftStarTex();
    const core = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        color: 0xc2f4ff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    core.scale.set(95, 95, 1);
    this.group.add(core);
    this.coreSprite = core;

    // 500 radially expanding glowing ejecta filaments & shock sparks
    const count = this.quality === 'performance' ? 280 : 500;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const c1 = new THREE.Color(0x52e8ff);
    const c2 = new THREE.Color(0xff527a);
    const c3 = new THREE.Color(0xffd278);

    for (let i = 0; i < count; i++) {
      const r = 40 + Math.pow(Math.random(), 0.55) * (this.radius * 1.05);
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph);
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const c = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
      sizes[i] = 2.6 + Math.random() * 5.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    const pMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: /* glsl */ `
        attribute float aSize;
        varying vec3 vCol;
        void main() {
          vCol = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (76.0 / max(10.0, -mv.z)), 1.4, 14.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vCol;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vCol, exp(-d * d * 20.0) * 0.85);
        }
      `,
    });
    const pts = new THREE.Points(geo, pMat);
    pts.frustumCulled = false;
    this.group.add(pts);
  }

  _buildAlienCitadelAndLandingBeacon() {
    // Stationary polar Alien Civilization Fortress crowning the Supernova shock shell (+Y pole stays fixed during Y spin!)
    this.landingNormal = new THREE.Vector3(0, 1, 0);

    const citadel = new THREE.Group();
    citadel.position.set(0, this.radius - 2, 0);

    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x161224,
      metalness: 0.88,
      roughness: 0.24,
      emissive: 0x3b1238,
      emissiveIntensity: 0.55,
    });
    const neonMat = new THREE.MeshBasicMaterial({
      color: 0xff52a8,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cyanMat = new THREE.MeshBasicMaterial({
      color: 0x56f0ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Octagonal ancient alien combat deck
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(28, 34, 6.5, 8), obsidianMat);
    citadel.add(deck);

    // Glowing arena perimeter conduit ring
    const deckRing = new THREE.Mesh(new THREE.TorusGeometry(30.5, 0.8, 10, 48), neonMat);
    deckRing.rotation.x = Math.PI / 2;
    deckRing.position.y = 3.2;
    citadel.add(deckRing);

    // 4 Towering Alien Monolith Obelisks framing the duel platform
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const ob = new THREE.Mesh(new THREE.ConeGeometry(3.2, 26, 4), obsidianMat);
      ob.position.set(Math.cos(a) * 26, 14, Math.sin(a) * 26);
      citadel.add(ob);

      const rune = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.25, 6, 20), i % 2 === 0 ? neonMat : cyanMat);
      rune.rotation.x = Math.PI / 2;
      rune.position.set(Math.cos(a) * 26, 17, Math.sin(a) * 26);
      citadel.add(rune);
    }

    this.citadelGroup = citadel;
    this.group.add(citadel);

    this.landingBeacon = createLandingBeaconRig({
      surfaceRadius: this.radius + 1.5,
      normalDir: this.landingNormal,
      colorHex: 0xff5ca8,
      beamHeight: 74,
      padRadius: 15,
    });
    this.group.add(this.landingBeacon.rigGroup);
  }

  getLandingSite() {
    const worldPos = this.position.clone().addScaledVector(this.landingNormal, this.radius + 2.0);
    return {
      siteId: this.id,
      siteName: '超新星外星文明要塞 · SN-2027 决斗台',
      worldPos,
      surfaceNormal: this.landingNormal.clone(),
      surfaceRadius: this.radius + 2.0,
      approachRadius: 145,
      safeSpeedKmS: 960,
      overviewDist: 440,
      isEasterEgg: false,
    };
  }

  plantCaptainFlag(captainName) {
    this.landingBeacon?.plantFlag(captainName);
  }

  setDockedMode(docked) {
    this.landingBeacon?.setDockedMode(docked);
  }

  resetLandingState() {
    this.landingBeacon?.resetFlag();
  }

  update(dt, elapsed) {
    this.shellUniforms.uTime.value = elapsed;
    this.group.rotation.y = elapsed * 0.012;
    const s = 92 + Math.sin(elapsed * 5.5) * 10;
    this.coreSprite.scale.set(s, s, 1);
    this.landingBeacon?.update(dt, elapsed);
  }

  evaluatePhysics(shipPos, shipVel, shipRadius = 3.6, inSafeLandingCorridor = false) {
    const dist = shipPos.distanceTo(this.position);
    const altitude = Math.max(0, dist - this.radius);

    // Solid non-penetrable planetary shell (identical to Earth/Mars) & zero slingshot boost so docking is smooth!
    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < this.radius * 1.85,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      cryoIntensity: 0,
      heatIntensity: 0,
      windIntensity: 0,
      inSlingshotZone: false,
      instantFatalCause:
        !inSafeLandingCorridor && dist <= this.radius * 1.02
          ? '超速撞击超新星爆发遗迹外星要塞壳层 · 未按规程减速泊岸导致解体'
          : null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: 0,
      warningText: '',
      warningSub: '',
    };
  }
}

/**
 * 2) HELIX EYE NEBULA ("Eye of God" · NGC-7293)
 * Iconic cosmic glowing iris: turquoise inner eye, sunset-orange & crimson radial cometary knots,
 * and a serene hot white dwarf right in the pupil! Flying through the eye gently recharges shields!
 */
export class HelixEyeSystem {
  constructor(quality = 'cinematic') {
    this.id = 'helix_eye';
    this.name = '上帝之眼 · 赫利克斯星云';
    this.subtitle = 'NGC-7293 行星状星云 · 穿眼共鸣庇护区';
    this.waypointColor = '#46f0c8';

    this.radius = 275;
    this.position = new THREE.Vector3(-2680, -340, 790);
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    // Face gracefully toward the galactic center so the iconic "Eye" gazes across space!
    this.group.lookAt(0, 0, -900);

    this.eyeUniforms = { uTime: { value: 0 } };
    this.calibrationReady = false;
    this.calibrated = false;
    this._buildCosmicIris();
    this._buildWhiteDwarfPupil();
    this._buildCalibrationPortalRing();
  }

  setCalibrationState(ready, done) {
    this.calibrationReady = !!ready;
    this.calibrated = !!done;
    if (this.calRingGroup) {
      this.calRingGroup.visible = this.calibrationReady || this.calibrated;
    }
  }

  _buildCosmicIris() {
    // Twin slightly offset glowing iris planes + 3D volumetric torus giving full parallax from every angle!
    const eyeMat = new THREE.ShaderMaterial({
      uniforms: this.eyeUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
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
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          // Elliptical eye contour
          vec2 ep = vec2(p.x * 0.92, p.y * 1.08);
          float r = length(ep);
          if (r > 1.0) discard;

          float ang = atan(ep.y, ep.x);
          // Authentic Helix Nebula radial cometary spokes pointing straight toward the central white dwarf!
          float spokes1 = sin(ang * 42.0 + r * 6.0 - uTime * 0.3) * 0.5 + 0.5;
          float spokes2 = sin(ang * 78.0 - r * 9.0 + uTime * 0.2) * 0.5 + 0.5;
          float filaments = 0.55 + 0.45 * mix(spokes1, spokes2, 0.45);

          // Inner cyan-emerald pupil glow -> bright golden-amber ring -> outer crimson-rose shell
          float pupilGlow = exp(-pow(r * 2.2, 2.0)) * 0.42;
          float irisRing  = exp(-pow((r - 0.58) / 0.22, 2.0));
          float outerRim  = exp(-pow((r - 0.80) / 0.14, 2.0));

          vec3 colCyan    = vec3(0.18, 0.82, 0.88);
          vec3 colGold    = vec3(1.0, 0.68, 0.24);
          vec3 colCrimson = vec3(0.92, 0.22, 0.30);

          vec3 col = colCyan * (pupilGlow + irisRing * 0.55);
          col = mix(col, colGold, smoothstep(0.42, 0.68, r) * irisRing);
          col += colCrimson * outerRim * filaments * 0.85;

          float alpha = (pupilGlow + irisRing * filaments * 0.62 + outerRim * filaments * 0.52) * smoothstep(1.0, 0.78, r);
          if (alpha < 0.008) discard;
          gl_FragColor = vec4(col, clamp(alpha * 0.82, 0.0, 0.86));
        }
      `,
    });

    const planeGeo = new THREE.PlaneGeometry(this.radius * 2.15, this.radius * 2.15);
    const layer1 = new THREE.Mesh(planeGeo, eyeMat);
    const layer2 = new THREE.Mesh(planeGeo, eyeMat);
    layer2.position.z = 42;
    layer2.rotation.z = 0.45;
    layer2.scale.setScalar(0.92);
    const layer3 = new THREE.Mesh(planeGeo, eyeMat);
    layer3.position.z = -42;
    layer3.rotation.z = -0.35;
    layer3.scale.setScalar(0.88);
    this.group.add(layer1, layer2, layer3);

    // 3D Volumetric Torus ring for unmistakable 3D depth when viewed edge-on!
    const torusMat = new THREE.MeshBasicMaterial({
      color: 0xe85a48,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const torus = new THREE.Mesh(new THREE.TorusGeometry(this.radius * 0.62, 42, 16, 64), torusMat);
    this.group.add(torus);
  }

  _buildWhiteDwarfPupil() {
    const tex = createSoftStarTex();
    const dwarf = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        color: 0xe4fbff,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    dwarf.scale.set(68, 68, 1);
    this.group.add(dwarf);
    this.dwarf = dwarf;
  }

  _buildCalibrationPortalRing() {
    // Luminous Golden-Emerald Spacetime Calibration Ring illuminating the Helix Pupil once both keys are collected!
    this.calRingGroup = new THREE.Group();
    this.calRingGroup.visible = false;

    this.calRingOuter = new THREE.Mesh(
      new THREE.TorusGeometry(118, 2.2, 12, 72),
      new THREE.MeshBasicMaterial({
        color: 0xffe27a,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.calRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(86, 1.4, 10, 64),
      new THREE.MeshBasicMaterial({
        color: 0x56f7d8,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.calRingGroup.add(this.calRingOuter, this.calRingInner);
    this.group.add(this.calRingGroup);
  }

  update(dt, elapsed) {
    this.eyeUniforms.uTime.value = elapsed;
    const p = 64 + Math.sin(elapsed * 3.1) * 6;
    this.dwarf.scale.set(p, p, 1);
    if (this.calRingGroup && this.calRingGroup.visible) {
      this.calRingOuter.rotation.z += dt * 0.48;
      this.calRingInner.rotation.z -= dt * 0.72;
      const pulse = 0.72 + Math.sin(elapsed * 4.2) * 0.2;
      this.calRingOuter.material.opacity = this.calibrated ? 0.42 : pulse;
    }
  }

  evaluatePhysics(shipPos) {
    const dist = shipPos.distanceTo(this.position);
    const inPupil = dist < 175;
    const calibrationTriggered = this.calibrationReady && !this.calibrated && dist < 170;

    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.calibrationReady && !this.calibrated
        ? '双密钥共鸣就绪 · 穿越瞳孔校准最终关卡坐标！'
        : this.subtitle,
      dist,
      altitude: Math.max(0, dist - 40),
      discoveryEligible: dist < this.radius * 1.65,
      helixCalibrationTriggered: calibrationTriggered,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      cryoIntensity: 0,
      heatIntensity: 0,
      windIntensity: 0,
      sanctuaryHealRate: inPupil ? 22 : 0,
      inSlingshotZone: false,
      // Safe to fly straight through the Helix Pupil during calibration!
      instantFatalCause: !this.calibrationReady && !this.calibrated && dist < 12 ? '撞击上帝之眼中央炽热白矮星 · 船体解体' : null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: inPupil || (this.calibrationReady && !this.calibrated && dist < 380) ? 1 : 0,
      warningText:
        this.calibrationReady && !this.calibrated
          ? '👁 穿越「上帝之眼」虹膜瞳孔 · 时空校准准备就绪！'
          : inPupil
            ? '✦ 穿行「上帝之眼」星云瞳孔 · HELIX SANCTUARY'
            : '',
      warningSub:
        this.calibrationReady && !this.calibrated
          ? '双密钥共鸣强烈！直穿中央星云瞳孔以解封隐藏最终关卡坐标！'
          : inPupil
            ? '古老白矮星柔和星风正在修复量子护盾 (+22 HP/s)'
            : '',
    };
  }
}

/**
 * 3) ANCIENT DYSON SPHERE MEGASTRUCTURE (Kepler-Ω Type-II Civilization Wonder!)
 * Blazing golden star encased inside a rotating geodesic hexagonal Dyson lattice shell + collector rings!
 */
export class DysonSphereSystem {
  constructor(quality = 'cinematic') {
    this.id = 'dyson_sphere';
    this.name = '远古戴森球遗迹 · KEPLER-Ω';
    this.subtitle = 'Ⅱ型文明恒星巨构 · 戴森壳层汲能';
    this.waypointColor = '#ffd452';

    this.starRadius = 96;
    this.radius = 148; // Outer Dyson geodesic cage radius
    this.position = new THREE.Vector3(-620, 1380, 2080);
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.starUniforms = { uTime: { value: 0 } };
    this._buildCaptiveSun();
    this._buildDysonGeodesicShell();
  }

  _buildCaptiveSun() {
    const geo = new THREE.SphereGeometry(this.starRadius, 48, 36);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        varying vec3 vLocal;
        void main() {
          vLocal = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vView;
        varying vec3 vLocal;
        void main() {
          float pulse = sin(vLocal.x * 16.0 + uTime * 1.4) * cos(vLocal.y * 14.0 - uTime) * sin(vLocal.z * 16.0);
          float ndv = max(0.0, dot(normalize(vNormal), normalize(vView)));
          vec3 col = mix(vec3(0.95, 0.56, 0.14), vec3(1.0, 0.94, 0.72), smoothstep(-0.4, 0.6, pulse) * 0.6 + ndv * 0.4);
          gl_FragColor = vec4(col * 0.85, 1.0);
        }
      `,
    });
    this.group.add(new THREE.Mesh(geo, mat));
  }

  _buildDysonGeodesicShell() {
    // Rotating outer geodesic Dyson structural cage (wireframe + solid obsidian armor struts!)
    const cageGeo = new THREE.IcosahedronGeometry(this.radius, 2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xffd770,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
    });
    this.cageOuter = new THREE.Mesh(cageGeo, wireMat);
    this.group.add(this.cageOuter);

    // Secondary counter-rotating inner cyan energy-collector lattice
    const innerGeo = new THREE.IcosahedronGeometry(this.radius * 0.88, 1);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x5be8ff,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
    });
    this.cageInner = new THREE.Mesh(innerGeo, innerMat);
    this.group.add(this.cageInner);

    // 3 Colossal Equatorial Dyson Power-Beam Collector Rings
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x1e2436,
      metalness: 0.88,
      roughness: 0.25,
      emissive: 0x4a3410,
      emissiveIntensity: 0.55,
    });
    this.rings = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(this.radius * (1.16 + i * 0.12), 4.2 - i * 0.7, 10, 84), armorMat);
      r.rotation.set(i * 1.05, i * 0.7, 0);
      this.group.add(r);
      this.rings.push(r);
    }
  }

  update(dt, elapsed) {
    this.starUniforms.uTime.value = elapsed;
    this.cageOuter.rotation.y = elapsed * 0.045;
    this.cageOuter.rotation.x = elapsed * 0.018;
    this.cageInner.rotation.y = -elapsed * 0.075;
    this.rings.forEach((r, i) => {
      r.rotation.z += dt * (0.06 + i * 0.035) * (i % 2 === 0 ? 1 : -1);
    });
  }

  evaluatePhysics(shipPos) {
    const toCenter = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toCenter.length());
    const inHarvestShell = dist >= this.starRadius * 1.24 && dist <= this.radius * 1.48;
    const inCoreHeat = dist < this.starRadius * 1.24;

    const forceVector = new THREE.Vector3();
    if (dist < 460) {
      forceVector.copy(toCenter).divideScalar(dist).multiplyScalar(Math.min(50, 320000 / (dist * dist)));
    }

    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude: Math.max(0, dist - this.radius),
      discoveryEligible: dist < 340,
      forceVector,
      gravityG: forceVector.length() / 9.8,
      inCriticalZone: inCoreHeat,
      hazardDepth: inCoreHeat ? 0.78 : 0,
      criticalLimitSec: 1.9,
      criticalFatalCause: '坠入戴森球核心俘获恒星日冕 · 星舰被极致光热汽化',
      criticalLabel: '戴森核过热',
      cryoIntensity: 0,
      heatIntensity: dist < 260 ? THREE.MathUtils.clamp((260 - dist) / 150, 0, 1) : 0,
      windIntensity: 0,
      sanctuaryHealRate: inHarvestShell ? 14 : 0,
      inSlingshotZone: inHarvestShell,
      instantFatalCause: dist <= this.starRadius * 1.06 ? '撞击戴森球中央恒星表面 · 瞬间气化解体' : null,
      continuousDps: inCoreHeat ? 38 : 0,
      collisionHit: null,
      warningLevel: inCoreHeat ? 2 : inHarvestShell ? 1 : 0,
      warningText: inCoreHeat
        ? '🔥 戴森球核心恒星过热告警'
        : inHarvestShell
          ? '✦ 戴森能量集束区 · DYSON ENERGY SIPHON'
          : '',
      warningSub: inCoreHeat
        ? '距离俘获恒星过近！立刻冲出戴森壳层！'
        : inHarvestShell
          ? '正在汲取戴森球恒星能量流，获得加速与护盾充能！'
          : '',
    };
  }
}

/**
 * 4) ROGUE CRYO-OBSIDIAN RINGWORLD (Gliese-X)
 * Wandering dark-space rogue exoplanet split by bioluminescent sapphire cryo-magma fissures + twin tilted crystal rings!
 */
export class RogueCryoWorldSystem {
  constructor(sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize(), quality = 'cinematic') {
    this.id = 'rogue_cryo_world';
    this.name = '流浪冰晶行星 · GLIESE-X';
    this.subtitle = '深暗固态流浪行星 · 可低速着陆补给';
    this.waypointColor = '#7d8eff';
    this.isLandable = true;

    this.radius = 94;
    this.position = new THREE.Vector3(880, -1120, 1780);
    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.planetUniforms = { uTime: { value: 0 }, uSunDir: { value: this.sunDir.clone() } };
    this._buildObsidianCryoBody();
    this._buildTwinTiltedCrystalRings();

    // Landing beacon mounted cleanly at the northern obsidian pole between the twin crystal rings!
    this.landingNormal = new THREE.Vector3(-0.22, 0.94, -0.26).normalize();
    this.beacon = createLandingBeaconRig({
      surfaceRadius: this.radius,
      normalDir: this.landingNormal,
      colorHex: 0x7cb8ff,
      beamHeight: 68,
      padRadius: 10.5,
    });
    this.group.add(this.beacon.group);
    this._worldPadPos = new THREE.Vector3();
  }

  _buildObsidianCryoBody() {
    const segs = this.quality === 'performance' ? 48 : 72;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.planetUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vLocal;
        varying vec3 vWN;
        varying vec3 vWP;
        void main() {
          vLocal = normalize(position);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWP = wp.xyz;
          vWN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSunDir;
        varying vec3 vLocal;
        varying vec3 vWN;
        varying vec3 vWP;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
                mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 4; i++) {
            v += a * noise3(p);
            p = p * 2.15 + vec3(17.1, 9.3, 21.7);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          float n1 = fbm(vLocal * 4.5);
          float n2 = fbm(vLocal * 9.8 + vec3(n1 * 2.1));
          // Glowing bioluminescent sapphire tectonic cryo-fissures cracking across pitch-black obsidian crust!
          float ridge = abs(n2 - 0.5) * 2.0;
          float fissure = 1.0 - smoothstep(0.0, 0.12, ridge);
          float pulse = 0.72 + 0.28 * sin(uTime * 2.2 + n1 * 8.0);

          vec3 crust = mix(vec3(0.05, 0.07, 0.13), vec3(0.14, 0.18, 0.28), n1);
          vec3 glowVeins = mix(vec3(0.16, 0.58, 1.0), vec3(0.68, 0.94, 1.0), fissure) * fissure * pulse * 0.92;

          vec3 N = normalize(vWN);
          vec3 V = normalize(cameraPosition - vWP);
          float ndl = smoothstep(-0.15, 0.9, dot(N, normalize(uSunDir)));
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);

          vec3 col = crust * (0.12 + ndl * 0.58) + glowVeins + vec3(0.28, 0.52, 1.0) * fresnel * 0.44;
          gl_FragColor = vec4(min(col, vec3(0.75)), 1.0);
        }
      `,
    });
    this.planetMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.planetMesh);
  }

  _buildTwinTiltedCrystalRings() {
    const ringMat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vPos;
        void main() {
          float r = length(vPos.xz);
          float bands = sin(r * 1.9) * 0.5 + 0.5;
          float edge = smoothstep(126.0, 140.0, r) * (1.0 - smoothstep(205.0, 222.0, r));
          vec3 col = mix(vec3(0.28, 0.48, 0.96), vec3(0.65, 0.92, 1.0), bands);
          gl_FragColor = vec4(col, edge * (0.18 + 0.34 * bands));
        }
      `,
    });

    const g1 = new THREE.RingGeometry(126, 222, 128);
    g1.rotateX(-Math.PI / 2);
    this.ring1 = new THREE.Mesh(g1, ringMat);
    this.ring1.rotation.set(0.42, 0.2, 0.55);
    this.group.add(this.ring1);

    this.ring2 = new THREE.Mesh(g1, ringMat);
    this.ring2.rotation.set(-0.58, -0.3, -0.45);
    this.ring2.scale.setScalar(0.86);
    this.group.add(this.ring2);
  }

  getLandingSite() {
    this._worldPadPos.copy(this.position).addScaledVector(this.landingNormal, this.radius + 0.5);
    return {
      siteId: this.id,
      siteName: '流浪冰晶行星 · 黑曜石极地遗迹坪',
      subtitle: '双晶环极寒着陆点 · 护盾全满 / 真实模式 +1 层量子护盾',
      worldPos: this._worldPadPos.clone(),
      surfaceNormal: this.landingNormal.clone(),
      approachRadius: 76,
      surfaceRadius: this.radius,
      overviewDist: 345,
      safeSpeedKmS: 960,
      isEasterEgg: false,
    };
  }

  setDockedMode(isDocked) {
    this.beacon.setDockedMode(isDocked);
  }

  plantCaptainFlag(captainName) {
    this.beacon.plantFlag(captainName);
  }

  resetLandingState() {
    this.beacon.resetFlag();
  }

  update(dt, elapsed) {
    this.planetUniforms.uTime.value = elapsed;
    this.planetMesh.rotation.y = elapsed * 0.024;
    this.ring1.rotation.y = elapsed * 0.04;
    this.ring2.rotation.y = -elapsed * 0.055;
    this.beacon.update(dt, elapsed);
  }

  evaluatePhysics(shipPos, shipVel, shipRadius = 3.6, isSafeLanding = false) {
    const toPlanet = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toPlanet.length());
    const forceVector = new THREE.Vector3();
    if (dist < 380 && !isSafeLanding) {
      forceVector.copy(toPlanet).divideScalar(dist).multiplyScalar(Math.min(48, 260000 / (dist * dist)));
    }
    const cryo = dist < 245 && !isSafeLanding ? THREE.MathUtils.clamp((245 - dist) / 145, 0, 0.85) : 0;

    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude: Math.max(0, dist - this.radius),
      discoveryEligible: dist < 290,
      forceVector,
      gravityG: forceVector.length() / 9.8,
      inCriticalZone: false,
      hazardDepth: 0,
      cryoIntensity: cryo,
      heatIntensity: 0,
      windIntensity: 0,
      inSlingshotZone: dist >= 130 && dist <= 220,
      instantFatalCause:
        !isSafeLanding && dist <= this.radius * 1.05 ? '超速撞击流浪冰晶行星黑曜石地壳 · 星舰粉碎解体' : null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: cryo > 0.25 ? 1 : 0,
      warningText: cryo > 0.25 ? '❄ 流浪暗星极寒双环带 · ROGUE CRYO WORLD' : '',
      warningSub: cryo > 0.25 ? '幽蓝冰脉深寒正在冷却船体，穿行双倾角晶环可借力加速！' : '',
    };
  }
}

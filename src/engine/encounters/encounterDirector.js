import * as THREE from 'three';

/**
 * 3A Emergent Deep-Space Dynamic Encounter Director (v2 — Extreme Hazards & Anti-Beeline Interdiction!)
 *
 * Non-scripted, spatial & escalating deep-space crisis simulator with 10 distinct 3D encounters:
 *   [Standard / Discovery Encounters]
 *   1) Rogue Twin-Tail Ice Comet (anti-sunward ion tail + curved dust tail + coma sampling)
 *   2) Crossing Meteoroid Swarm (38 tumbling rocks)
 *   3) Solar Flare CME Storm (genuine planetary eclipse shadow shelter mechanic!)
 *   4) Space-Time Gravitational Anomaly Vortex
 *   5) Unidentified Signal Source (USS — Ancient Probe / Crystal Cluster / Trap)
 *
 *   [NEW Extreme High-Difficulty Crises — Countering straight-line Hyper-Cruise rushes!]
 *   6) Gamma-Ray Burst Sweep (900-unit lethal relativistic radiation cylinder locking onto your vector!)
 *   7) Coronal Plasma Ejection Wall (roaring fiery wave with a narrow cyan magnetic safe-rift eye to thread!)
 *   8) Dark-Matter Singularity Minefield (INTERDICTS Hyper-Cruise! 9 pulling rifts in a 3D gauntlet!)
 *   9) Hypervelocity Cryo-Shrapnel Barrage (64 blazing-fast ice spears + flash-freeze chill!)
 *  10) EMP Magnetar Lightning Storm (INTERDICTS Hyper-Cruise + 3D plasma lightning arcs + steering torque interference!)
 *
 * Also enforces Deep-Space Escalation & an automatic Omega Gate Guardian Crisis at < 980u from the Wormhole!
 */
export class DynamicEncounterDirector {
  constructor(scene, sunDir, celestialSystems = [], quality = 'cinematic') {
    this.scene = scene;
    this.sunDir = sunDir.clone().normalize();
    this.celestialSystems = celestialSystems;
    this.quality = quality;

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.activeEncounters = [];
    this.cooldownSec = 6.5;
    this.lastType = null;
    this.omegaGuardianTriggered = false;

    this.solarFlareVisual = 0;
    this.gammaGlitchVisual = 0;
    this.inSolarShadow = false;
    this.pendingNotifications = [];

    this._softGlowTex = this._createSoftGlowTexture();
    this._sharedRockGeo = this._createJaggedRockGeo();
    this._sharedRockMat = new THREE.MeshStandardMaterial({
      color: 0x9e8f80,
      roughness: 0.86,
      metalness: 0.14,
    });
    this._sharedIceSpearGeo = new THREE.OctahedronGeometry(1, 0);
    this._sharedIceSpearGeo.scale(0.65, 0.65, 2.8);
    this._sharedIceSpearMat = new THREE.MeshStandardMaterial({
      color: 0xc2f2ff,
      emissive: 0x2c88cc,
      emissiveIntensity: 0.68,
      roughness: 0.25,
      metalness: 0.2,
    });

    this._dummy = new THREE.Object3D();
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();
  }

  _createSoftGlowTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(180,232,255,0.68)');
    g.addColorStop(0.6, 'rgba(100,170,255,0.16)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  _createJaggedRockGeo() {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = 0.68 + 0.48 * Math.sin(v.x * 5.1 + v.y * 4.7) * Math.cos(v.z * 5.9);
      v.multiplyScalar(n);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  _pushLog(kind, text, sound = null) {
    this.pendingNotifications.push({ kind, text, sound });
  }

  consumeNotifications() {
    if (this.pendingNotifications.length === 0) return [];
    const list = this.pendingNotifications;
    this.pendingNotifications = [];
    return list;
  }

  reset() {
    for (const enc of this.activeEncounters) {
      this._disposeEncounter(enc);
    }
    this.activeEncounters = [];
    this.cooldownSec = 6.0;
    this.lastType = null;
    this.omegaGuardianTriggered = false;
    this.solarFlareVisual = 0;
    this.gammaGlitchVisual = 0;
    this.inSolarShadow = false;
    this.pendingNotifications = [];
  }

  /**
   * Triggers a non-scripted encounter weighted by depth & speed (or forced extreme crisis via extremeOnly!).
   */
  triggerRandomEncounter(shipPos, forwardDir, rightDir, upDir, { preferredType = null, extremeOnly = false } = {}) {
    const normalTypes = ['comet', 'meteor_swarm', 'solar_flare', 'gravity_anomaly', 'uss_beacon'];
    const extremeTypes = ['gamma_burst', 'plasma_wave', 'dark_rift_field', 'ice_barrage', 'emp_storm'];

    // Deep space beyond Neptune (> 2400u from origin) heavily favors EXTREME crises!
    const distFromOrigin = shipPos.length();
    const deepSpaceBias = distFromOrigin > 2400 ? 0.72 : 0.44;

    let candidates;
    if (preferredType) {
      candidates = [preferredType];
    } else if (extremeOnly || Math.random() < deepSpaceBias) {
      candidates = extremeTypes;
    } else {
      candidates = normalTypes;
    }

    const pool = candidates.filter((t) => t !== this.lastType && !this.activeEncounters.some((e) => e.type === t));
    const pick = pool[Math.floor(Math.random() * pool.length)] || candidates[0];
    this.lastType = pick;

    switch (pick) {
      case 'comet':
        this._spawnTwinTailComet(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'meteor_swarm':
        this._spawnMeteorSwarm(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'solar_flare':
        this._spawnSolarFlare();
        break;
      case 'gravity_anomaly':
        this._spawnGravityAnomaly(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'uss_beacon':
        this._spawnUssBeacon(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'gamma_burst':
        this._spawnGammaRayBurst(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'plasma_wave':
        this._spawnCoronalPlasmaWave(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'dark_rift_field':
        this._spawnDarkRiftField(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'ice_barrage':
        this._spawnIceBarrage(shipPos, forwardDir, rightDir, upDir);
        break;
      case 'emp_storm':
        this._spawnEmpStorm(shipPos, forwardDir);
        break;
      default:
        break;
    }
    return pick;
  }

  // =========================================================================
  // NEW EXTREME CRISIS #6: GAMMA-RAY BURST SWEEP (900u Relativistic Beam!)
  // =========================================================================
  _spawnGammaRayBurst(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    // Lock warning corridor straight along/slightly offset from ship's live trajectory!
    const beamCenter = shipPos
      .clone()
      .addScaledVector(forwardDir, 220)
      .addScaledVector(rightDir, (Math.random() - 0.5) * 26)
      .addScaledVector(upDir, (Math.random() - 0.5) * 18);

    // Beam shoots nearly head-on / slightly oblique down the ship's lane
    const beamAxis = forwardDir
      .clone()
      .addScaledVector(rightDir, (Math.random() - 0.5) * 0.28)
      .addScaledVector(upDir, (Math.random() - 0.5) * 0.22)
      .normalize();

    grp.position.copy(beamCenter);
    grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), beamAxis);

    const beamLen = 1600;
    const beamRadius = 48;

    // Outer translucent warning/radiation cylinder
    const outerGeo = new THREE.CylinderGeometry(beamRadius, beamRadius, beamLen, 28, 1, true);
    const outerUniforms = { uTime: { value: 0 }, uFiring: { value: 0 }, uWarn: { value: 1 } };
    const outerMat = new THREE.ShaderMaterial({
      uniforms: outerUniforms,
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
        uniform float uFiring;
        uniform float uWarn;
        varying vec2 vUv;
        void main() {
          float stripe = sin(vUv.y * 90.0 - uTime * (12.0 + uFiring * 35.0)) * 0.5 + 0.5;
          float rings = sin(vUv.x * 37.699 + uTime * 8.0) * 0.5 + 0.5;
          float endFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
          vec3 warnCol = vec3(0.95, 0.22, 0.65);
          vec3 fireCol = mix(vec3(0.68, 0.28, 1.0), vec3(0.95, 0.92, 1.0), stripe);
          vec3 col = mix(warnCol, fireCol, uFiring);
          float alpha = mix(0.14 + 0.14 * stripe * uWarn, 0.62 + 0.34 * mix(stripe, rings, 0.4), uFiring) * endFade;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
        }
      `,
    });
    grp.add(new THREE.Mesh(outerGeo, outerMat));

    // Searing white-violet inner core needle (ignites during firing phase!)
    const coreGeo = new THREE.CylinderGeometry(16, 16, beamLen, 20, 1, true);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xf4e8ff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    grp.add(coreMesh);

    this.rootGroup.add(grp);
    this.activeEncounters.push({
      id: `grb_${Date.now()}`,
      type: 'gamma_burst',
      label: '☢ 伽马射线暴 · GAMMA BURST',
      color: '#e066ff',
      group: grp,
      pos: beamCenter,
      axis: beamAxis,
      sweepDir: rightDir.clone().multiplyScalar(Math.random() < 0.5 ? 1 : -1),
      beamRadius,
      outerUniforms,
      coreMat,
      warnDuration: 3.4,
      fireDuration: 4.6,
      life: 0,
      maxLife: 8.6,
      fired: false,
      hitPlayer: false,
    });

    this._pushLog('alert', '☢ 极危预警：前方航道被伽马射线暴 (GRB) 锁定！3.4 秒后点火，立刻 90° 横向拉偏逃离紫红光柱！', 'extreme');
  }

  // =========================================================================
  // NEW EXTREME CRISIS #7: CORONAL PLASMA EJECTION WALL (Thread the Cyan Rift!)
  // =========================================================================
  _spawnCoronalPlasmaWave(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const startDist = 420;
    const startPos = shipPos.clone().addScaledVector(forwardDir, startDist);
    grp.position.copy(startPos);
    grp.lookAt(shipPos);

    // Offset safe magnetic rift eye off-center so you MUST actively steer to thread the needle!
    const holeAngle = Math.random() * Math.PI * 2;
    const holeDist = 38 + Math.random() * 34;
    const holeLocalX = Math.cos(holeAngle) * holeDist;
    const holeLocalY = Math.sin(holeAngle) * holeDist;
    const holeRadius = 32;
    const wallRadius = 158;

    const wallGeo = new THREE.CircleGeometry(wallRadius, 72);
    const wallUniforms = {
      uTime: { value: 0 },
      uHolePos: { value: new THREE.Vector2(holeLocalX / wallRadius, holeLocalY / wallRadius) },
      uHoleRad: { value: holeRadius / wallRadius },
    };
    const wallMat = new THREE.ShaderMaterial({
      uniforms: wallUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vPosNorm;
        void main() {
          vPosNorm = (uv - 0.5) * 2.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uHolePos;
        uniform float uHoleRad;
        varying vec2 vPosNorm;
        void main() {
          float r = length(vPosNorm);
          if (r > 1.0) discard;

          // Distance to the safe cyan magnetic rift hole!
          float hd = length(vPosNorm - uHolePos);
          if (hd < uHoleRad * 0.88) discard;

          float ang = atan(vPosNorm.y, vPosNorm.x);
          float flames = sin(r * 22.0 - uTime * 9.0 + sin(ang * 8.0) * 1.8) * 0.5 + 0.5;
          float swirl  = sin(ang * 12.0 + r * 14.0 - uTime * 6.5) * 0.5 + 0.5;
          float body = smoothstep(1.0, 0.72, r) * (0.48 + 0.52 * mix(flames, swirl, 0.45));

          // Glowing electric-cyan magnetic guide ring around the safe rift eye!
          float safeRim = exp(-pow((hd - uHoleRad) * 14.0, 2.0));
          float holeMask = smoothstep(uHoleRad * 0.88, uHoleRad * 1.12, hd);

          vec3 colFire = mix(vec3(0.96, 0.22, 0.04), vec3(1.0, 0.76, 0.22), flames);
          vec3 colCyan = vec3(0.32, 0.94, 1.0);
          vec3 col = mix(colFire, colCyan, safeRim * 0.92);
          float alpha = clamp(body * holeMask * 0.86 + safeRim * 0.95, 0.0, 0.95);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    grp.add(new THREE.Mesh(wallGeo, wallMat));

    // Crisp physical cyan beacon torus highlighting the navigable safe eye!
    const riftRing = new THREE.Mesh(
      new THREE.TorusGeometry(holeRadius, 1.3, 10, 48),
      new THREE.MeshBasicMaterial({
        color: 0x5cf2ff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    riftRing.position.set(holeLocalX, holeLocalY, 0);
    grp.add(riftRing);

    // Move wall head-on toward ship along -forwardDir
    const travelDir = forwardDir.clone().negate().normalize();
    const speed = 78;

    this.rootGroup.add(grp);
    this.activeEncounters.push({
      id: `pwave_${Date.now()}`,
      type: 'plasma_wave',
      label: '🔥 日冕火浪墙 · PLASMA WALL',
      color: '#ff662e',
      group: grp,
      riftRing,
      wallUniforms,
      pos: startPos,
      vel: travelDir.multiplyScalar(speed),
      normal: travelDir.clone(),
      holeLocal: new THREE.Vector3(holeLocalX, holeLocalY, 0),
      holeRadius,
      wallRadius,
      life: 0,
      maxLife: 11.5,
      prevPlaneDist: startDist,
      crossed: false,
      hitPlayer: false,
    });

    this._pushLog('alert', '🔥 极危预警：恒星日冕等离子火浪墙迎面扑来！瞄准火墙中的【青色磁隙安全眼】极限穿针，或大幅绕飞！', 'extreme');
  }

  // =========================================================================
  // NEW EXTREME CRISIS #8: DARK-MATTER SINGULARITY MINEFIELD (Interdicts Hyper-Cruise!)
  // =========================================================================
  _spawnDarkRiftField(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const rifts = [];
    const count = this.quality === 'performance' ? 7 : 9;

    for (let i = 0; i < count; i++) {
      const distAhead = 145 + i * 38 + Math.random() * 24;
      const spreadX = (Math.random() - 0.5) * 140;
      const spreadY = (Math.random() - 0.5) * 95;
      // Put first two rifts close to the ship's center line to force immediate dodging!
      const bias = i < 2 ? 0.35 : 1.0;
      const p = shipPos
        .clone()
        .addScaledVector(forwardDir, distAhead)
        .addScaledVector(rightDir, spreadX * bias)
        .addScaledVector(upDir, spreadY * bias);

      const rGrp = new THREE.Group();
      rGrp.position.copy(p);

      const core = new THREE.Mesh(
        new THREE.SphereGeometry(7.8, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0x040008 })
      );
      rGrp.add(core);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(13.5, 0.75, 10, 40),
        new THREE.MeshBasicMaterial({
          color: 0xff3868,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      rGrp.add(ring);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this._softGlowTex,
          color: 0xd93878,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.set(36, 36, 1);
      rGrp.add(glow);

      grp.add(rGrp);
      rifts.push({ group: rGrp, ring, pos: p });
    }

    const fieldCenter = shipPos.clone().addScaledVector(forwardDir, 260);
    this.rootGroup.add(grp);
    this.activeEncounters.push({
      id: `darkfield_${Date.now()}`,
      type: 'dark_rift_field',
      label: '🌌 暗物质奇点雷区 · RIFT FIELD',
      color: '#ff427a',
      group: grp,
      rifts,
      pos: fieldCenter,
      life: 0,
      maxLife: 19,
      hitPlayer: false,
      clearedLogged: false,
    });

    this._pushLog('alert', '🌌 超光速拦截！前方空域展开 9 颗暗物质引力裂隙雷！超光速已被强行打断，蛇皮穿出雷阵！', 'extreme');
  }

  // =========================================================================
  // NEW EXTREME CRISIS #9: HYPERVELOCITY CRYO-SHRAPNEL BARRAGE (64 Ice Spears!)
  // =========================================================================
  _spawnIceBarrage(shipPos, forwardDir, rightDir, upDir) {
    const count = this.quality === 'performance' ? 42 : 64;
    const mesh = new THREE.InstancedMesh(this._sharedIceSpearGeo, this._sharedIceSpearMat, count);
    mesh.frustumCulled = false;

    const headOnDir = forwardDir.clone().negate().normalize();
    const center = shipPos.clone().addScaledVector(forwardDir, 360);
    const spears = [];

    for (let i = 0; i < count; i++) {
      const p = center
        .clone()
        .addScaledVector(rightDir, (Math.random() - 0.5) * 185)
        .addScaledVector(upDir, (Math.random() - 0.5) * 130)
        .addScaledVector(forwardDir, (Math.random() - 0.2) * 280);
      const speed = 105 + Math.random() * 42;
      const vel = headOnDir
        .clone()
        .addScaledVector(rightDir, (Math.random() - 0.5) * 0.14)
        .addScaledVector(upDir, (Math.random() - 0.5) * 0.14)
        .normalize()
        .multiplyScalar(speed);
      const scale = 1.6 + Math.random() * 2.8;
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), vel.clone().normalize());
      spears.push({ pos: p, vel, scale, quat });
    }

    this.rootGroup.add(mesh);
    this.activeEncounters.push({
      id: `icebar_${Date.now()}`,
      type: 'ice_barrage',
      label: '🧊 碎星冰矛齐射 · ICE BARRAGE',
      color: '#6ef2ff',
      mesh,
      center,
      spears,
      life: 0,
      maxLife: 13.5,
      hitPlayer: false,
      clearedLogged: false,
    });

    this._pushLog('alert', '🧊 极危预警：64 根超高速碎星冰矛迎面攒射！伴随极速闪冻降温，全力机动闪避！', 'extreme');
  }

  // =========================================================================
  // NEW EXTREME CRISIS #10: EMP MAGNETAR LIGHTNING STORM (Interdicts + Scrambles Steering!)
  // =========================================================================
  _spawnEmpStorm(shipPos, forwardDir) {
    const grp = new THREE.Group();
    const stormCenter = shipPos.clone().addScaledVector(forwardDir, 150);
    grp.position.copy(stormCenter);

    // 18 crackling 3D jagged lightning bolt arcs around the storm sphere!
    const bolts = [];
    const boltMat = new THREE.LineBasicMaterial({
      color: 0x74eeff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });

    for (let i = 0; i < 18; i++) {
      const pts = [];
      const a = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.5) * Math.PI * 0.8;
      const dir = new THREE.Vector3(Math.cos(a) * Math.cos(elev), Math.sin(elev), Math.sin(a) * Math.cos(elev));
      for (let s = 0; s <= 7; s++) {
        const r = 24 + (s / 7) * 145;
        pts.push(
          dir
            .clone()
            .multiplyScalar(r)
            .add(new THREE.Vector3((Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26))
        );
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), boltMat);
      grp.add(line);
      bolts.push(line);
    }

    const stormRadius = 178;
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(stormRadius, 32, 24),
      new THREE.MeshBasicMaterial({
        color: 0x3298ff,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
      })
    );
    grp.add(shell);

    this.rootGroup.add(grp);
    this.activeEncounters.push({
      id: `emp_${Date.now()}`,
      type: 'emp_storm',
      label: '⚡ 磁星电磁雷暴 · EMP STORM',
      color: '#52e6ff',
      group: grp,
      bolts,
      shell,
      pos: stormCenter,
      stormRadius,
      life: 0,
      maxLife: 13.5,
      clearedLogged: false,
    });

    this._pushLog('alert', '⚡ 极危拦截：磁星电磁雷暴云吞没前方航道！超光速瘫痪且飞控遭电磁偏折干扰，速冲出雷暴边界！', 'extreme');
  }

  // =========================================================================
  // EXISTING 5 DYNAMIC ENCOUNTERS (Comet, Meteor Swarm, Solar Flare, Anomaly, USS)
  // =========================================================================
  _spawnTwinTailComet(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const side = Math.random() < 0.5 ? 1 : -1;
    const vert = (Math.random() - 0.5) * 80;
    const intercept = shipPos.clone().addScaledVector(forwardDir, 250).addScaledVector(upDir, vert * 0.35);
    const startPos = intercept
      .clone()
      .addScaledVector(rightDir, side * 260)
      .addScaledVector(forwardDir, 90)
      .addScaledVector(upDir, vert);

    const velDir = new THREE.Vector3().subVectors(intercept, startPos).normalize();
    const speed = 64 + Math.random() * 16;
    const velocity = velDir.clone().multiplyScalar(speed);
    grp.position.copy(startPos);

    const nucGeo = this._sharedRockGeo.clone();
    const nucMat = new THREE.MeshStandardMaterial({
      color: 0xd8f3ff,
      emissive: 0x3b86c4,
      emissiveIntensity: 0.7,
      roughness: 0.5,
    });
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    nucleus.scale.setScalar(5.4);
    grp.add(nucleus);

    const coma = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._softGlowTex,
        color: 0xaef0ff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    coma.scale.set(28, 28, 1);
    grp.add(coma);

    const antiSun = this.sunDir.clone().negate().normalize();
    const ionLen = 195;
    const ionGeo = new THREE.CylinderGeometry(1.6, 12.5, ionLen, 16, 1, true);
    ionGeo.translate(0, ionLen * 0.5, 0);
    const ionMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          float fade = pow(1.0 - vUv.y, 1.8) * smoothstep(0.0, 0.08, vUv.y);
          vec3 col = mix(vec3(0.85, 0.98, 1.0), vec3(0.18, 0.62, 1.0), vUv.y);
          gl_FragColor = vec4(col, fade * 0.55);
        }
      `,
    });
    const ionTail = new THREE.Mesh(ionGeo, ionMat);
    ionTail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), antiSun);
    grp.add(ionTail);

    const dustCount = this.quality === 'performance' ? 200 : 340;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSizes = new Float32Array(dustCount);
    const dustSeeds = new Float32Array(dustCount);
    const backDir = velDir.clone().negate();
    const curveAxis = antiSun.clone().cross(backDir);
    if (curveAxis.lengthSq() < 0.01) curveAxis.set(0, 1, 0);
    curveAxis.normalize();
    const orthoB = backDir.clone().cross(curveAxis).normalize();

    for (let i = 0; i < dustCount; i++) {
      const t = Math.pow(Math.random(), 1.35);
      const len = t * 155;
      const spread = (1.8 + t * 18.0) * (Math.random() - 0.5);
      const spread2 = (1.8 + t * 16.0) * (Math.random() - 0.5);
      const p = new THREE.Vector3()
        .addScaledVector(backDir, len)
        .addScaledVector(antiSun, t * t * 38)
        .addScaledVector(curveAxis, spread)
        .addScaledVector(orthoB, spread2);
      dustPos[i * 3] = p.x;
      dustPos[i * 3 + 1] = p.y;
      dustPos[i * 3 + 2] = p.z;
      dustSizes[i] = (1.0 - t * 0.72) * (5.0 + Math.random() * 6.5);
      dustSeeds[i] = t;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSizes, 1));
    dustGeo.setAttribute('aT', new THREE.BufferAttribute(dustSeeds, 1));
    const dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aT;
        varying float vT;
        void main() {
          vT = aT;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (56.0 / max(8.0, -mv.z)), 1.4, 16.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vT;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = exp(-d * d * 18.0);
          vec3 col = mix(vec3(1.0, 0.96, 0.86), vec3(0.92, 0.70, 0.36), vT);
          gl_FragColor = vec4(col, g * (1.0 - vT * 0.85) * 0.72);
        }
      `,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    grp.add(dustPoints);

    this.rootGroup.add(grp);
    this.activeEncounters.push({
      id: `comet_${Date.now()}`,
      type: 'comet',
      label: '☄ 双尾冰彗星 · COMET',
      color: '#9ceeff',
      group: grp,
      nucleus,
      pos: startPos,
      vel: velocity,
      life: 0,
      maxLife: 24,
      sampleProgress: 0,
      sampled: false,
    });

    this._pushLog('radar', '☄ 雷达捕获高速双尾冰彗星掠过！可躲避彗核，或贴近彗发采样 (+HP/加速)', 'radar');
  }

  _spawnMeteorSwarm(shipPos, forwardDir, rightDir, upDir) {
    const count = this.quality === 'performance' ? 24 : 38;
    const mesh = new THREE.InstancedMesh(this._sharedRockGeo, this._sharedRockMat, count);
    mesh.frustumCulled = false;

    const side = Math.random() < 0.5 ? 1 : -1;
    const center = shipPos
      .clone()
      .addScaledVector(forwardDir, 240)
      .addScaledVector(rightDir, side * 95)
      .addScaledVector(upDir, (Math.random() - 0.5) * 45);

    const driftDir = new THREE.Vector3()
      .addScaledVector(rightDir, -side * 0.85)
      .addScaledVector(forwardDir, -0.52)
      .normalize();

    const rocks = [];
    for (let i = 0; i < count; i++) {
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 145,
        (Math.random() - 0.5) * 95,
        (Math.random() - 0.5) * 145
      );
      const pos = center.clone().add(offset);
      const speed = 36 + Math.random() * 24;
      const vel = driftDir
        .clone()
        .add(new THREE.Vector3((Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16))
        .normalize()
        .multiplyScalar(speed);
      const scale = 2.0 + Math.pow(Math.random(), 1.9) * 5.2;
      rocks.push({
        pos,
        vel,
        scale,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        spinX: (Math.random() - 0.5) * 2.2,
        spinY: (Math.random() - 0.5) * 2.2,
      });
    }

    this.rootGroup.add(mesh);
    this.activeEncounters.push({
      id: `swarm_${Date.now()}`,
      type: 'meteor_swarm',
      label: '⚠ 陨石碎岩群 · SWARM',
      color: '#ff9466',
      mesh,
      center,
      rocks,
      life: 0,
      maxLife: 19,
      hitPlayer: false,
      clearedLogged: false,
    });

    this._pushLog('alert', '⚠ 预警：前方空域闯入高速陨石碎岩群！注意 360° 机动规避！', 'radar');
  }

  _spawnSolarFlare() {
    this.activeEncounters.push({
      id: `flare_${Date.now()}`,
      type: 'solar_flare',
      label: '☀ 太阳耀斑风暴 · CME',
      color: '#ffd25a',
      life: 0,
      warnDuration: 4.2,
      peakDuration: 6.8,
      maxLife: 11.9,
      peakStarted: false,
      survivedLogged: false,
    });

    this._pushLog('alert', '☀ 警告：太阳日冕物质抛射 (CME) 4.2s 后抵达！快躲入行星背阳阴影或曲速偏转！', 'flare');
  }

  _spawnGravityAnomaly(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const pos = shipPos
      .clone()
      .addScaledVector(forwardDir, 230)
      .addScaledVector(rightDir, (Math.random() - 0.5) * 110)
      .addScaledVector(upDir, (Math.random() - 0.5) * 75);
    grp.position.copy(pos);

    grp.add(new THREE.Mesh(new THREE.SphereGeometry(7.2, 24, 20), new THREE.MeshBasicMaterial({ color: 0x05020d })));

    const rings = [];
    const ringColors = [0xa86bff, 0x5be8ff, 0xe09eff];
    for (let i = 0; i < 3; i++) {
      const rMesh = new THREE.Mesh(
        new THREE.TorusGeometry(12 + i * 7.5, 0.36 - i * 0.06, 12, 64),
        new THREE.MeshBasicMaterial({
          color: ringColors[i],
          transparent: true,
          opacity: 0.78 - i * 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      rMesh.rotation.set(i * 0.9, i * 1.1, 0);
      grp.add(rMesh);
      rings.push(rMesh);
    }

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._softGlowTex,
        color: 0x9c6bff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(46, 46, 1);
    grp.add(halo);

    this.rootGroup.add(grp);
    this.activeEncounters.push({
      id: `anom_${Date.now()}`,
      type: 'gravity_anomaly',
      label: '✦ 引力异常漩涡 · ANOMALY',
      color: '#c48bff',
      group: grp,
      rings,
      pos,
      life: 0,
      maxLife: 28,
      harvested: false,
    });

    this._pushLog('radar', '✦ 空间扭曲警报：前方形成微型引力异常漩涡！贴近外环可收割量子加速，切勿坠入核心！', 'radar');
  }

  _spawnUssBeacon(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const pos = shipPos
      .clone()
      .addScaledVector(forwardDir, 260 + Math.random() * 130)
      .addScaledVector(rightDir, (Math.random() - 0.5) * 190)
      .addScaledVector(upDir, (Math.random() - 0.5) * 120);
    grp.position.copy(pos);

    const roll = Math.random();
    const outcome = roll < 0.42 ? 'probe' : roll < 0.72 ? 'crystal' : 'trap';

    const shell = new THREE.Mesh(
      new THREE.OctahedronGeometry(5.5, 0),
      new THREE.MeshBasicMaterial({
        color: 0x56f5c8,
        wireframe: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
      })
    );
    grp.add(shell);

    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(8, 9.2, 48),
      new THREE.MeshBasicMaterial({
        color: 0x56f5c8,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    grp.add(pulseRing);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this._softGlowTex,
        color: 0x62ffd2,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(28, 28, 1);
    grp.add(glow);

    this.rootGroup.add(grp);
    this.activeEncounters.push({
      id: `uss_${Date.now()}`,
      type: 'uss_beacon',
      label: '✦ 未知深空信号 · USS',
      color: '#56f5c8',
      group: grp,
      shell,
      pulseRing,
      glow,
      pos,
      outcome,
      resolved: false,
      life: 0,
      maxLife: 34,
    });

    this._pushLog('radar', '✦ 深空雷达截获加密未知信号源 (USS)！前往探索揭晓真相！', 'radar');
  }

  _isInPlanetaryShadow(shipPos) {
    for (const planet of this.celestialSystems) {
      if (planet.id === 'omega_gate' || planet.id === 'pillars_nebula' || planet.id === 'helix_eye') continue;
      const toShip = this._v1.subVectors(shipPos, planet.position);
      const proj = toShip.dot(this.sunDir);
      if (proj < 0) {
        const perpSq = toShip.lengthSq() - proj * proj;
        if (perpSq < planet.radius * planet.radius * 1.04) {
          return planet.name;
        }
      }
    }
    return null;
  }

  update(dt, elapsed, shipPos, forwardDir, rightDir, upDir, isWarping = false, shipRadius = 3.6, voidDepth = 0) {
    const out = {
      forceVector: new THREE.Vector3(),
      collisionHit: null,
      instantFatalCause: null,
      inCriticalZone: false,
      criticalLimitSec: 2.5,
      criticalFatalCause: '',
      criticalLabel: '',
      continuousDps: 0,
      hazardDepth: 0,
      cryoImpulse: 0,
      heatImpulse: 0,
      interdictHyperCruise: false, // Forces ship out of Hyper-Cruise!
      empTorque: 0, // Scrambles steering with random EM torque!
      warningLevel: 0,
      warningText: '',
      warningSub: '',
      healAmount: 0,
      triggerBoost: false,
      boostTitle: '',
      boostSub: '',
      encounterCleared: false,
      solarFlareVisual: 0,
      gammaGlitchVisual: 0,
    };

    // 1) ANTI-BEELINE OMEGA GATE GUARDIAN INTERCEPTION!
    // Anyone rushing within 1,100u of the Omega Wormhole MUST survive a guaranteed extreme guardian crisis!
    const omegaGate = this.celestialSystems.find((c) => c.id === 'omega_gate');
    if (omegaGate && omegaGate.unlocked && !this.omegaGuardianTriggered) {
      const dOmega = shipPos.distanceTo(omegaGate.position);
      if (dOmega < 1100 && dOmega > 240) {
        this.omegaGuardianTriggered = true;
        const guardianPool = ['gamma_burst', 'plasma_wave', 'dark_rift_field'];
        const pick = guardianPool[Math.floor(Math.random() * guardianPool.length)];
        this._pushLog('alert', '☠ 香农虫洞终极防线激活！穿越终极极端天灾方能赢得通关荣耀！', 'extreme');
        this.triggerRandomEncounter(shipPos, forwardDir, rightDir, upDir, { preferredType: pick });
        this.cooldownSec = 9.0;
      }
    }

    // 2) Escalating AI Director Pacing (tighter & deadlier in deep space & the Dark Forest Outer Rim!)
    const depthNorm = THREE.MathUtils.clamp(shipPos.length() / 5600, 0, 1);
    const maxConcurrent = depthNorm > 0.45 || voidDepth > 0.1 ? 3 : 2;
    if (this.activeEncounters.length < maxConcurrent) {
      const paceMult = 1.0 + voidDepth * 1.45;
      this.cooldownSec -= dt * paceMult;
      if (this.cooldownSec <= 0) {
        const forceExtreme = voidDepth > 0.25 && Math.random() < 0.85;
        this.triggerRandomEncounter(shipPos, forwardDir, rightDir, upDir, { extremeOnly: forceExtreme });
        const minCd = THREE.MathUtils.lerp(9.5, 4.8, Math.max(depthNorm, voidDepth));
        const spanCd = THREE.MathUtils.lerp(6.5, 3.2, Math.max(depthNorm, voidDepth));
        this.cooldownSec = minCd + Math.random() * spanCd;
      }
    }

    let flareVisualTarget = 0;
    let gammaVisualTarget = 0;
    this.inSolarShadow = false;

    // 3) Step all active 3D dynamic encounters
    for (let idx = this.activeEncounters.length - 1; idx >= 0; idx--) {
      const enc = this.activeEncounters[idx];
      enc.life += dt;

      if (enc.life >= enc.maxLife) {
        if (
          (enc.type === 'meteor_swarm' || enc.type === 'ice_barrage' || enc.type === 'dark_rift_field') &&
          !enc.hitPlayer &&
          !enc.clearedLogged
        ) {
          enc.clearedLogged = true;
          out.encounterCleared = true;
          this._pushLog('success', `✦ 成功穿出 ${enc.label}！高危生存突破！`, 'success');
        } else if (enc.type === 'gamma_burst' && !enc.hitPlayer) {
          out.encounterCleared = true;
          this._pushLog('success', '✦ 惊险规避伽马射线暴横扫！星舰毫发无损！', 'success');
        } else if (enc.type === 'emp_storm' && !enc.clearedLogged) {
          enc.clearedLogged = true;
          out.encounterCleared = true;
          this._pushLog('success', '✦ 成功挣脱磁星电磁雷暴云，航电系统恢复稳定', 'success');
        } else if (enc.type === 'solar_flare' && !enc.survivedLogged) {
          enc.survivedLogged = true;
          out.encounterCleared = true;
          this._pushLog('success', '✦ 太阳耀斑高能粒子浪潮已消退，系统恢复正常', 'success');
        }
        this._disposeEncounter(enc);
        this.activeEncounters.splice(idx, 1);
        continue;
      }

      // ---- EXTREME #6: GAMMA-RAY BURST SWEEP ----
      if (enc.type === 'gamma_burst') {
        enc.outerUniforms.uTime.value = elapsed;
        const isFiring = enc.life >= enc.warnDuration;

        if (isFiring) {
          if (!enc.fired) {
            enc.fired = true;
            this._pushLog('alert', '☢ 伽马射线暴全功率点火横扫！绝不可触碰紫白光柱！', 'extreme');
          }
          // Slowly sweep the relativistic beam laterally across space!
          enc.pos.addScaledVector(enc.sweepDir, 18 * dt);
          enc.group.position.copy(enc.pos);
          enc.outerUniforms.uFiring.value = 1.0;
          enc.coreMat.opacity = 0.82 + 0.14 * Math.sin(elapsed * 26);

          // Compute exact perpendicular distance from ship to the relativistic beam cylinder
          const rel = this._v1.subVectors(shipPos, enc.pos);
          const along = rel.dot(enc.axis);
          if (Math.abs(along) < 820) {
            const perp = this._v2.copy(rel).addScaledVector(enc.axis, -along);
            const perpDist = perp.length();
            if (perpDist < enc.beamRadius) {
              enc.hitPlayer = true;
              gammaVisualTarget = Math.max(gammaVisualTarget, 0.96);
              out.inCriticalZone = true;
              out.criticalLimitSec = Math.min(out.criticalLimitSec, 1.15);
              out.criticalLabel = '伽马暴汽化倒计时';
              out.criticalFatalCause = '遭相对论伽马射线暴正面横扫 · 星舰护盾与结构瞬间气化';
              out.continuousDps += 82;
              out.hazardDepth = Math.max(out.hazardDepth, 0.95);
              out.interdictHyperCruise = true;
              out.warningLevel = 2;
              out.warningText = '☢ 伽马射线暴直击中 · LETHAL GAMMA BEAM!';
              out.warningSub = '立即 90° 横向猛拉冲出紫白光柱范围！';
            } else if (perpDist < enc.beamRadius * 1.9) {
              gammaVisualTarget = Math.max(gammaVisualTarget, 0.35);
              out.warningLevel = Math.max(out.warningLevel, 1);
              out.warningText = '☢ 伽马射线暴贴身横扫！';
              out.warningSub = '保持远离紫白辐射光柱！';
            }
          }
        } else {
          // Keep the 1600u corridor centered longitudinally near the ship during lock-on so straight-line Hyper-Cruise cannot outrun it!
          const rel = this._v1.subVectors(shipPos, enc.pos);
          const along = rel.dot(enc.axis);
          enc.pos.addScaledVector(enc.axis, along * Math.min(1, dt * 3.5));
          enc.group.position.copy(enc.pos);
          const perpDist = this._v2.copy(rel).addScaledVector(enc.axis, -along).length();
          if (perpDist < enc.beamRadius * 1.5) {
            out.interdictHyperCruise = true;
          }
          const rem = Math.max(0, enc.warnDuration - enc.life);
          enc.outerUniforms.uWarn.value = 0.5 + 0.5 * Math.sin(elapsed * 18);
          gammaVisualTarget = Math.max(gammaVisualTarget, 0.18);
          out.warningLevel = Math.max(out.warningLevel, 2);
          out.warningText = `☢ 伽马射线暴瞄准锁定 · ${rem.toFixed(1)}s 后点火！`;
          out.warningSub = '直冲无法逃脱！立刻 90° 横向变轨冲出紫红预警光柱！';
        }
      }

      // ---- EXTREME #7: CORONAL PLASMA EJECTION WALL (Thread the Cyan Safe Rift!) ----
      else if (enc.type === 'plasma_wave') {
        enc.wallUniforms.uTime.value = elapsed;
        enc.pos.addScaledVector(enc.vel, dt);
        enc.group.position.copy(enc.pos);
        enc.riftRing.rotation.z = elapsed * 2.2;

        // Signed distance along wall normal (with zero-tunneling sign-change detection!)
        const rel = this._v1.subVectors(shipPos, enc.pos);
        const planeDist = rel.dot(enc.normal);
        const absPlane = Math.abs(planeDist);
        const crossedPlaneThisFrame =
          !enc.crossed &&
          (absPlane < 18 || (enc.prevPlaneDist > 0 && planeDist <= 0) || (enc.prevPlaneDist < 0 && planeDist >= 0));
        enc.prevPlaneDist = planeDist;

        if (absPlane < 260 && !enc.crossed) {
          out.interdictHyperCruise = true;
          out.heatImpulse = Math.max(out.heatImpulse, THREE.MathUtils.clamp((260 - absPlane) / 240, 0, 0.72));
          if (out.warningLevel < 2) {
            out.warningLevel = 2;
            out.warningText = '🔥 恒星日冕火浪墙高速逼近 · CORONAL WALL';
            out.warningSub = '超光速已受阻！对准火墙里的【青色发光安全眼】极限穿针，或大角度绕飞！';
          }
        }

        if (crossedPlaneThisFrame) {
          // Project ship into wall's local XY plane
          const invQ = enc.group.quaternion.clone().invert();
          const localRel = rel.clone().applyQuaternion(invQ);
          const radialFromWallCenter = Math.hypot(localRel.x, localRel.y);
          const distFromSafeHole = Math.hypot(localRel.x - enc.holeLocal.x, localRel.y - enc.holeLocal.y);

          if (radialFromWallCenter <= enc.wallRadius) {
            enc.crossed = true;
            if (distFromSafeHole <= enc.holeRadius + 5.0) {
              // HEROIC THREAD-THE-NEEDLE SUCCESS!!
              out.triggerBoost = true;
              out.boostTitle = '✦ 极限穿针成功 · 日冕磁隙突围！';
              out.boostSub = '毫厘之间穿过青色安全眼 · 吸收磁隙加速爆发！';
              out.encounterCleared = true;
              this._pushLog('success', '🔥 惊人操船！极限穿过恒星日冕火浪墙的青色磁隙安全眼！', 'success');
            } else {
              // HIT DIRECTLY BY THE CORONAL PLASMA WALL!
              enc.hitPlayer = true;
              out.heatImpulse = 1.0;
              out.collisionHit = {
                cause: '正面撞入 650℃ 恒星日冕等离子火浪墙 · 舰体瞬间焚毁汽化',
                damage: 145,
                knockback: enc.normal.clone().multiplyScalar(65),
                fatalInRealism: true,
              };
            }
          }
        }
      }

      // ---- EXTREME #8: DARK-MATTER SINGULARITY MINEFIELD ----
      else if (enc.type === 'dark_rift_field') {
        let minDist = Infinity;
        for (const rf of enc.rifts) {
          rf.ring.rotation.x += dt * 2.1;
          rf.ring.rotation.y += dt * 1.6;
          const toRift = this._v1.subVectors(rf.pos, shipPos);
          const d = Math.max(1, toRift.length());
          if (d < minDist) minDist = d;

          if (d < 135) {
            out.interdictHyperCruise = true;
            const pull = Math.min(72, 125000 / (d * d));
            out.forceVector.addScaledVector(toRift.divideScalar(d), pull);
          }
          if (d < 13.5 + shipRadius && !out.collisionHit) {
            enc.hitPlayer = true;
            const knock = new THREE.Vector3().subVectors(shipPos, rf.pos).normalize();
            out.collisionHit = {
              cause: '被暗物质引力裂隙雷吞噬撕裂 · 星舰结构彻底坍缩',
              damage: 130,
              knockback: knock.multiplyScalar(55),
              fatalInRealism: true,
            };
          }
        }
        if (minDist < 170 && out.warningLevel < 2) {
          out.interdictHyperCruise = true;
          out.warningLevel = 2;
          out.warningText = '🌌 暗物质引力雷区拦截 · HYPER-CRUISE INTERDICTED';
          out.warningSub = '超光速已失效！连续绕开所有紫红引力裂隙核！';
        }
      }

      // ---- EXTREME #9: HYPERVELOCITY CRYO-SHRAPNEL BARRAGE ----
      else if (enc.type === 'ice_barrage') {
        let minDist = Infinity;
        let sx = 0, sy = 0, sz = 0;
        for (let i = 0; i < enc.spears.length; i++) {
          const sp = enc.spears[i];
          sp.pos.addScaledVector(sp.vel, dt);
          this._dummy.position.copy(sp.pos);
          this._dummy.quaternion.copy(sp.quat);
          this._dummy.scale.setScalar(sp.scale);
          this._dummy.updateMatrix();
          enc.mesh.setMatrixAt(i, this._dummy.matrix);

          sx += sp.pos.x; sy += sp.pos.y; sz += sp.pos.z;
          const dSq = shipPos.distanceToSquared(sp.pos);
          if (dSq < minDist * minDist) minDist = Math.sqrt(dSq);
          const hitR = sp.scale * 1.15 + shipRadius;
          if (dSq < hitR * hitR && !out.collisionHit) {
            enc.hitPlayer = true;
            const knock = new THREE.Vector3().subVectors(shipPos, sp.pos).normalize();
            out.collisionHit = {
              cause: '遭超高速碎星冰矛迎面贯穿 · 量子护盾瞬间崩解',
              damage: 95,
              knockback: knock.multiplyScalar(58),
              fatalInRealism: true,
            };
          }
        }
        enc.mesh.instanceMatrix.needsUpdate = true;
        enc.center.set(sx / enc.spears.length, sy / enc.spears.length, sz / enc.spears.length);

        if (minDist < 165) {
          out.interdictHyperCruise = true;
          out.cryoImpulse = Math.max(out.cryoImpulse, 0.72);
          if (out.warningLevel < 2) {
            out.warningLevel = 2;
            out.warningText = '🧊 超高速碎星冰矛齐射 · ICE SHRAPNEL BARRAGE';
            out.warningSub = '超光速受阻且伴随极寒闪冻！迅速蛇皮机动避开冰矛阵！';
          }
        }
      }

      // ---- EXTREME #10: EMP MAGNETAR LIGHTNING STORM ----
      else if (enc.type === 'emp_storm') {
        enc.shell.rotation.y += dt * 0.45;
        enc.bolts.forEach((b, i) => {
          b.visible = Math.sin(elapsed * 28 + i * 7.3) > -0.25;
          b.rotation.y += dt * (1.2 + (i % 3) * 0.6);
        });

        const d = shipPos.distanceTo(enc.pos);
        if (d < enc.stormRadius) {
          const depth = THREE.MathUtils.clamp((enc.stormRadius - d) / enc.stormRadius, 0, 1);
          out.interdictHyperCruise = true;
          out.empTorque = Math.max(out.empTorque, 0.55 + depth * 0.65);
          gammaVisualTarget = Math.max(gammaVisualTarget, 0.35 + depth * 0.45);
          out.hazardDepth = Math.max(out.hazardDepth, 0.45 + depth * 0.4);
          out.inCriticalZone = true;
          out.criticalLimitSec = 2.6;
          out.criticalLabel = '电磁暴瘫痪倒计时';
          out.criticalFatalCause = '深陷磁星电磁雷暴云核心 · 舰载航电与护盾被高压电弧彻底烧毁';
          out.continuousDps += 28 + depth * 36;
          out.warningLevel = 2;
          out.warningText = '⚡ 磁星电磁雷暴干扰 · EMP STEERING SCRAMBLE';
          out.warningSub = '超光速瘫痪、舵面遭强磁拉偏！稳住方向按 SHIFT 冲出雷暴球！';
        }
      }

      // ---- EXISTING #1: TWIN-TAIL COMET ----
      else if (enc.type === 'comet') {
        enc.pos.addScaledVector(enc.vel, dt);
        enc.group.position.copy(enc.pos);
        enc.nucleus.rotation.x += dt * 0.9;
        enc.nucleus.rotation.y += dt * 1.2;

        const dist = shipPos.distanceTo(enc.pos);
        if (dist < 5.6 + shipRadius) {
          const knock = new THREE.Vector3().subVectors(shipPos, enc.pos).normalize();
          out.collisionHit = {
            cause: '高速迎面撞击双尾冰彗星彗核 · 星舰护盾瞬间瓦解',
            damage: 115,
            knockback: knock.multiplyScalar(56),
            fatalInRealism: true,
          };
        } else if (!enc.sampled && dist < 44) {
          enc.sampleProgress += dt;
          const pct = Math.min(100, Math.round((enc.sampleProgress / 1.8) * 100));
          out.warningLevel = Math.max(out.warningLevel, 1);
          out.warningText = `☄ 正在采集双尾彗星彗发星尘 (${pct}%)`;
          out.warningSub = '紧贴彗发外缘保持 1.8 秒即可完成采样，切勿撞击核心！';

          if (enc.sampleProgress >= 1.8) {
            enc.sampled = true;
            out.healAmount += 45;
            out.triggerBoost = true;
            out.boostTitle = '☄ 双尾冰彗星采样完成！';
            out.boostSub = '吸收高能离子尾流 · 护盾修复 +45 HP & 航速爆发！';
            out.encounterCleared = true;
            this._pushLog('success', '☄ 完成双尾冰彗星近距采样！护盾 +45 HP，离子尾流注入推力！', 'success');
          }
        }
      }

      // ---- EXISTING #2: CROSSING METEOROID SWARM ----
      else if (enc.type === 'meteor_swarm') {
        let sumX = 0, sumY = 0, sumZ = 0, minDist = Infinity;
        for (let i = 0; i < enc.rocks.length; i++) {
          const r = enc.rocks[i];
          r.pos.addScaledVector(r.vel, dt);
          r.rotX += r.spinX * dt;
          r.rotY += r.spinY * dt;
          this._dummy.position.copy(r.pos);
          this._dummy.rotation.set(r.rotX, r.rotY, 0);
          this._dummy.scale.setScalar(r.scale);
          this._dummy.updateMatrix();
          enc.mesh.setMatrixAt(i, this._dummy.matrix);
          sumX += r.pos.x; sumY += r.pos.y; sumZ += r.pos.z;

          const hitR = r.scale * 0.9 + shipRadius;
          const dSq = shipPos.distanceToSquared(r.pos);
          if (dSq < minDist * minDist) minDist = Math.sqrt(dSq);
          if (dSq < hitR * hitR && !out.collisionHit) {
            enc.hitPlayer = true;
            const knock = new THREE.Vector3().subVectors(shipPos, r.pos).normalize();
            out.collisionHit = {
              cause: '在突发陨石急袭中遭高速巨岩正面击中 · 船体粉碎解体',
              damage: 70 + Math.round(r.scale * 7),
              knockback: knock.multiplyScalar(48),
              fatalInRealism: true,
            };
          }
        }
        enc.mesh.instanceMatrix.needsUpdate = true;
        enc.center.set(sumX / enc.rocks.length, sumY / enc.rocks.length, sumZ / enc.rocks.length);

        if (minDist < 72 && out.warningLevel < 2) {
          out.warningLevel = 1;
          out.warningText = '⚠ 穿行高速陨石碎岩群 · METEOR SWARM';
          out.warningSub = '使用 WASD + Q/E 滚转规避交叉飞来的翻滚巨岩！';
        }
      }

      // ---- EXISTING #3: SOLAR FLARE CME STORM ----
      else if (enc.type === 'solar_flare') {
        if (enc.life < enc.warnDuration) {
          const rem = Math.max(0, enc.warnDuration - enc.life);
          flareVisualTarget = Math.max(flareVisualTarget, (enc.life / enc.warnDuration) * 0.25);
          out.warningLevel = Math.max(out.warningLevel, 1);
          out.warningText = `☀ 太阳耀斑高能粒子浪潮预警 (${rem.toFixed(1)}s)`;
          out.warningSub = '快躲入任意行星背阳暗面阴影，或保持 SHIFT 曲速等离子偏转！';
        } else if (enc.life < enc.warnDuration + enc.peakDuration) {
          if (!enc.peakStarted) {
            enc.peakStarted = true;
            this._pushLog('alert', '☀ 太阳耀斑峰值抵达！电磁干扰剧增！', 'flare');
          }
          const shadowPlanet = this._isInPlanetaryShadow(shipPos);
          if (shadowPlanet) {
            this.inSolarShadow = true;
            flareVisualTarget = Math.max(flareVisualTarget, 0.14);
            out.warningLevel = Math.max(out.warningLevel, 1);
            out.warningText = `✦ 行星日食阴影庇护中 (${shadowPlanet})`;
            out.warningSub = '行星本体正在替你挡下致命太阳耀斑辐射，安全！';
          } else {
            flareVisualTarget = Math.max(flareVisualTarget, isWarping ? 0.55 : 0.94);
            out.hazardDepth = Math.max(out.hazardDepth, isWarping ? 0.35 : 0.8);
            out.warningLevel = 2;
            if (isWarping) {
              out.continuousDps += 18;
              out.warningText = '☀ 太阳耀斑风暴峰值 · 曲速磁场偏转中';
              out.warningSub = '保持 SHIFT 曲速偏转高能辐射，或飞入行星背阳面阴影！';
            } else {
              out.inCriticalZone = true;
              out.criticalLimitSec = 2.6;
              out.criticalLabel = '耀斑辐射过载';
              out.criticalFatalCause = '直面太阳日冕耀斑辐射风暴 · 舰体护盾被高能粒子彻底烧穿';
              out.continuousDps += 42;
              out.warningText = '☀ 太阳耀斑风暴峰值 · 致命辐射直击！';
              out.warningSub = '立即按住 SHIFT 启动曲速磁场偏转，或躲入行星背阳阴影！';
            }
          }
        } else {
          const tail = 1 - (enc.life - enc.warnDuration - enc.peakDuration) / 0.9;
          flareVisualTarget = Math.max(flareVisualTarget, Math.max(0, tail * 0.4));
        }
      }

      // ---- EXISTING #4: GRAVITATIONAL ANOMALY VORTEX ----
      else if (enc.type === 'gravity_anomaly') {
        enc.rings.forEach((rm, i) => {
          rm.rotation.x += dt * (0.9 + i * 0.45);
          rm.rotation.y -= dt * (1.2 - i * 0.25);
        });
        const toAnom = this._v1.subVectors(enc.pos, shipPos);
        const dist = Math.max(1, toAnom.length());
        if (dist < 135) {
          const pull = Math.min(76, 145000 / (dist * dist));
          out.forceVector.addScaledVector(toAnom.divideScalar(dist), pull);
          if (dist < 10.5) {
            out.instantFatalCause = '被深空引力异常奇点吞噬 · 船体在时空潮汐中瞬间湮灭';
          } else if (dist < 22) {
            out.inCriticalZone = true;
            out.criticalLimitSec = 1.6;
            out.criticalLabel = '异常奇点撕裂';
            out.criticalFatalCause = '深陷引力异常奇点边缘 · 船体被极端时空曲率撕碎';
            out.continuousDps += 46;
            out.hazardDepth = Math.max(out.hazardDepth, 0.85);
            out.warningLevel = 2;
            out.warningText = '⚠ 警告：坠入引力异常奇点边缘！';
            out.warningSub = '立即按 SHIFT 曲速拉偏逃离中心黑核！';
          } else if (!enc.harvested && dist < 40) {
            enc.harvested = true;
            out.triggerBoost = true;
            out.boostTitle = '✦ 引力异常共振弹射！';
            out.boostSub = '成功掠过时空漩涡外环收割能量 · 极速弹射！';
            out.encounterCleared = true;
            this._pushLog('success', '✦ 掠过引力异常漩涡外环，完成量子共振弹射加速！', 'success');
          }
        }
      }

      // ---- EXISTING #5: UNIDENTIFIED SIGNAL SOURCE (USS) ----
      else if (enc.type === 'uss_beacon') {
        enc.shell.rotation.y += dt * 1.4;
        enc.shell.rotation.x += dt * 0.8;
        enc.pulseRing.scale.setScalar(1.0 + Math.sin(elapsed * 5.0) * 0.22);
        enc.pulseRing.lookAt(shipPos);

        if (!enc.resolved && shipPos.distanceTo(enc.pos) < 42) {
          enc.resolved = true;
          enc.maxLife = Math.min(enc.maxLife, enc.life + 2.5);
          if (enc.outcome === 'probe') {
            out.healAmount += 65;
            out.encounterCleared = true;
            enc.shell.material.color.setHex(0xffdf78);
            this._pushLog('success', '✦ 信号解密：发现远古星际探测器残骸！修复护盾 +65 HP！', 'success');
          } else if (enc.outcome === 'crystal') {
            out.healAmount += 30;
            out.triggerBoost = true;
            out.boostTitle = '✦ 解锁稀有深空星晶簇！';
            out.boostSub = '吸收高纯度能量结晶 · 护盾 +30 HP & 曲速超载！';
            out.encounterCleared = true;
            enc.shell.material.color.setHex(0x6eeeff);
            this._pushLog('success', '✦ 信号解密：发现稀有深空发光星晶簇！护盾 +30 HP & 航速爆发！', 'success');
          } else {
            enc.shell.material.color.setHex(0xff3d5a);
            enc.glow.material.color.setHex(0xff3d5a);
            this._pushLog('alert', '☠ 信号陷阱！这是一处致命暗物质坍塌陷阱！紧急突围！', 'extreme');
            this._spawnDarkRiftField(shipPos, forwardDir, rightDir, upDir);
          }
        }
      }
    }

    this.solarFlareVisual = THREE.MathUtils.lerp(this.solarFlareVisual, flareVisualTarget, Math.min(1, dt * 4.0));
    this.gammaGlitchVisual = THREE.MathUtils.lerp(this.gammaGlitchVisual, gammaVisualTarget, Math.min(1, dt * 5.0));
    out.solarFlareVisual = this.solarFlareVisual;
    out.gammaGlitchVisual = this.gammaGlitchVisual;
    return out;
  }

  getProjectedWaypoints(camera, shipPos) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const margin = 68;
    const list = [];

    for (const enc of this.activeEncounters) {
      const targetPos = enc.pos || enc.center;
      if (!targetPos || enc.resolved) continue;

      const distUnits = shipPos.distanceTo(targetPos);
      const altKm = Math.max(0, distUnits * 420);
      const p = targetPos.clone().project(camera);
      const isBehind = p.z > 1;
      let sx = (p.x * 0.5 + 0.5) * w;
      let sy = (-p.y * 0.5 + 0.5) * h;

      if (isBehind) {
        sx = w - sx;
        sy = h - sy;
      }

      const offscreen = isBehind || sx < margin || sx > w - margin || sy < margin || sy > h - margin;
      if (offscreen) {
        const dx = sx - w * 0.5;
        const dy = sy - h * 0.5;
        const ang = Math.atan2(dy, dx);
        const rx = w * 0.5 - margin;
        const ry = h * 0.5 - margin;
        const scale = Math.min(Math.abs(rx / (Math.cos(ang) || 0.0001)), Math.abs(ry / (Math.sin(ang) || 0.0001)));
        sx = w * 0.5 + Math.cos(ang) * scale;
        sy = h * 0.5 + Math.sin(ang) * scale;
      }

      list.push({
        id: enc.id,
        name: enc.label,
        color: enc.color,
        isEncounter: true,
        altKm,
        x: sx,
        y: sy,
        offscreen,
        angleRad: Math.atan2(sy - h * 0.5, sx - w * 0.5),
      });
    }
    return list;
  }

  _disposeEncounter(enc) {
    if (enc.group) this.rootGroup.remove(enc.group);
    if (enc.mesh) {
      this.rootGroup.remove(enc.mesh);
      if (typeof enc.mesh.dispose === 'function') enc.mesh.dispose();
    }
  }
}

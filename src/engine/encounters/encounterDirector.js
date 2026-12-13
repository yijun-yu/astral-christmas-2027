import * as THREE from 'three';

/**
 * 3A Emergent Deep-Space Dynamic Encounter Director (Batch 3)
 *
 * Non-scripted, spatial & probabilistic encounter simulator inspired by Elite Dangerous & Outer Wilds.
 * Dynamically spawns, simulates, and cleans up 5 authentic 3D space encounters relative to the ship's
 * live trajectory anywhere in the open universe:
 *   1) Rogue Twin-Tail Ice Comet (straight anti-sunward ion tail + curved velocity dust tail + coma sampling!)
 *   2) Crossing Meteoroid Swarm (36 tumbling InstancedMesh rocks intersecting the Ark's flight corridor)
 *   3) Solar Flare CME Radiation Storm (genuine 3D ray-sphere planetary eclipse shadow shelter mechanic!)
 *   4) Space-Time Gravitational Anomaly Vortex (localized pull hazard + resonance slingshot harvest)
 *   5) Unidentified Signal Source (USS) — mysterious radar signal resolving on approach into Ancient Probe,
 *      Crystalline Cluster, or Unstable Trap!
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
    this.cooldownSec = 7.5; // First organic encounter arrives ~7.5s into exploration
    this.lastType = null;
    this.solarFlareVisual = 0; // 0..1 drives post-processing EM static & Sun swelling
    this.inSolarShadow = false;
    this.pendingNotifications = []; // Consumed by main.js for HUD log & audio

    this._softGlowTex = this._createSoftGlowTexture();
    this._sharedRockGeo = this._createJaggedRockGeo();
    this._sharedRockMat = new THREE.MeshStandardMaterial({
      color: 0x9e8f80,
      roughness: 0.86,
      metalness: 0.14,
    });
    this._dummy = new THREE.Object3D();
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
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
    this.cooldownSec = 6.5;
    this.lastType = null;
    this.solarFlareVisual = 0;
    this.inSolarShadow = false;
    this.pendingNotifications = [];
  }

  /**
   * Forces an immediate random encounter (also callable from Director Console for classroom demos!).
   */
  triggerRandomEncounter(shipPos, forwardDir, rightDir, upDir, preferredType = null) {
    const types = ['comet', 'meteor_swarm', 'solar_flare', 'gravity_anomaly', 'uss_beacon'];
    const pool = preferredType
      ? [preferredType]
      : types.filter((t) => t !== this.lastType && !this.activeEncounters.some((e) => e.type === t));
    const pick = pool[Math.floor(Math.random() * pool.length)] || types[0];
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
      default:
        break;
    }
    return pick;
  }

  // =========================================================================
  // 1) ROGUE TWIN-TAIL ICE COMET (Anti-Sunward Ion Tail + Curved Dust Tail!)
  // =========================================================================
  _spawnTwinTailComet(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const side = Math.random() < 0.5 ? 1 : -1;
    const vert = (Math.random() - 0.5) * 80;

    // Intersects ~260 units ahead of the ship on a dramatic oblique diagonal path!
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

    // Rocky-icy glowing nucleus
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

    // Bright cyan-white sublimation coma halo
    const comaMat = new THREE.SpriteMaterial({
      map: this._softGlowTex,
      color: 0xaef0ff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coma = new THREE.Sprite(comaMat);
    coma.scale.set(28, 28, 1);
    grp.add(coma);

    // TAIL 1: Authentic straight electric-blue ION TAIL pointing strictly ANTI-SUNWARD (-sunDir)!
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
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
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

    // TAIL 2: Sweeping warm golden-ivory DUST TAIL streaming opposite to velocity vector!
    const dustCount = this.quality === 'performance' ? 200 : 360;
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
      // Slight gentle curve blending velocity-back into anti-sunward radiation pressure!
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

  // =========================================================================
  // 2) CROSSING METEOROID SWARM (36 Tumbling Boulders Intersecting Flight Path)
  // =========================================================================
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
      const speed = 34 + Math.random() * 24;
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

  // =========================================================================
  // 3) SOLAR FLARE CME RADIATION STORM (Real Planetary Eclipse Shadow Shelter!)
  // =========================================================================
  _spawnSolarFlare() {
    this.activeEncounters.push({
      id: `flare_${Date.now()}`,
      type: 'solar_flare',
      label: '☀ 太阳耀斑风暴 · CME',
      color: '#ffd25a',
      life: 0,
      warnDuration: 4.5, // 4.5s early warning to seek planetary shadow or prep Warp shield!
      peakDuration: 6.8,
      maxLife: 12.2,
      peakStarted: false,
      survivedLogged: false,
    });

    this._pushLog('alert', '☀ 警告：太阳日冕物质抛射 (CME) 4.5s 后抵达！可躲入行星背阳阴影或曲速硬抗！', 'flare');
  }

  // =========================================================================
  // 4) SPACE-TIME GRAVITATIONAL ANOMALY VORTEX
  // =========================================================================
  _spawnGravityAnomaly(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const pos = shipPos
      .clone()
      .addScaledVector(forwardDir, 230)
      .addScaledVector(rightDir, (Math.random() - 0.5) * 110)
      .addScaledVector(upDir, (Math.random() - 0.5) * 75);
    grp.position.copy(pos);

    // Dark core singularity
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(7.2, 24, 20),
      new THREE.MeshBasicMaterial({ color: 0x05020d })
    );
    grp.add(core);

    // Glowing accretion-vortex halo rings (violet-cyan)
    const rings = [];
    const ringColors = [0xa86bff, 0x5be8ff, 0xe09eff];
    for (let i = 0; i < 3; i++) {
      const rGeo = new THREE.TorusGeometry(12 + i * 7.5, 0.36 - i * 0.06, 12, 64);
      const rMat = new THREE.MeshBasicMaterial({
        color: ringColors[i],
        transparent: true,
        opacity: 0.78 - i * 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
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

  // =========================================================================
  // 5) UNIDENTIFIED SIGNAL SOURCE (USS) — Genuine Mystery Until Close Approach!
  // =========================================================================
  _spawnUssBeacon(shipPos, forwardDir, rightDir, upDir) {
    const grp = new THREE.Group();
    const pos = shipPos
      .clone()
      .addScaledVector(forwardDir, 260 + Math.random() * 130)
      .addScaledVector(rightDir, (Math.random() - 0.5) * 190)
      .addScaledVector(upDir, (Math.random() - 0.5) * 120);
    grp.position.copy(pos);

    // Random hidden outcome revealed ONLY when the player flies close!
    const roll = Math.random();
    const outcome = roll < 0.45 ? 'probe' : roll < 0.8 ? 'crystal' : 'trap';

    // Outer pulsing holographic radar sphere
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

  /**
   * True 3D ray-sphere eclipse test: checks if ANY outer giant planet blocks the sunlight ray to shipPos!
   */
  _isInPlanetaryShadow(shipPos) {
    for (const planet of this.celestialSystems) {
      const toShip = this._v1.subVectors(shipPos, planet.position);
      // If ship is on the anti-sunward side of the planet (projection along sunDir is negative)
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

  /**
   * Advances the AI Director pacing clock, animates all active 3D encounters, and evaluates
   * physical forces, collisions, sampling/discovery rewards & hazards!
   */
  update(dt, elapsed, shipPos, forwardDir, rightDir, upDir, isWarping = false, shipRadius = 3.6) {
    const out = {
      forceVector: new THREE.Vector3(),
      collisionHit: null,
      instantFatalCause: null,
      inCriticalZone: false,
      criticalLimitSec: 2.8,
      criticalFatalCause: '',
      criticalLabel: '',
      continuousDps: 0,
      hazardDepth: 0,
      warningLevel: 0,
      warningText: '',
      warningSub: '',
      healAmount: 0,
      triggerBoost: false,
      boostTitle: '',
      boostSub: '',
      encounterCleared: false,
      solarFlareVisual: 0,
    };

    // 1) AI Pacing Director — organically triggers non-scripted encounters every 11..19 seconds!
    if (this.activeEncounters.length < 2) {
      this.cooldownSec -= dt;
      if (this.cooldownSec <= 0) {
        this.triggerRandomEncounter(shipPos, forwardDir, rightDir, upDir);
        this.cooldownSec = 11.5 + Math.random() * 8.0;
      }
    }

    let flareVisualTarget = 0;
    this.inSolarShadow = false;

    // 2) Step all active 3D dynamic encounters
    for (let idx = this.activeEncounters.length - 1; idx >= 0; idx--) {
      const enc = this.activeEncounters[idx];
      enc.life += dt;

      if (enc.life >= enc.maxLife) {
        // Reward clean survival if Meteor Swarm or Solar Flare expires cleanly
        if (enc.type === 'meteor_swarm' && !enc.hitPlayer && !enc.clearedLogged) {
          enc.clearedLogged = true;
          out.encounterCleared = true;
          this._pushLog('success', '✦ 成功穿出高速陨石群！船体毫发无损', 'success');
        } else if (enc.type === 'solar_flare' && !enc.survivedLogged) {
          enc.survivedLogged = true;
          out.encounterCleared = true;
          this._pushLog('success', '✦ 太阳耀斑高能粒子浪潮已消退，系统恢复正常', 'success');
        }
        this._disposeEncounter(enc);
        this.activeEncounters.splice(idx, 1);
        continue;
      }

      // ---- TYPE 1: TWIN-TAIL COMET ----
      if (enc.type === 'comet') {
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

      // ---- TYPE 2: CROSSING METEOROID SWARM ----
      else if (enc.type === 'meteor_swarm') {
        let sumX = 0;
        let sumY = 0;
        let sumZ = 0;
        let minDist = Infinity;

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

          sumX += r.pos.x;
          sumY += r.pos.y;
          sumZ += r.pos.z;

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

      // ---- TYPE 3: SOLAR FLARE CME RADIATION STORM ----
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
            flareVisualTarget = Math.max(flareVisualTarget, isWarping ? 0.52 : 0.92);
            out.hazardDepth = Math.max(out.hazardDepth, isWarping ? 0.35 : 0.78);
            out.warningLevel = 2;
            if (isWarping) {
              // Holding Shift Warp generates plasma magnetic deflection — halves burn & pauses lethal Realism kill!
              out.continuousDps += 14;
              out.warningText = '☀ 太阳耀斑风暴峰值 · 曲速磁场偏转中';
              out.warningSub = '保持 SHIFT 曲速偏转高能辐射，或趁机飞入行星背阳面阴影！';
            } else {
              out.inCriticalZone = true;
              out.criticalLimitSec = 3.0;
              out.criticalLabel = '耀斑辐射过载';
              out.criticalFatalCause = '直面太阳日冕耀斑辐射风暴 · 舰体护盾被高能粒子彻底烧穿';
              out.continuousDps += 38;
              out.warningText = '☀ 太阳耀斑风暴峰值 · 致命辐射直击！';
              out.warningSub = '立即按住 SHIFT 启动曲速磁场偏转，或躲入行星背阳阴影！';
            }
          }
        } else {
          // Fading tail
          const tail = 1 - (enc.life - enc.warnDuration - enc.peakDuration) / 0.9;
          flareVisualTarget = Math.max(flareVisualTarget, Math.max(0, tail * 0.4));
        }
      }

      // ---- TYPE 4: GRAVITATIONAL ANOMALY VORTEX ----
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

      // ---- TYPE 5: UNIDENTIFIED SIGNAL SOURCE (USS) ----
      else if (enc.type === 'uss_beacon') {
        enc.shell.rotation.y += dt * 1.4;
        enc.shell.rotation.x += dt * 0.8;
        const pulse = 1.0 + Math.sin(elapsed * 5.0) * 0.22;
        enc.pulseRing.scale.setScalar(pulse);
        enc.pulseRing.lookAt(shipPos);

        if (!enc.resolved && shipPos.distanceTo(enc.pos) < 42) {
          enc.resolved = true;
          enc.maxLife = Math.min(enc.maxLife, enc.life + 2.5);

          if (enc.outcome === 'probe') {
            out.healAmount += 65;
            out.encounterCleared = true;
            enc.shell.material.color.setHex(0xffdf78);
            this._pushLog('success', '✦ 信号解密：发现远古星际探测器残骸！下载星图并紧急修复护盾 +65 HP！', 'success');
          } else if (enc.outcome === 'crystal') {
            out.healAmount += 30;
            out.triggerBoost = true;
            out.boostTitle = '✦ 解锁稀有深空星晶簇！';
            out.boostSub = '吸收高纯度能量结晶 · 护盾 +30 HP & 曲速超载！';
            out.encounterCleared = true;
            enc.shell.material.color.setHex(0x6eeeff);
            this._pushLog('success', '✦ 信号解密：发现稀有深空发光星晶簇！护盾 +30 HP & 航速爆发！', 'success');
          } else {
            // Surprise Trap! Spawns a sudden close-range meteor swarm right around the distress signal!
            enc.shell.material.color.setHex(0xff3d5a);
            enc.glow.material.color.setHex(0xff3d5a);
            this._pushLog('alert', '⚠ 信号陷阱！这是一处不稳定引力坍塌区，碎岩喷涌而出！紧急规避！', 'flare');
            this._spawnMeteorSwarm(shipPos, forwardDir, rightDir, upDir);
          }
        }
      }
    }

    this.solarFlareVisual = THREE.MathUtils.lerp(this.solarFlareVisual, flareVisualTarget, Math.min(1, dt * 4.0));
    out.solarFlareVisual = this.solarFlareVisual;
    return out;
  }

  /**
   * Projects active spatial encounters (Comet, Anomaly, USS, Meteor Swarm) into screen waypoints!
   */
  getProjectedWaypoints(camera, shipPos) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const margin = 68;
    const list = [];

    for (const enc of this.activeEncounters) {
      const targetPos = enc.pos || enc.center;
      if (!targetPos) continue;
      if (enc.resolved) continue;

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
    if (enc.mesh) this.rootGroup.remove(enc.mesh);
  }
}

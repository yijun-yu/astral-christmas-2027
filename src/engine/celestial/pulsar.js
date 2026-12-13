import * as THREE from 'three';

/**
 * Cinema-grade Millisecond Pulsar / Magnetar System (Batch 4):
 * - Blinding electric-sapphire neutron star core with hot magnetic polar caps
 * - Monumental 740-unit Twin Relativistic Polar Jets sweeping like a cosmic lighthouse
 *   (animated Alfvén helical plasma waves + high-speed outward relativistic beam particles!)
 * - Glowing 3D dipole magnetic field torus rings
 * - Interactive Jet-Cone Supercharge mechanic (skim the outer jet cone for insane overdrive boost,
 *   but stay clear of the lethal core beam & magnetic crust!)
 */
export class PulsarSystem {
  constructor(quality = 'cinematic') {
    this.id = 'pulsar';
    this.name = '脉冲星 · PSR-J2027';
    this.subtitle = '高速磁星 · 相对论双极光束喷流';
    this.waypointColor = '#6be6ff';

    this.radius = 20;
    this.jetLength = 420; // Each pole extends 420 units -> 840 units total lighthouse beam!
    this.position = new THREE.Vector3(-1880, -280, -4650);
    this.surfaceKillRadius = 38;
    this.gravityRange = 320;
    this.gravityStrength = 340000;

    this.quality = quality;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    // Precessing magnetic dipole axis (tilted 34° so twin jets sweep dramatically across space!)
    this.spinGroup = new THREE.Group();
    this.group.add(this.spinGroup);

    this.axisGroup = new THREE.Group();
    this.axisGroup.rotation.z = THREE.MathUtils.degToRad(34);
    this.spinGroup.add(this.axisGroup);

    this._jetAxisWorld = new THREE.Vector3(0, 1, 0);

    this._buildNeutronCore();
    this._buildTwinRelativisticJets();
    this._buildMagneticDipoleRings();
    this._buildJetStreamParticles();
  }

  _buildNeutronCore() {
    const geo = new THREE.SphereGeometry(this.radius, 40, 32);
    this.coreUniforms = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.coreUniforms,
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
          float polarHot = smoothstep(0.62, 0.98, abs(vLocal.y));
          float pulse = 0.85 + 0.15 * sin(uTime * 14.0);
          float fresnel = pow(1.0 - max(0.0, dot(vNormal, vView)), 2.2);
          vec3 base = mix(vec3(0.32, 0.78, 1.0), vec3(0.95, 0.99, 1.0), polarHot * 0.8 + fresnel * 0.5);
          gl_FragColor = vec4(base * (1.05 * pulse), 1.0);
        }
      `,
    });
    this.axisGroup.add(new THREE.Mesh(geo, mat));

    // Soft electric corona halo around core
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(130,225,255,0.75)');
    g.addColorStop(0.55, 'rgba(110,120,255,0.22)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        color: 0xa6ecff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(115, 115, 1);
    this.axisGroup.add(halo);
  }

  _buildTwinRelativisticJets() {
    this.jetUniforms = { uTime: { value: 0 } };
    const jetMat = new THREE.ShaderMaterial({
      uniforms: this.jetUniforms,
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
          // vUv.y = 0 near pole, 1 at far jet tip
          float axial = vUv.y;
          float helix1 = sin(vUv.x * 18.8495 + axial * 28.0 - uTime * 16.0) * 0.5 + 0.5;
          float helix2 = sin(vUv.x * 12.566 - axial * 18.0 - uTime * 11.0) * 0.5 + 0.5;
          float wave = 0.45 + 0.55 * mix(helix1, helix2, 0.5);

          float fade = pow(1.0 - axial, 1.45) * smoothstep(0.0, 0.04, axial);
          vec3 colCore = vec3(0.92, 0.99, 1.0);
          vec3 colCyan = vec3(0.28, 0.80, 1.0);
          vec3 colViolet = vec3(0.55, 0.42, 1.0);

          vec3 col = mix(colCore, colCyan, smoothstep(0.02, 0.32, axial));
          col = mix(col, colViolet, smoothstep(0.45, 0.95, axial));

          gl_FragColor = vec4(col, clamp(fade * wave * 0.72, 0.0, 0.88));
        }
      `,
    });

    // Twin outer cones (+Y and -Y) + crisp inner plasma needles
    [-1, 1].forEach((dir) => {
      const outerGeo = new THREE.CylinderGeometry(dir > 0 ? 34 : 3.2, dir > 0 ? 3.2 : 34, this.jetLength, 24, 1, true);
      outerGeo.translate(0, dir * (this.jetLength * 0.5 + this.radius * 0.8), 0);
      // Flip UV.y on southern jet so waves always flow OUTWARD from the pole!
      if (dir < 0) {
        const uv = outerGeo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1.0 - uv.getY(i));
      }
      this.axisGroup.add(new THREE.Mesh(outerGeo, jetMat));

      const innerGeo = new THREE.CylinderGeometry(dir > 0 ? 9.5 : 1.4, dir > 0 ? 1.4 : 9.5, this.jetLength * 0.92, 16, 1, true);
      innerGeo.translate(0, dir * (this.jetLength * 0.46 + this.radius * 0.8), 0);
      if (dir < 0) {
        const uv = innerGeo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1.0 - uv.getY(i));
      }
      this.axisGroup.add(new THREE.Mesh(innerGeo, jetMat));
    });
  }

  _buildMagneticDipoleRings() {
    // 6 luminous translucent magnetic field arches looping around the equator!
    const archMat = new THREE.MeshBasicMaterial({
      color: 0x62b8ff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(42, 0.42, 8, 56), archMat);
      torus.rotation.y = (i * Math.PI) / 3;
      torus.position.set(Math.cos((i * Math.PI) / 3) * 38, 0, Math.sin((i * Math.PI) / 3) * 38);
      this.axisGroup.add(torus);
    }

    // Equatorial pulsar wind nebula ring
    const eqGeo = new THREE.RingGeometry(48, 118, 96);
    eqGeo.rotateX(-Math.PI / 2);
    const eqMat = new THREE.MeshBasicMaterial({
      color: 0x4ca2ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.axisGroup.add(new THREE.Mesh(eqGeo, eqMat));
  }

  _buildJetStreamParticles() {
    const count = this.quality === 'performance' ? 280 : 480;
    const seeds = new Float32Array(count * 4); // pole(+1/-1), phase, radialAngle, spread
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      seeds[i * 4] = i % 2 === 0 ? 1.0 : -1.0;
      seeds[i * 4 + 1] = Math.random();
      seeds[i * 4 + 2] = Math.random() * Math.PI * 2;
      seeds[i * 4 + 3] = 0.2 + Math.random() * 0.8;
      sizes[i] = 2.0 + Math.random() * 4.5;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.jetPartUniforms = { uTime: { value: 0 }, uJetLen: { value: this.jetLength } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.jetPartUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform float uJetLen;
        varying float vLife;
        void main() {
          float life = fract(aSeed.y + uTime * 1.45);
          vLife = life;
          float y = aSeed.x * (18.0 + life * uJetLen);
          float r = (2.0 + life * 32.0) * aSeed.w;
          float a = aSeed.z + life * 10.0;
          vec3 p = vec3(cos(a) * r, y, sin(a) * r);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * (1.0 - life * 0.65) * (62.0 / max(10.0, -mv.z)), 1.2, 11.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLife;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = exp(-d * d * 22.0);
          vec3 col = mix(vec3(0.88, 0.98, 1.0), vec3(0.45, 0.55, 1.0), vLife);
          gl_FragColor = vec4(col, g * (1.0 - vLife) * 0.85);
        }
      `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.axisGroup.add(pts);
  }

  update(dt, elapsed) {
    this.coreUniforms.uTime.value = elapsed;
    this.jetUniforms.uTime.value = elapsed;
    this.jetPartUniforms.uTime.value = elapsed;

    // Dramatic lighthouse precession sweep!
    this.spinGroup.rotation.y = elapsed * 0.42;
    this.axisGroup.updateMatrixWorld();
    this._jetAxisWorld.set(0, 1, 0).applyQuaternion(this.axisGroup.getWorldQuaternion(new THREE.Quaternion())).normalize();
  }

  evaluatePhysics(shipPos) {
    const toStar = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toStar.length());
    const altitude = Math.max(0, dist - this.radius);

    const result = {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < 340,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      criticalLimitSec: 1.9,
      criticalFatalCause: '坠入脉冲星相对论光柱核心 · 星舰在伽马射线暴中瞬间汽化',
      criticalLabel: '强磁射线过载',
      cryoIntensity: 0,
      heatIntensity: 0,
      windIntensity: 0,
      inSlingshotZone: false,
      instantFatalCause: null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: 0,
      warningText: '',
      warningSub: '',
    };

    if (dist < this.gravityRange) {
      const dir = toStar.clone().divideScalar(dist);
      const edgeFade = THREE.MathUtils.smoothstep(this.gravityRange - dist, 0, 80);
      const accelMag = Math.min(72, (this.gravityStrength / (dist * dist)) * edgeFade);
      result.forceVector.copy(dir).multiplyScalar(accelMag);
      result.gravityG = accelMag / 9.8;
    }

    if (dist <= this.surfaceKillRadius) {
      result.instantFatalCause = '坠入脉冲星强磁中子壳层 · 星舰在千亿高斯磁场中瞬间瓦解';
      result.warningLevel = 2;
      result.warningText = '中子星核汽化 · MAGNETAR CRUSH';
      return result;
    }

    // Check distance to the twin sweeping Relativistic Polar Jet Cones!
    if (dist < this.jetLength + 30) {
      const rel = shipPos.clone().sub(this.position);
      const along = Math.abs(rel.dot(this._jetAxisWorld));
      if (along > this.radius && along < this.jetLength) {
        const perpVec = rel.clone().addScaledVector(this._jetAxisWorld, -rel.dot(this._jetAxisWorld));
        const perpDist = perpVec.length();
        const coneRadiusAtAlong = 5 + (along / this.jetLength) * 36;

        if (perpDist < coneRadiusAtAlong * 0.58) {
          // Inside blazing relativistic core beam -> supercharge + intense turbulence danger!
          result.inSlingshotZone = true;
          result.inCriticalZone = true;
          result.hazardDepth = 0.72;
          result.windIntensity = 0.85;
          result.continuousDps = 34;
          result.warningLevel = 2;
          result.warningText = '⚡ 脉冲星相对论喷流直击 · JET CONE OVERLOAD';
          result.warningSub = '曲速核心超载充能中！强烈电磁湍流正在撕裂船体，快拉出光柱！';
        } else if (perpDist < coneRadiusAtAlong * 1.45) {
          // Skimming outer jet cone -> safe Elite-Dangerous-style FSD Supercharge Boost!
          result.inSlingshotZone = true;
          result.windIntensity = 0.35;
          result.warningLevel = 1;
          result.warningText = '✦ 脉冲星喷流超充 · RELATIVISTIC SUPERCHARGE';
          result.warningSub = '正在吸收相对论喷流高能粒子，航速突破极限！';
        }
      }
    }

    return result;
  }
}

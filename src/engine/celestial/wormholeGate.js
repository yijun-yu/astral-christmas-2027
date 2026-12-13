import * as THREE from 'three';

/**
 * Cinema-grade Deep-Space Destination: SHANNON OMEGA DYSON WORMHOLE GATE (Batch 4)
 * - Colossal 3-ring counter-rotating gilded-obsidian Dyson Astrolabe megastructure (R = 114)
 * - 12 radiant golden monolith pylons ringing the outer astronomical dial
 * - Shimmering 3D spherical Einstein-Rosen Wormhole Portal (custom refractive space-time tunnel GLSL)
 * - Flying alive through the central Wormhole Portal triggers MISSION ACCOMPLISHED (远征通关)!
 */
export class WormholeGateSystem {
  constructor(quality = 'cinematic') {
    this.id = 'omega_gate';
    this.name = '✦ 香农虫洞星门 · OMEGA GATE';
    this.subtitle = '宇宙远征终点 · 穿越虫洞即可通关';
    this.waypointColor = '#ffe285';

    this.radius = 58;
    this.gateRadius = 114;
    this.portalTriggerRadius = 56;
    this.position = new THREE.Vector3(0, 220, -6400);

    this.quality = quality;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.dysonRings = [];
    this.portalCooldown = 0;

    this._buildWormholeSphere();
    this._buildDysonAstrolabeRings();
    this._buildPortalApproachHalo();
  }

  _buildWormholeSphere() {
    const segs = this.quality === 'performance' ? 48 : 72;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));
    this.portalUniforms = { uTime: { value: 0 } };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.portalUniforms,
      transparent: true,
      depthWrite: false,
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

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vView);
          float ndv = clamp(dot(N, V), 0.0, 1.0);

          // Spherical Einstein-Rosen refractive tunnel mapping!
          vec3 refl = reflect(-V, N);
          float ang = atan(refl.y, refl.x);
          float depth = 1.0 / max(0.18, ndv);

          // Swirling interstellar wormhole throat spirals + refracted distant galaxies
          float spiral1 = sin(ang * 6.0 + depth * 5.2 - uTime * 2.4) * 0.5 + 0.5;
          float spiral2 = sin(ang * 11.0 - depth * 7.8 - uTime * 3.1) * 0.5 + 0.5;
          float ripples = mix(spiral1, spiral2, 0.5);

          // Sparkles of distant refracted universe visible inside the spherical lens!
          vec2 starCell = floor(vec2(ang * 14.0 + uTime * 0.4, depth * 8.0 - uTime * 1.8));
          float starSpark = smoothstep(0.955, 0.998, hash21(starCell));

          // Intense luminous Einstein-ring horizon right at grazing angle
          float fresnel = pow(1.0 - ndv, 2.8);
          float thinRim = exp(-pow((ndv - 0.14) * 11.0, 2.0));

          vec3 colAbyss = vec3(0.04, 0.09, 0.24);
          vec3 colCyan  = vec3(0.28, 0.82, 1.0);
          vec3 colGold  = vec3(1.0, 0.86, 0.46);
          vec3 colWhite = vec3(1.0, 0.98, 0.92);

          vec3 col = mix(colAbyss, colCyan, ripples * 0.55 + fresnel * 0.65);
          col = mix(col, colGold, thinRim * 0.85 + pow(ripples, 3.0) * 0.42);
          col += colWhite * (starSpark * 1.1 + thinRim * 0.55);

          float alpha = clamp(0.72 + fresnel * 0.28, 0.0, 0.98);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.portalMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.portalMesh);
  }

  _buildDysonAstrolabeRings() {
    const obsidianGoldMat = new THREE.MeshStandardMaterial({
      color: 0x222638,
      metalness: 0.86,
      roughness: 0.26,
      emissive: 0x3b2c12,
      emissiveIntensity: 0.45,
    });

    const goldGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffe088,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const cyanGlowMat = new THREE.MeshBasicMaterial({
      color: 0x6ee8ff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ringSpecs = [
      { r: this.gateRadius, tube: 2.8, speedX: 0.08, speedY: 0.14, speedZ: 0.04, mat: goldGlowMat, pylons: 12 },
      { r: this.gateRadius * 0.84, tube: 2.1, speedX: -0.15, speedY: 0.09, speedZ: -0.11, mat: cyanGlowMat, pylons: 8 },
      { r: this.gateRadius * 0.71, tube: 1.5, speedX: 0.12, speedY: -0.2, speedZ: 0.14, mat: goldGlowMat, pylons: 6 },
    ];

    ringSpecs.forEach((spec, idx) => {
      const rGroup = new THREE.Group();
      rGroup.rotation.set(idx * 0.65, idx * 0.85, idx * 0.4);

      // Structural dark-gold megastructure frame ring
      const frame = new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 12, 88), obsidianGoldMat);
      rGroup.add(frame);

      // Twin luminous inlaid energy conduits flanking the frame
      const conduit1 = new THREE.Mesh(new THREE.TorusGeometry(spec.r + spec.tube * 0.9, spec.tube * 0.28, 8, 88), spec.mat);
      const conduit2 = new THREE.Mesh(new THREE.TorusGeometry(spec.r - spec.tube * 0.9, spec.tube * 0.22, 8, 88), spec.mat);
      rGroup.add(conduit1, conduit2);

      // Architectural clockface monolith pylons
      const pylonGeo = new THREE.BoxGeometry(spec.tube * 1.4, spec.tube * 5.2, spec.tube * 1.4);
      for (let i = 0; i < spec.pylons; i++) {
        const a = (i / spec.pylons) * Math.PI * 2;
        const pylon = new THREE.Mesh(pylonGeo, i % 2 === 0 ? obsidianGoldMat : spec.mat);
        pylon.position.set(Math.cos(a) * spec.r, Math.sin(a) * spec.r, 0);
        pylon.rotation.z = a + Math.PI / 2;
        rGroup.add(pylon);
      }

      this.group.add(rGroup);
      this.dysonRings.push({ group: rGroup, ...spec });
    });
  }

  _buildPortalApproachHalo() {
    // 520 golden-cyan orbital starlight motes drawing the eye toward the Omega Wormhole from 2,000 units away!
    const count = this.quality === 'performance' ? 280 : 520;
    const seeds = new Float32Array(count * 3);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      seeds[i * 3] = 70 + Math.random() * 145;
      seeds[i * 3 + 1] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 2] = (Math.random() - 0.5) * 120;
      sizes[i] = 2.2 + Math.random() * 4.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.haloUniforms = { uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.haloUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        attribute float aSize;
        uniform float uTime;
        varying float vGold;
        void main() {
          float ang = aSeed.y + uTime * 0.22;
          vGold = fract(aSeed.y * 2.7);
          vec3 p = vec3(cos(ang) * aSeed.x, sin(ang) * aSeed.x, aSeed.z * sin(uTime * 0.4 + aSeed.y));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * (72.0 / max(10.0, -mv.z)), 1.4, 13.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vGold;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = exp(-d * d * 22.0);
          vec3 col = mix(vec3(0.45, 0.90, 1.0), vec3(1.0, 0.86, 0.48), vGold);
          gl_FragColor = vec4(col, g * 0.85);
        }
      `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.group.add(pts);
  }

  resetCooldown() {
    this.portalCooldown = 0;
  }

  update(dt, elapsed) {
    this.portalUniforms.uTime.value = elapsed;
    this.haloUniforms.uTime.value = elapsed;
    if (this.portalCooldown > 0) this.portalCooldown = Math.max(0, this.portalCooldown - dt);

    for (const r of this.dysonRings) {
      r.group.rotation.x += r.speedX * dt;
      r.group.rotation.y += r.speedY * dt;
      r.group.rotation.z += r.speedZ * dt;
    }
  }

  evaluatePhysics(shipPos) {
    const toGate = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toGate.length());
    const altitude = Math.max(0, dist - this.radius);

    const victoryTriggered = this.portalCooldown <= 0 && dist < this.portalTriggerRadius;
    if (victoryTriggered) {
      this.portalCooldown = 8.0;
    }

    // Gentle welcoming tractor-beam alignment pull right near the wormhole throat
    const forceVector = new THREE.Vector3();
    if (dist < 180 && dist > this.portalTriggerRadius) {
      forceVector.copy(toGate).divideScalar(dist).multiplyScalar(14);
    }

    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < 240,
      victoryTriggered,
      forceVector,
      gravityG: forceVector.length() / 9.8,
      inCriticalZone: false,
      hazardDepth: 0,
      cryoIntensity: 0,
      heatIntensity: 0,
      windIntensity: 0,
      inSlingshotZone: false,
      instantFatalCause: null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: dist < 240 ? 1 : 0,
      warningText: dist < 240 ? '✦ 抵达宇宙终点 · 香农虫洞星门 (OMEGA GATE)' : '',
      warningSub: dist < 240 ? '直冲中央爱因斯坦-罗森虫洞核心即可正式远征通关！' : '',
    };
  }
}

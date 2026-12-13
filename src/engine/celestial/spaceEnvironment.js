import * as THREE from 'three';

function createAnamorphicSunTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Warm solar corona halo
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.48);
  halo.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  halo.addColorStop(0.08, 'rgba(255, 248, 224, 0.96)');
  halo.addColorStop(0.2, 'rgba(255, 214, 145, 0.45)');
  halo.addColorStop(0.45, 'rgba(130, 185, 255, 0.11)');
  halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Subtle sci-fi anamorphic horizontal lens flare streak
  const streak = ctx.createLinearGradient(0, cy, size, cy);
  streak.addColorStop(0.0, 'rgba(120, 200, 255, 0)');
  streak.addColorStop(0.32, 'rgba(165, 222, 255, 0.16)');
  streak.addColorStop(0.5, 'rgba(255, 248, 232, 0.72)');
  streak.addColorStop(0.68, 'rgba(165, 222, 255, 0.16)');
  streak.addColorStop(1.0, 'rgba(120, 200, 255, 0)');
  ctx.fillStyle = streak;
  ctx.beginPath();
  ctx.ellipse(cx, cy, size * 0.49, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Cinema-grade Space Environment:
 * 1) Distant Sun anchored on the infinite sky horizon + Directional Sunlight
 * 2) Zero-CPU-cost GPU-wrapped 3D Parallax Space Dust (instant visceral flight speed!)
 * 3) Speed-reactive Warp Velocity Streaks surrounding the Ark
 */
export class SpaceEnvironment {
  constructor(scene, sunDir, pixelRatio = 1.2, quality = 'cinematic') {
    this.scene = scene;
    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;

    this._initLights();
    this._initDistantSun();
    this._initInfiniteParallaxDust(pixelRatio);
    this._initWarpSpeedLines();
  }

  _initLights() {
    // Crisp cosmic sunlight casting authentic bright/dark sides on boulders & moons
    this.sunLight = new THREE.DirectionalLight(0xfff1dc, 2.8);
    this.sunLight.position.copy(this.sunDir).multiplyScalar(1200);
    this.scene.add(this.sunLight);

    // Ultra-restrained cosmic fill so shadowed faces remain deeply cinematic
    this.ambientLight = new THREE.HemisphereLight(0x3a5b94, 0x060914, 0.24);
    this.scene.add(this.ambientLight);
  }

  _initDistantSun() {
    this.sunTex = createAnamorphicSunTexture();
    const mat = new THREE.SpriteMaterial({
      map: this.sunTex,
      color: 0xfff8eb,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });
    this.sunSprite = new THREE.Sprite(mat);
    this.sunSprite.scale.set(420, 420, 1);
    this.scene.add(this.sunSprite);
  }

  _initInfiniteParallaxDust(pixelRatio) {
    const count = this.quality === 'performance' ? 750 : 1350;
    const boxSize = 155;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = [
      new THREE.Color(0xeef6ff),
      new THREE.Color(0x9ad8ff),
      new THREE.Color(0xffe7b8),
      new THREE.Color(0xb8d4ff),
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * boxSize;
      positions[i * 3 + 1] = (Math.random() - 0.5) * boxSize;
      positions[i * 3 + 2] = (Math.random() - 0.5) * boxSize;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 1.4 + Math.pow(Math.random(), 1.8) * 3.8;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.dustUniforms = {
      uCamPos: { value: new THREE.Vector3() },
      uBoxSize: { value: boxSize },
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSpeedNorm: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.dustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        uniform vec3 uCamPos;
        uniform float uBoxSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uSpeedNorm;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          float halfBox = uBoxSize * 0.5;
          // Infinite seamless modular wrap around the camera!
          vec3 rel = mod(position - uCamPos + halfBox, uBoxSize) - halfBox;
          vec3 worldPos = uCamPos + rel;

          float dist = length(rel);
          // Fade cleanly near box boundary & very close to lens
          float edgeFade = smoothstep(halfBox, halfBox * 0.45, dist) * smoothstep(2.2, 8.5, dist);
          float twinkle = 0.72 + 0.28 * sin(uTime * 2.4 + aPhase * 5.0);
          vAlpha = edgeFade * twinkle * (0.48 + uSpeedNorm * 0.42);

          vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
          float persp = 42.0 / max(4.0, -mvPos.z);
          gl_PointSize = clamp(aSize * uPixelRatio * persp, 1.1, 12.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float glow = exp(-d * d * 22.0);
          gl_FragColor = vec4(vColor, glow * vAlpha);
        }
      `,
    });

    this.dustPoints = new THREE.Points(geo, mat);
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);
  }

  _initWarpSpeedLines() {
    const count = this.quality === 'performance' ? 90 : 170;
    const positions = new Float32Array(count * 6);
    this.warpLineSeeds = [];

    for (let i = 0; i < count; i++) {
      const r = 6.5 + Math.random() * 28;
      const a = Math.random() * Math.PI * 2;
      const z = (Math.random() - 0.5) * 90;
      const len = 3.5 + Math.random() * 9.0;
      this.warpLineSeeds.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z, len });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.warpLinesMat = new THREE.LineBasicMaterial({
      color: 0x9ce8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.warpLines = new THREE.LineSegments(geo, this.warpLinesMat);
    this.warpLines.frustumCulled = false;
    this.scene.add(this.warpLines);
  }

  update(dt, elapsed, camera, shipQuat, shipSpeed, warpFactor, isSlingshot = false) {
    // Keep distant Sun pinned on the infinite sky dome relative to camera
    this.sunSprite.position.copy(camera.position).addScaledVector(this.sunDir, 2200);
    const pulse = 410 + Math.sin(elapsed * 1.4) * 14;
    this.sunSprite.scale.set(pulse, pulse, 1);

    // Update infinite space dust
    const speedNorm = THREE.MathUtils.clamp(shipSpeed / 120, 0, 1.4);
    this.dustUniforms.uCamPos.value.copy(camera.position);
    this.dustUniforms.uTime.value = elapsed;
    this.dustUniforms.uSpeedNorm.value = speedNorm;

    // Update speed-reactive flight streaks aligned to the ship's forward flight corridor
    const targetOpacity = THREE.MathUtils.clamp(warpFactor * 0.62 + (isSlingshot ? 0.35 : 0) + Math.max(0, speedNorm - 0.45) * 0.25, 0, 0.85);
    this.warpLinesMat.opacity = THREE.MathUtils.lerp(this.warpLinesMat.opacity, targetOpacity, Math.min(1, dt * 6));
    if (isSlingshot) {
      this.warpLinesMat.color.lerp(new THREE.Color(0xffd778), Math.min(1, dt * 6));
    } else {
      this.warpLinesMat.color.lerp(new THREE.Color(0x9ce8ff), Math.min(1, dt * 6));
    }

    if (this.warpLinesMat.opacity > 0.01) {
      this.warpLines.visible = true;
      this.warpLines.position.copy(camera.position);
      this.warpLines.quaternion.copy(shipQuat);

      const attr = this.warpLines.geometry.attributes.position;
      const travel = (55 + shipSpeed * 1.85) * dt;
      const lenScale = 0.65 + warpFactor * 1.65 + (isSlingshot ? 0.8 : 0);

      for (let i = 0; i < this.warpLineSeeds.length; i++) {
        const s = this.warpLineSeeds[i];
        s.z += travel;
        if (s.z > 30) s.z -= 90;
        const tailLen = s.len * lenScale;
        attr.setXYZ(i * 2, s.x, s.y, s.z);
        attr.setXYZ(i * 2 + 1, s.x, s.y, s.z - tailLen);
      }
      attr.needsUpdate = true;
    } else {
      this.warpLines.visible = false;
    }
  }
}

/**
 * Wandering Earth Heavy-Fusion Plasma Engine Plume + Quantum Energy Shield Dome
 * Mounts directly onto the Christmas Tree galaxyGroup!
 */
export class ArkPropulsionRig {
  constructor(parentGroup, pixelRatio = 1.2) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this._buildPlasmaEngine();
    this._buildExhaustParticles(pixelRatio);
    this._buildShieldDome();

    this.shieldFlash = 0;
    this.shieldColor = new THREE.Color(0x6ee7ff);
  }

  _buildPlasmaEngine() {
    this.plumeUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0.45 },
      uWarp: { value: 0.0 },
    };

    const plumeShader = {
      uniforms: this.plumeUniforms,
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
        uniform float uIntensity;
        uniform float uWarp;
        varying vec2 vUv;

        void main() {
          // vUv.y = 1.0 near engine nozzle (base of tree), 0.0 at far exhaust tip
          float axial = vUv.y;
          float taper = pow(axial, 1.45);

          // Wandering Earth supersonic Mach shock diamonds pulsing down the plume!
          float diamonds = sin(axial * 26.0 + uTime * (16.0 + uWarp * 24.0)) * 0.5 + 0.5;
          float ripple = sin(vUv.x * 37.699 + uTime * 9.0) * 0.5 + 0.5;

          vec3 coreWhite = vec3(0.92, 0.98, 1.0);
          vec3 plasmaCyan = vec3(0.24, 0.78, 1.0);
          vec3 deepBlue = vec3(0.08, 0.34, 0.96);

          vec3 col = mix(deepBlue, plasmaCyan, smoothstep(0.1, 0.72, axial));
          col = mix(col, coreWhite, smoothstep(0.68, 1.0, axial) * (0.55 + 0.35 * diamonds));

          // Extra sapphire-cyan boost under full Warp overdrive without whiteout
          col += vec3(0.18, 0.42, 0.78) * uWarp * diamonds * taper;

          float alpha = taper * (0.30 + 0.34 * diamonds + 0.14 * ripple) * uIntensity;
          // Smooth nozzle entry fade
          alpha *= smoothstep(1.0, 0.88, axial);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.84));
        }
      `,
    };

    // Outer fusion plasma column extending below the galaxy base (-Y)
    const outerGeo = new THREE.CylinderGeometry(0.92, 0.08, 9.2, 28, 1, true);
    outerGeo.translate(0, -4.6, 0);
    this.outerPlume = new THREE.Mesh(outerGeo, new THREE.ShaderMaterial(plumeShader));
    this.outerPlume.position.set(0, -3.55, 0);
    this.group.add(this.outerPlume);

    // Bright inner plasma needle
    const innerGeo = new THREE.CylinderGeometry(0.36, 0.03, 6.8, 20, 1, true);
    innerGeo.translate(0, -3.4, 0);
    this.innerPlume = new THREE.Mesh(innerGeo, new THREE.ShaderMaterial(plumeShader));
    this.innerPlume.position.set(0, -3.55, 0);
    this.group.add(this.innerPlume);

    // Soft Gaussian volumetric plasma core at the thruster nozzle (zero hard polygon saucer edges!)
    const nozzleGeo = new THREE.PlaneGeometry(3.8, 3.8);
    this.nozzleUniforms = { uOpacity: { value: 0.65 } };
    this.nozzleMat = new THREE.ShaderMaterial({
      uniforms: this.nozzleUniforms,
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
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 8.5);
          float halo = exp(-d * 3.4) * 0.45;
          vec3 col = mix(vec3(0.18, 0.68, 1.0), vec3(0.92, 0.98, 1.0), core);
          gl_FragColor = vec4(col, (core + halo) * uOpacity);
        }
      `,
    });
    this.nozzleRing = new THREE.Mesh(nozzleGeo, this.nozzleMat);
    this.nozzleRing.rotation.x = Math.PI / 2;
    this.nozzleRing.position.set(0, -3.58, 0);
    this.group.add(this.nozzleRing);
  }

  _buildExhaustParticles(pixelRatio) {
    const count = 260;
    const seeds = new Float32Array(count * 3); // radial angle, radius, phase
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      seeds[i * 3] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.1 + Math.pow(Math.random(), 0.7) * 1.15;
      seeds[i * 3 + 2] = Math.random();
      sizes[i] = 2.0 + Math.random() * 4.2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.exhaustUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uLength: { value: 11.0 },
      uIntensity: { value: 0.55 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.exhaustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uLength;
        uniform float uIntensity;
        varying float vLife;

        void main() {
          float life = fract(aSeed.z + uTime * (1.25 + uIntensity * 1.6));
          vLife = life;
          float angle = aSeed.x + life * 4.5;
          float rad = aSeed.y * (1.0 - life * 0.55);
          vec3 p = vec3(
            cos(angle) * rad,
            -3.58 - life * uLength,
            sin(angle) * rad
          );
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * (1.0 - life * 0.65) * uPixelRatio * (18.0 / max(2.5, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        varying float vLife;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float g = exp(-d * d * 24.0);
          vec3 col = mix(vec3(0.9, 0.98, 1.0), vec3(0.22, 0.68, 1.0), vLife);
          float alpha = g * (1.0 - vLife) * uIntensity * 0.9;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.exhaustPoints = new THREE.Points(geo, mat);
    this.exhaustPoints.frustumCulled = false;
    this.group.add(this.exhaustPoints);
  }

  _buildShieldDome() {
    const geo = new THREE.SphereGeometry(5.1, 36, 28);
    this.shieldUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uColor: { value: new THREE.Color(0x6ee7ff) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.shieldUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocal;

        void main() {
          float fresnel = pow(1.0 - max(0.0, dot(vNormal, vViewDir)), 2.8);
          // Subtle sci-fi hexagonal energy grid interference
          float scan = sin(vLocal.y * 5.0 - uTime * 9.0) * 0.5 + 0.5;
          float grid = smoothstep(0.75, 0.98, sin(vLocal.x * 4.5) * sin(vLocal.y * 4.5) * sin(vLocal.z * 4.5));
          float energy = (fresnel * 1.15 + grid * 0.35 + scan * 0.14) * uOpacity;
          gl_FragColor = vec4(uColor, clamp(energy, 0.0, 0.92));
        }
      `,
    });

    this.shieldMesh = new THREE.Mesh(geo, mat);
    this.shieldMesh.position.set(0, 0.45, 0);
    this.group.add(this.shieldMesh);
  }

  triggerShieldImpact(isCritical = false) {
    this.shieldFlash = 1.0;
    this.shieldColor.setHex(isCritical ? 0xff3b58 : 0x72e8ff);
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  update(dt, elapsed, throttle = 0.5, warpFactor = 0.0, rocheDanger = 0.0) {
    this.plumeUniforms.uTime.value = elapsed;
    this.exhaustUniforms.uTime.value = elapsed;
    this.shieldUniforms.uTime.value = elapsed;

    const intensity = THREE.MathUtils.clamp(0.18 + throttle * 0.48 + warpFactor * 0.55, 0.08, 1.12);
    this.plumeUniforms.uIntensity.value = intensity;
    this.plumeUniforms.uWarp.value = warpFactor;

    const plumeScaleY = 0.48 + throttle * 0.62 + warpFactor * 2.05;
    const plumeScaleXZ = 0.78 + warpFactor * 0.34;
    this.outerPlume.scale.set(plumeScaleXZ, plumeScaleY, plumeScaleXZ);
    this.innerPlume.scale.set(plumeScaleXZ * 0.85, plumeScaleY * 1.12, plumeScaleXZ * 0.85);

    this.nozzleUniforms.uOpacity.value = THREE.MathUtils.clamp(0.28 + intensity * 0.42, 0.16, 0.85);
    const nScale = 0.85 + warpFactor * 0.42 + Math.sin(elapsed * 18) * 0.04;
    this.nozzleRing.scale.set(nScale, nScale, 1);

    this.exhaustUniforms.uLength.value = 6.5 + throttle * 7.5 + warpFactor * 18.0;
    this.exhaustUniforms.uIntensity.value = intensity;

    // Shield dome fades down after impact, or pulses crimson inside Jupiter's Roche limit!
    if (this.shieldFlash > 0) {
      this.shieldFlash = Math.max(0, this.shieldFlash - dt * 1.7);
    }
    const rochePulse = rocheDanger > 0.02 ? (0.3 + 0.35 * Math.sin(elapsed * 12)) * rocheDanger : 0;
    const finalShield = Math.max(this.shieldFlash * 0.88, rochePulse);
    this.shieldUniforms.uOpacity.value = finalShield;
    if (rocheDanger > 0.08 && this.shieldFlash < 0.25) {
      this.shieldUniforms.uColor.value.setHex(0xff425c);
    } else {
      this.shieldUniforms.uColor.value.copy(this.shieldColor);
    }
    this.shieldMesh.visible = finalShield > 0.008;
  }
}

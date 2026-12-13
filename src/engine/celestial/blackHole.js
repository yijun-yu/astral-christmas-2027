import * as THREE from 'three';

/**
 * Cinema-grade Interstellar Gargantua Black Hole System (Batch 4):
 * - Abyssal pitch-black Event Horizon + razor-thin blazing Einstein Photon Ring
 * - Swirling relativistic horizontal Accretion Disk with authentic Doppler beaming
 *   (approaching side burns scorching blue-white/gold; receding side shifts deep crimson-amber!)
 * - Camera-aligned Volumetric Gravitational Lensing Arch shader bending the far side of the
 *   accretion disk seamlessly OVER AND UNDER the black shadow from ANY 360° viewing angle!
 * - 720 infalling plasma starlight particles spiraling along relativistic orbits
 * - Massive Newtonian gravity well + Time-Dilation Slingshot + Event Horizon tidal spaghettification!
 */
export class BlackHoleSystem {
  constructor(quality = 'cinematic') {
    this.id = 'gargantua';
    this.name = '卡冈图雅黑洞 · GARGANTUA';
    this.subtitle = '超大质量黑洞 · 引力透镜吸积盘与时间膨胀';
    this.waypointColor = '#ffb35c';

    this.horizonRadius = 64;
    this.radius = this.horizonRadius;
    this.diskInner = 78;
    this.diskOuter = 238;

    // Looming monumentally in the Deep Space Frontier beyond Uranus & Neptune!
    this.position = new THREE.Vector3(285, 165, -1480);
    this.surfaceKillRadius = this.horizonRadius * 1.12;
    this.criticalRadius = this.horizonRadius * 1.72;
    this.slingshotOuter = this.horizonRadius * 3.6;
    this.gravityRange = this.horizonRadius * 7.8;
    this.gravityStrength = 980000;

    this.quality = quality;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    // Slight dramatic cinematic tilt for the equatorial accretion disk
    this.tiltGroup = new THREE.Group();
    this.tiltGroup.rotation.set(THREE.MathUtils.degToRad(14), 0, THREE.MathUtils.degToRad(-12));
    this.group.add(this.tiltGroup);

    this._buildEventHorizonAndPhotonSphere();
    this._buildRelativisticAccretionDisk();
    this._buildGravitationalLensingHalo();
    this._buildInfallingPlasmaStream();
  }

  _buildEventHorizonAndPhotonSphere() {
    // Pure absolute black shadow core (occludes stars & background cleanly!)
    const coreGeo = new THREE.SphereGeometry(this.horizonRadius, 64, 48);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.horizonMesh = new THREE.Mesh(coreGeo, coreMat);
    this.group.add(this.horizonMesh);

    // Razor-sharp glowing Einstein Photon Ring right around the event horizon silhouette
    const photonGeo = new THREE.SphereGeometry(this.horizonRadius * 1.075, 64, 48);
    this.photonUniforms = { uTime: { value: 0 } };
    const photonMat = new THREE.ShaderMaterial({
      uniforms: this.photonUniforms,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vWN;
        varying vec3 vWP;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWP = wp.xyz;
          vWN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWN;
        varying vec3 vWP;
        void main() {
          vec3 N = normalize(vWN);
          vec3 V = normalize(cameraPosition - vWP);
          float rim = clamp(dot(-N, V), 0.0, 1.0);
          // Intense razor-thin inner photon ring right outside the black silhouette
          float thinRing = exp(-pow((rim - 0.34) * 9.5, 2.0));
          float outerGlow = pow(rim, 3.6) * smoothstep(0.95, 0.2, rim) * 0.55;
          float shimmer = 0.88 + 0.12 * sin(uTime * 4.5 + vWN.x * 12.0 + vWN.y * 9.0);
          vec3 col = mix(vec3(1.0, 0.56, 0.18), vec3(1.0, 0.96, 0.86), thinRing);
          float alpha = (thinRing * 0.96 + outerGlow) * shimmer;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
        }
      `,
    });
    this.photonMesh = new THREE.Mesh(photonGeo, photonMat);
    this.group.add(this.photonMesh);
  }

  _buildRelativisticAccretionDisk() {
    const geo = new THREE.RingGeometry(this.diskInner, this.diskOuter, 160, 8);
    geo.rotateX(-Math.PI / 2);

    this.diskUniforms = {
      uTime: { value: 0 },
      uInner: { value: this.diskInner },
      uOuter: { value: this.diskOuter },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.diskUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uInner;
        uniform float uOuter;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          float r = length(vLocalPos.xz);
          float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
          float ang = atan(vLocalPos.z, vLocalPos.x);

          // Keplerian differential shear: inner orbits whirl MUCH faster than outer orbits!
          float kepler = 1.45 / pow(0.32 + t, 1.15);
          float swirlA = ang + uTime * kepler * 0.42 + log(r * 0.05) * 4.8;

          float bands1 = sin(r * 0.48 - uTime * 2.2 + noise2(vec2(swirlA * 2.0, r * 0.08)) * 4.2) * 0.5 + 0.5;
          float bands2 = noise2(vec2(cos(swirlA) * 3.5 + t * 8.0, sin(swirlA) * 3.5 - uTime * 0.6));
          float filaments = mix(bands1, bands2, 0.55);

          // Radial density profile: searing bright inner ISCO ring tapering into dusky crimson outer wisps
          float innerEdge = smoothstep(0.0, 0.09, t);
          float outerFade = pow(1.0 - t, 1.65);
          float density = innerEdge * outerFade * (0.45 + 0.85 * filaments);

          // Relativistic Doppler Beaming (approaching plasma side appears intensely brighter & hotter!)
          vec3 tangentWorld = normalize(mat3(modelMatrix) * vec3(-sin(ang), 0.0, cos(ang)));
          vec3 toCam = normalize(cameraPosition - vWorldPos);
          float doppler = dot(tangentWorld, toCam); // +1 approaching -> brighter/bluer, -1 receding -> redder/dimmer
          float beaming = 0.72 + 0.52 * smoothstep(-0.85, 0.85, doppler);

          vec3 colHotWhite = vec3(1.0, 0.97, 0.88);
          vec3 colGold     = vec3(1.0, 0.68, 0.26);
          vec3 colCrimson  = vec3(0.76, 0.21, 0.08);
          vec3 colBlueShift = vec3(0.82, 0.93, 1.0);

          vec3 col = mix(colHotWhite, colGold, smoothstep(0.04, 0.42, t));
          col = mix(col, colCrimson, smoothstep(0.38, 0.92, t));
          col = mix(col, colBlueShift, max(0.0, doppler) * (1.0 - t) * 0.34);

          float alpha = clamp(density * beaming * 0.88, 0.0, 0.92);
          if (alpha < 0.008) discard;
          gl_FragColor = vec4(col * beaming * 0.92, alpha);
        }
      `,
    });

    this.diskMesh = new THREE.Mesh(geo, mat);
    this.tiltGroup.add(this.diskMesh);
  }

  /**
   * THE SIGNATURE INTERSTELLAR GRAVITATIONAL LENSING ARCH!
   * Always faces the camera (billboarded around the black hole center) and renders the bent
   * upper & lower arcs of the back of the accretion disk curving dramatically OVER & UNDER the shadow!
   */
  _buildGravitationalLensingHalo() {
    const size = this.diskOuter * 2.02;
    const geo = new THREE.PlaneGeometry(size, size);

    this.lensUniforms = {
      uTime: { value: 0 },
      uHorizonNorm: { value: this.horizonRadius / (size * 0.5) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.lensUniforms,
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
        uniform float uHorizonNorm;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0; // [-1, 1]
          float r = length(p);
          if (r > 1.0 || r < uHorizonNorm * 0.95) discard;

          float ang = atan(p.y, p.x);

          // Upper & lower lensed Einstein arches wrapping tightly around the event horizon!
          float ringDist = r - uHorizonNorm * 1.08;
          // Lensed disk image is thickest at top & bottom poles (abs(sin(ang))) and merges seamlessly at equator
          float archProfile = exp(-pow(ringDist / (0.14 + 0.09 * abs(sin(ang))), 2.0));
          float innerPhoton = exp(-pow((r - uHorizonNorm * 1.03) * 28.0, 2.0));

          // Swirling relativistic plasma streaks flowing around the bent Einstein ring
          float streak1 = sin(ang * 5.0 - uTime * 1.6 + r * 26.0) * 0.5 + 0.5;
          float streak2 = sin(ang * 11.0 + uTime * 2.4 - r * 42.0) * 0.5 + 0.5;
          float tex = 0.55 + 0.45 * mix(streak1, streak2, 0.5);

          // Subtle horizontal Doppler asymmetry (left brighter, right deeper fiery amber)
          float dopplerSide = 0.78 + 0.38 * smoothstep(0.6, -0.6, p.x);

          // Soft wide gravitational glow halo
          float wideGlow = exp(-max(0.0, r - uHorizonNorm) * 5.2) * 0.28;

          vec3 colCore = vec3(1.0, 0.96, 0.86);
          vec3 colGold = vec3(1.0, 0.64, 0.22);
          vec3 colDeep = vec3(0.80, 0.26, 0.08);

          vec3 col = mix(colCore, colGold, smoothstep(0.0, 0.22, ringDist));
          col = mix(col, colDeep, smoothstep(0.18, 0.52, ringDist));

          // Slightly attenuate right behind the equatorial horizontal disk so front disk dominates
          float poleEmphasis = 0.48 + 0.52 * pow(abs(sin(ang)), 0.85);
          float alpha = (archProfile * tex * poleEmphasis * 0.68 + innerPhoton * 0.92 + wideGlow) * dopplerSide;
          alpha *= smoothstep(1.0, 0.75, r);

          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });

    this.lensMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.lensMesh);
  }

  _buildInfallingPlasmaStream() {
    const count = this.quality === 'performance' ? 400 : 720;
    const seeds = new Float32Array(count * 3); // radius, angle, yOff
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = this.diskInner + Math.pow(Math.random(), 1.3) * (this.diskOuter - this.diskInner);
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * (4.0 + (r - this.diskInner) * 0.08);
      seeds[i * 3] = r;
      seeds[i * 3 + 1] = a;
      seeds[i * 3 + 2] = y;
      sizes[i] = 1.8 + Math.random() * 4.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.streamUniforms = { uTime: { value: 0 }, uInner: { value: this.diskInner }, uOuter: { value: this.diskOuter } };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.streamUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform float uInner;
        uniform float uOuter;
        varying float vHeat;
        void main() {
          float rNorm = clamp((aSeed.x - uInner) / (uOuter - uInner), 0.0, 1.0);
          vHeat = 1.0 - rNorm;
          float speed = 0.25 + (1.0 - rNorm) * 0.85;
          float ang = aSeed.y + uTime * speed;
          vec3 p = vec3(cos(ang) * aSeed.x, aSeed.z, sin(ang) * aSeed.x);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * (68.0 / max(10.0, -mv.z)), 1.2, 12.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vHeat;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = exp(-d * d * 22.0);
          vec3 col = mix(vec3(0.95, 0.38, 0.14), vec3(1.0, 0.96, 0.86), vHeat);
          gl_FragColor = vec4(col, g * (0.35 + vHeat * 0.55));
        }
      `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.tiltGroup.add(pts);
  }

  update(dt, elapsed, shipPos, camera) {
    this.photonUniforms.uTime.value = elapsed;
    this.diskUniforms.uTime.value = elapsed;
    this.lensUniforms.uTime.value = elapsed;
    this.streamUniforms.uTime.value = elapsed;

    // Keep Gravitational Lensing Einstein Arch facing the live camera from ALL 360° angles!
    if (camera) {
      this.lensMesh.quaternion.copy(camera.quaternion);
    }
  }

  evaluatePhysics(shipPos, shipVel) {
    const toHole = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toHole.length());
    const altitude = Math.max(0, dist - this.horizonRadius);

    const result = {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < this.diskOuter * 1.95,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      criticalLimitSec: 1.7,
      criticalFatalCause: '坠入卡冈图雅光子球极端潮汐区 · 星舰被黑洞引力彻底拉断解体',
      criticalLabel: '视界吞噬倒计时',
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
      const dir = toHole.clone().divideScalar(dist);
      const edgeFade = THREE.MathUtils.smoothstep(this.gravityRange - dist, 0, this.horizonRadius * 1.8);
      const accelMag = Math.min(115, (this.gravityStrength / (dist * dist)) * edgeFade);
      result.forceVector.copy(dir).multiplyScalar(accelMag);
      result.gravityG = accelMag / 9.8;

      // Interstellar Gargantua Slingshot maneuver skimming outside the photon sphere!
      if (dist >= this.criticalRadius && dist <= this.slingshotOuter) {
        const speed = shipVel.length();
        if (speed > 42) {
          const radAlign = Math.abs(shipVel.clone().divideScalar(speed).dot(dir));
          if (radAlign < 0.56) {
            result.inSlingshotZone = true;
          }
        }
      }
    }

    if (dist <= this.surfaceKillRadius) {
      result.instantFatalCause = '跌入卡冈图雅事件视界 · 星舰与光线一同永恒坠向奇点';
      result.warningLevel = 2;
      result.warningText = '事件视界吞噬 · EVENT HORIZON CROSSED';
      return result;
    }

    if (dist < this.criticalRadius) {
      const depth = THREE.MathUtils.clamp((this.criticalRadius - dist) / (this.criticalRadius - this.surfaceKillRadius), 0, 1);
      result.inCriticalZone = true;
      result.hazardDepth = Math.max(0.45, depth);
      result.continuousDps = 35 + depth * 80;
      result.warningLevel = 2;
      result.warningText = '⚠ 卡冈图雅光子球撕裂告警 · EVENT HORIZON PULL';
      result.warningSub = '时间膨胀剧烈加剧！立即沿切线方向按 SHIFT 全力曲速逃逸！';
    } else if (dist < this.diskOuter * 1.25) {
      result.warningLevel = 1;
      result.warningText = '✦ 卡冈图雅吸积盘轨道 · TIME-DILATION WELL';
      result.warningSub = '沿吸积盘切线高速掠过可完成黑洞引力弹弓，切忌直冲黑核！';
    }

    return result;
  }
}

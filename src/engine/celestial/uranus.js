import * as THREE from 'three';

/**
 * Cinema-grade Procedural Uranus System (Batch 2):
 * - Pale glacier-aquamarine ice giant with soft polar methane haze
 * - Iconic 97.7° SIDEWAYS axial tilt -> VERTICAL razor-thin icy ring system (bright Epsilon ring!)
 * - Shimmering ambient cryogenic ice-crystal cloud surrounding the planet
 * - Authentic -224°C Cryogenic Freeze physics field (chills hull, coats screen edges in crystalline frost,
 *   slows engines unless countered by Shift heavy-fusion heat or escaping out of the deep-freeze shell!)
 */
export class UranusSystem {
  constructor(sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize(), quality = 'cinematic') {
    this.id = 'uranus';
    this.name = '天王星 · URANUS';
    this.subtitle = '97.7° 横躺冰巨星 · -224℃ 极寒星域';
    this.waypointColor = '#7cf0f6';

    this.radius = 78;
    this.ringInner = 112;
    this.ringOuter = 178;

    // Wide outer-solar separation on the far starboard-forward quadrant!
    this.position = new THREE.Vector3(1680, 340, -1620);
    this.surfaceKillRadius = this.radius * 1.04;
    this.cryoCriticalRadius = this.radius * 1.46;
    this.cryoFieldRadius = this.radius * 2.65;
    this.gravityRange = this.radius * 3.8;
    this.gravityStrength = 210000;

    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    // Iconic 97.7° sideways tilt -> rings stand dramatically VERTICAL in space!
    this.tiltGroup = new THREE.Group();
    this.tiltGroup.rotation.set(THREE.MathUtils.degToRad(14), THREE.MathUtils.degToRad(-26), THREE.MathUtils.degToRad(97.7));
    this.group.add(this.tiltGroup);

    this.tiltGroup.updateMatrixWorld(true);
    this.invTiltQuat = this.tiltGroup.quaternion.clone().invert();
    this.localSunDir = this.sunDir.clone().applyQuaternion(this.invTiltQuat).normalize();

    this._buildPlanetBody();
    this._buildAtmosphereShell();
    this._buildVerticalRings();
    this._buildCryoFrostParticles();
  }

  _buildPlanetBody() {
    const segs = this.quality === 'performance' ? 56 : 80;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));

    this.planetUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: this.sunDir.clone() },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.planetUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vLocalPos = normalize(position);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSunDir;
        varying vec3 vLocalPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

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
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise3(p);
            p = p * 2.1 + vec3(9.2, 21.4, 5.7);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 p = normalize(vLocalPos);
          float lat = asin(clamp(p.y, -1.0, 1.0));
          float lon = atan(p.z, p.x);

          // Serene, silky glacial cyan-aquamarine methane atmosphere with subtle bright polar hood
          float n = fbm(vec3(cos(lon + uTime * 0.015) * cos(lat), p.y * 2.2, sin(lon + uTime * 0.015) * cos(lat)) * 3.6);
          float softBands = sin((lat + (n - 0.5) * 0.08) * 11.0) * 0.5 + 0.5;

          vec3 colDeepCyan = vec3(0.32, 0.72, 0.80);
          vec3 colAqua     = vec3(0.56, 0.88, 0.92);
          vec3 colPolarIce = vec3(0.76, 0.95, 0.97);

          vec3 albedo = mix(colDeepCyan, colAqua, smoothstep(0.18, 0.84, softBands));
          // Pale bright northern polar haze hood (classic JWST / Voyager Uranus feature!)
          float polarHood = smoothstep(0.45, 0.94, abs(p.y));
          albedo = mix(albedo, colPolarIce, polarHood * 0.58);
          albedo *= 0.94 + 0.12 * n;

          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          float NdotL = dot(N, L);

          float diffuse = smoothstep(-0.15, 0.95, NdotL);
          float sunlit = pow(max(0.0, NdotL), 0.84);
          float lightFactor = mix(diffuse, sunlit, 0.45);

          vec3 nightAmbient = albedo * vec3(0.016, 0.032, 0.044);
          vec3 col = albedo * lightFactor * 0.64 + nightAmbient;

          // Glacial aquamarine Fresnel scatter rim
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.4);
          float sunEdge = smoothstep(-0.26, 0.52, NdotL);
          col += vec3(0.44, 0.92, 0.98) * fresnel * (0.08 + sunEdge * 0.34);

          gl_FragColor = vec4(min(col, vec3(0.70)), 1.0);
        }
      `,
    });

    this.planetMesh = new THREE.Mesh(geo, mat);
    this.tiltGroup.add(this.planetMesh);
  }

  _buildAtmosphereShell() {
    const segs = this.quality === 'performance' ? 40 : 56;
    const geo = new THREE.SphereGeometry(this.radius * 1.055, segs, Math.floor(segs * 0.75));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSunDir: { value: this.sunDir.clone() } },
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
        uniform vec3 uSunDir;
        varying vec3 vWN;
        varying vec3 vWP;
        void main() {
          vec3 N = normalize(vWN);
          vec3 V = normalize(cameraPosition - vWP);
          float rim = clamp(dot(-N, V), 0.0, 1.0);
          float halo = pow(rim, 2.6) * smoothstep(0.88, 0.14, rim);
          float sunSide = smoothstep(-0.28, 0.55, dot(N, normalize(uSunDir)));
          vec3 col = vec3(0.42, 0.90, 0.98);
          gl_FragColor = vec4(col, halo * (0.08 + sunSide * 0.36));
        }
      `,
    });
    this.tiltGroup.add(new THREE.Mesh(geo, mat));
  }

  /**
   * 13 Razor-Thin Vertical Rings (modeled after JWST near-infrared observation of Uranus's Epsilon & Zeta rings!)
   */
  _buildVerticalRings() {
    const geo = new THREE.RingGeometry(this.ringInner, this.ringOuter, 140, 2);
    geo.rotateX(-Math.PI / 2);

    this.ringUniforms = {
      uLocalSunDir: { value: this.localSunDir.clone() },
      uPlanetRadius: { value: this.radius },
      uRingInner: { value: this.ringInner },
      uRingOuter: { value: this.ringOuter },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.ringUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uLocalSunDir;
        uniform float uPlanetRadius;
        uniform float uRingInner;
        uniform float uRingOuter;
        varying vec3 vLocalPos;

        void main() {
          float r = length(vLocalPos.xz);
          float t = clamp((r - uRingInner) / (uRingOuter - uRingInner), 0.0, 1.0);

          // Delicate dark dusty rings + razor-bright icy Epsilon ring near outer rim!
          float epsilonRing = exp(-pow((t - 0.88) * 34.0, 2.0)) * 0.85;
          float deltaRing   = exp(-pow((t - 0.66) * 48.0, 2.0)) * 0.42;
          float gammaRing   = exp(-pow((t - 0.54) * 52.0, 2.0)) * 0.36;
          float innerDust   = exp(-pow((t - 0.24) * 14.0, 2.0)) * 0.20 + exp(-pow((t - 0.41) * 44.0, 2.0)) * 0.28;

          float density = epsilonRing + deltaRing + gammaRing + innerDust;
          if (density < 0.015) discard;

          // Analytical planetary umbra shadow cutting cleanly across the vertical rings!
          float bProj = dot(vLocalPos, uLocalSunDir);
          float shadow = 1.0;
          if (bProj < 0.0) {
            float d = length(vLocalPos - uLocalSunDir * bProj);
            shadow = smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.05, d);
          }

          vec3 col = mix(vec3(0.45, 0.76, 0.86), vec3(0.80, 0.96, 1.0), smoothstep(0.65, 0.92, t));
          gl_FragColor = vec4(col * (0.12 + shadow * 0.68), clamp(density * 0.72, 0.0, 0.78));
        }
      `,
    });

    this.ringMesh = new THREE.Mesh(geo, mat);
    this.tiltGroup.add(this.ringMesh);
  }

  /**
   * Shimmering drifting cryogenic ice crystals floating across Uranus's -224°C frost halo.
   */
  _buildCryoFrostParticles() {
    const count = this.quality === 'performance' ? 280 : 480;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = this.radius * (1.16 + Math.pow(Math.random(), 0.85) * 1.5);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      sizes[i] = 2.0 + Math.random() * 4.5;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.frostUniforms = {
      uTime: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.frostUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float ang = uTime * 0.03;
          float c = cos(ang);
          float s = sin(ang);
          p.xz = mat2(c, -s, s, c) * p.xz;
          vAlpha = 0.22 + 0.28 * sin(uTime * 2.1 + aPhase * 4.0);
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * (58.0 / max(8.0, -mvPos.z)), 1.2, 11.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float g = exp(-d * d * 20.0);
          gl_FragColor = vec4(0.68, 0.95, 1.0, g * vAlpha);
        }
      `,
    });

    this.frostPoints = new THREE.Points(geo, mat);
    this.frostPoints.frustumCulled = false;
    this.group.add(this.frostPoints);
  }

  update(dt, elapsed) {
    this.planetUniforms.uTime.value = elapsed;
    this.frostUniforms.uTime.value = elapsed;
    this.planetMesh.rotation.y = elapsed * 0.025;
  }

  evaluatePhysics(shipPos) {
    const toPlanet = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toPlanet.length());
    const altitude = Math.max(0, dist - this.radius);

    const result = {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < this.radius * 3.2,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      criticalLimitSec: 2.4,
      criticalFatalCause: '天王星 -224℃ 极寒深度冻裂 · 星舰核心彻底停摆解体',
      criticalLabel: '极寒脆裂倒计时',
      cryoIntensity: 0,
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
      const dir = toPlanet.clone().divideScalar(dist);
      const edgeFade = THREE.MathUtils.smoothstep(this.gravityRange - dist, 0, this.radius * 0.85);
      const accelMag = Math.min(40, (this.gravityStrength / (dist * dist)) * edgeFade);
      result.forceVector.copy(dir).multiplyScalar(accelMag);
      result.gravityG = accelMag / 9.8;
    }

    if (dist <= this.surfaceKillRadius) {
      result.instantFatalCause = '坠入天王星超临界冰幔大气 · 船体瞬间冰封粉碎';
      result.warningLevel = 2;
      result.warningText = '冰幔大气坠毁 · CRYO IMPACT';
      return result;
    }

    // Authentic -224°C Cryogenic Freeze Field!
    if (dist < this.cryoFieldRadius) {
      const cryoNorm = THREE.MathUtils.clamp(
        (this.cryoFieldRadius - dist) / (this.cryoFieldRadius - this.surfaceKillRadius),
        0,
        1
      );
      result.cryoIntensity = cryoNorm;

      if (dist < this.cryoCriticalRadius) {
        const depth = THREE.MathUtils.clamp(
          (this.cryoCriticalRadius - dist) / (this.cryoCriticalRadius - this.surfaceKillRadius),
          0,
          1
        );
        result.inCriticalZone = true;
        result.hazardDepth = depth;
        result.continuousDps = 22 + depth * 52;
        result.warningLevel = 2;
        result.warningText = '❄ 极寒深度冻结告警 · CRYOGENIC FREEZE (-224℃)';
        result.warningSub = '引擎推力严重受冻衰减！长按 SHIFT 聚变加力融冰突围！';
      } else {
        result.warningLevel = 1;
        result.warningText = '❄ 天王星极寒星域 · CRYO ZONE';
        result.warningSub = '船体正在迅速降温结霜，按住 SHIFT 可激发重核聚变热能除霜';
      }
    }

    return result;
  }
}

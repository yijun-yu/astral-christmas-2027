import * as THREE from 'three';

/**
 * Cinema-grade Procedural Neptune System (Batch 2):
 * - Deep velvety royal cobalt-sapphire ice giant with supersonic white methane cirrus streaks
 * - Brooding Great Dark Spot anticyclone edged with bright companion ice clouds
 * - Swirling 2100 km/h supersonic storm wind particles & sparkling high-pressure micro-diamond motes
 * - Retrograde inclined moon Triton (海卫一)
 * - Real supersonic crosswind force vector that physically buffets & pushes the Ark sideways!
 */
export class NeptuneSystem {
  constructor(sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize(), quality = 'cinematic') {
    this.id = 'neptune';
    this.name = '海王星 · NEPTUNE';
    this.subtitle = '深蓝冰巨星 · 2100 km/h 超音速风暴';
    this.waypointColor = '#5b9dff';

    this.radius = 74;
    // Deep cobalt jewel shimmering straight beyond the Jupiter-Saturn-Uranus corridor!
    this.position = new THREE.Vector3(-36, -110, -960);
    this.surfaceKillRadius = this.radius * 1.04;
    this.stormCriticalRadius = this.radius * 1.5;
    this.stormOuterRadius = this.radius * 2.55;
    this.gravityRange = this.radius * 4.0;
    this.gravityStrength = 235000;

    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.tritonWorldPos = new THREE.Vector3();

    this._buildPlanetBody();
    this._buildAtmosphereShell();
    this._buildSupersonicStormHalo();
    this._buildTriton();
  }

  _buildPlanetBody() {
    const segs = this.quality === 'performance' ? 56 : 84;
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
          float a = 0.52;
          for (int i = 0; i < 4; i++) {
            v += a * noise3(p);
            p = p * 2.08 + vec3(11.3, 27.9, 15.1);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 p = normalize(vLocalPos);
          float lat = asin(clamp(p.y, -1.0, 1.0));
          float lon = atan(p.z, p.x);

          // Violent supersonic zonal jet winds racing across Neptune!
          float jet = sin(lat * 10.0) * 0.35;
          float driftLon = lon + uTime * (0.045 + jet * 0.032);
          vec3 flow = vec3(cos(driftLon) * cos(lat), p.y * 2.6, sin(driftLon) * cos(lat));

          float n1 = fbm(flow * 3.8);
          float n2 = fbm(flow * 9.2 + vec3(n1 * 2.0, 0.0, -n1 * 1.5));
          float bandLat = lat + (n1 - 0.5) * 0.14;

          vec3 colAbyssCobalt = vec3(0.08, 0.21, 0.58);
          vec3 colRoyalBlue   = vec3(0.15, 0.37, 0.80);
          vec3 colAzureBand   = vec3(0.24, 0.54, 0.90);
          vec3 colCirrus      = vec3(0.82, 0.92, 1.0);

          float b1 = sin(bandLat * 14.0) * 0.5 + 0.5;
          vec3 albedo = mix(colAbyssCobalt, colRoyalBlue, smoothstep(0.18, 0.82, b1));
          albedo = mix(albedo, colAzureBand, smoothstep(0.55, 0.92, n1) * 0.55);

          // High-altitude supersonic white methane cirrus streaks!
          float cirrusStreak = smoothstep(0.70, 0.88, n2) * smoothstep(0.38, 0.78, sin(bandLat * 24.0 + n1 * 4.0) * 0.5 + 0.5);
          albedo = mix(albedo, colCirrus, cirrusStreak * 0.72);

          // Great Dark Spot (iconic brooding indigo storm + bright companion clouds on sunlit front face!)
          float gdsLat = -0.32;
          float gdsLon = 1.18 - uTime * 0.014;
          float dLon = atan(sin(lon - gdsLon), cos(lon - gdsLon));
          float dLat = lat - gdsLat;
          vec2 gdsUV = vec2(dLon * 2.7, dLat * 5.2);
          float gdsDist = length(gdsUV);
          if (gdsDist < 1.35) {
            float core = 1.0 - smoothstep(0.0, 0.92, gdsDist);
            float companionCloud = smoothstep(0.55, 0.95, gdsDist) * (1.0 - smoothstep(0.95, 1.28, gdsDist)) * smoothstep(-0.1, 0.4, dLat);
            albedo = mix(albedo, vec3(0.03, 0.08, 0.28), core * 0.88);
            albedo = mix(albedo, colCirrus, companionCloud * 0.68);
          }

          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          float NdotL = dot(N, L);

          float diffuse = smoothstep(-0.14, 0.95, NdotL);
          float sunlit = pow(max(0.0, NdotL), 0.84);
          float lightFactor = mix(diffuse, sunlit, 0.48);

          vec3 nightAmbient = albedo * vec3(0.02, 0.03, 0.06);
          vec3 col = albedo * lightFactor * 0.68 + nightAmbient;

          // Electric sapphire atmospheric limb scatter
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.3);
          float sunEdge = smoothstep(-0.24, 0.55, NdotL);
          col += vec3(0.28, 0.62, 1.0) * fresnel * (0.09 + sunEdge * 0.42);

          gl_FragColor = vec4(min(col, vec3(0.72)), 1.0);
        }
      `,
    });

    this.planetMesh = new THREE.Mesh(geo, mat);
    this.planetMesh.rotation.z = THREE.MathUtils.degToRad(28.3);
    this.group.add(this.planetMesh);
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
          float halo = pow(rim, 2.5) * smoothstep(0.88, 0.14, rim);
          float sunSide = smoothstep(-0.26, 0.55, dot(N, normalize(uSunDir)));
          vec3 col = vec3(0.24, 0.58, 1.0);
          gl_FragColor = vec4(col, halo * (0.09 + sunSide * 0.40));
        }
      `,
    });
    this.group.add(new THREE.Mesh(geo, mat));
  }

  /**
   * Swirling supersonic sapphire wind ribbons & glittering micro-diamond storm particles!
   */
  _buildSupersonicStormHalo() {
    const count = this.quality === 'performance' ? 320 : 560;
    const seeds = new Float32Array(count * 3); // radius, angle, y
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const isDiamond = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = this.radius * (1.12 + Math.pow(Math.random(), 0.78) * 1.4);
      const a = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * this.radius * 2.2;
      seeds[i * 3] = r;
      seeds[i * 3 + 1] = a;
      seeds[i * 3 + 2] = y;
      sizes[i] = 2.0 + Math.random() * 4.4;
      isDiamond[i] = Math.random() > 0.76 ? 1.0 : 0.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aDiamond', new THREE.BufferAttribute(isDiamond, 1));

    this.stormUniforms = { uTime: { value: 0 } };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.stormUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        attribute float aSize;
        attribute float aDiamond;
        uniform float uTime;
        varying float vDiamond;
        varying float vAlpha;
        void main() {
          vDiamond = aDiamond;
          float speed = 0.28 + (160.0 / max(80.0, aSeed.x)) * 0.22;
          float ang = aSeed.y + uTime * speed;
          vec3 p = vec3(cos(ang) * aSeed.x, aSeed.z + sin(uTime * 1.4 + aSeed.y * 3.0) * 4.5, sin(ang) * aSeed.x);
          vAlpha = aDiamond > 0.5 ? (0.45 + 0.5 * sin(uTime * 7.0 + aSeed.y * 12.0)) : 0.34;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * (62.0 / max(8.0, -mvPos.z)), 1.2, 12.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vDiamond;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float g = exp(-d * d * 24.0);
          vec3 col = vDiamond > 0.5 ? vec3(0.88, 0.96, 1.0) : vec3(0.28, 0.65, 1.0);
          gl_FragColor = vec4(col, g * vAlpha);
        }
      `,
    });

    this.stormPoints = new THREE.Points(geo, mat);
    this.stormPoints.frustumCulled = false;
    this.group.add(this.stormPoints);
  }

  _buildTriton() {
    this.tritonRadius = 8.4;
    this.tritonOrbitR = this.radius * 2.7;
    const geo = new THREE.SphereGeometry(this.tritonRadius, 28, 20);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSunDir: { value: this.sunDir.clone() } },
      vertexShader: /* glsl */ `
        varying vec3 vLocal;
        varying vec3 vWN;
        void main() {
          vLocal = normalize(position);
          vWN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        varying vec3 vLocal;
        varying vec3 vWN;
        void main() {
          float cantaloupe = sin(vLocal.x * 16.0 + vLocal.y * 12.0) * cos(vLocal.z * 14.0);
          vec3 alb = mix(vec3(0.76, 0.72, 0.78), vec3(0.62, 0.76, 0.88), smoothstep(-0.4, 0.5, cantaloupe));
          float ndl = smoothstep(-0.12, 0.94, dot(normalize(vWN), normalize(uSunDir)));
          gl_FragColor = vec4(alb * (0.02 + ndl * 0.64), 1.0);
        }
      `,
    });
    this.tritonMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.tritonMesh);
  }

  update(dt, elapsed) {
    this.planetUniforms.uTime.value = elapsed;
    this.stormUniforms.uTime.value = elapsed;
    this.planetMesh.rotation.y = elapsed * 0.032;

    // Retrograde steep inclined orbit for Triton!
    const a = 1.9 - elapsed * 0.017;
    const lx = Math.cos(a) * this.tritonOrbitR;
    const lz = Math.sin(a) * this.tritonOrbitR;
    const ly = Math.sin(a) * this.tritonOrbitR * 0.42;
    this.tritonMesh.position.set(lx, ly, lz);
    this.tritonWorldPos.set(this.position.x + lx, this.position.y + ly, this.position.z + lz);
  }

  evaluatePhysics(shipPos, shipVel, shipRadius = 3.6) {
    const toPlanet = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toPlanet.length());
    const altitude = Math.max(0, dist - this.radius);

    const result = {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < this.radius * 3.3,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      criticalLimitSec: 2.2,
      criticalFatalCause: '海王星 2100 km/h 超音速飓风与高压钻石雹 · 船体失控解体',
      criticalLabel: '飓风撕裂倒计时',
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

    const dir = toPlanet.clone().divideScalar(dist);

    if (dist < this.gravityRange) {
      const edgeFade = THREE.MathUtils.smoothstep(this.gravityRange - dist, 0, this.radius * 0.9);
      const accelMag = Math.min(44, (this.gravityStrength / (dist * dist)) * edgeFade);
      result.forceVector.copy(dir).multiplyScalar(accelMag);
      result.gravityG = accelMag / 9.8;
    }

    if (dist <= this.surfaceKillRadius) {
      result.instantFatalCause = '坠入海王星超高压冰海大气 · 星舰瞬间化为尘埃';
      result.warningLevel = 2;
      result.warningText = '高压大气坠毁 · NEPTUNE CRUSH';
      return result;
    }

    // Check Triton collision
    if (shipPos.distanceTo(this.tritonWorldPos) < this.tritonRadius + shipRadius) {
      const knock = new THREE.Vector3().subVectors(shipPos, this.tritonWorldPos).normalize();
      result.collisionHit = {
        cause: '高速撞击逆行卫星 海卫一 (Triton) · 船体粉碎解体',
        damage: 135,
        knockback: knock.multiplyScalar(46),
        fatalInRealism: true,
      };
      return result;
    }

    // Authentic 2100 km/h Supersonic Crosswind Force Vector!
    if (dist < this.stormOuterRadius) {
      const stormNorm = THREE.MathUtils.clamp(
        (this.stormOuterRadius - dist) / (this.stormOuterRadius - this.surfaceKillRadius),
        0,
        1
      );
      result.windIntensity = stormNorm;

      // Swirling tangential crosswind perpendicular to radial vector + vertical turbulent gusts
      const tangent = new THREE.Vector3(-dir.z, 0.18 * Math.sin(this.planetUniforms.uTime.value * 2.5), dir.x).normalize();
      const windMag = (24 + stormNorm * 72) * (0.8 + 0.35 * Math.sin(this.planetUniforms.uTime.value * 4.2));
      result.forceVector.addScaledVector(tangent, windMag);

      // Outer storm riding with wind grants Storm-Surfing Slingshot boost!
      if (dist >= this.stormCriticalRadius && shipVel.length() > 45) {
        const velDir = shipVel.clone().normalize();
        if (velDir.dot(tangent) > 0.55) {
          result.inSlingshotZone = true;
        }
      }

      if (dist < this.stormCriticalRadius) {
        const depth = THREE.MathUtils.clamp(
          (this.stormCriticalRadius - dist) / (this.stormCriticalRadius - this.surfaceKillRadius),
          0,
          1
        );
        result.inCriticalZone = true;
        result.hazardDepth = depth;
        result.continuousDps = 26 + depth * 60;
        result.warningLevel = 2;
        result.warningText = '⚡ 2100 km/h 超音速飓风告警 · SUPERSONIC STORM';
        result.warningSub = '强劲侧风与高压钻石冰雹正在撕扯舰体！逆风压舵按 SHIFT 冲出风暴眼！';
      } else {
        result.warningLevel = 1;
        result.warningText = '⚡ 海王星超音速风暴外围 · CROSSWIND ZONE';
        result.warningSub = '侧风正在推动航线偏移，顺风切线冲刺可借势加速！';
      }
    }

    return result;
  }
}

import * as THREE from 'three';

/**
 * Reusable Cinema Holographic Orbital Landing Beacon + Class Starlight Flag Monument!
 * Mounted on any solid landable planet/station (Earth, Mars Outpost, Rogue Cryo World, Voyager).
 * Local +Y of beaconGroup points straight out along `surfaceNormal` into space.
 */
export function createLandingBeaconRig({
  surfaceRadius,
  normalDir,
  colorHex = 0x56f5d2,
  beamHeight = 56,
  padRadius = 9.5,
}) {
  const normal = normalDir.clone().normalize();
  const rigGroup = new THREE.Group();
  rigGroup.position.copy(normal).multiplyScalar(surfaceRadius + 0.45);
  rigGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

  // 1) Glowing Holographic Surface Landing Pad
  const padGeo = new THREE.RingGeometry(padRadius * 0.42, padRadius, 48);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const padRing = new THREE.Mesh(padGeo, padMat);
  rigGroup.add(padRing);

  const innerPadGeo = new THREE.CircleGeometry(padRadius * 0.4, 32);
  innerPadGeo.rotateX(-Math.PI / 2);
  const innerPadMat = new THREE.MeshBasicMaterial({
    color: 0xd8be78,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerPad = new THREE.Mesh(innerPadGeo, innerPadMat);
  rigGroup.add(innerPad);

  // 2) Tall Translucent Orbital Approach Corridor Beam (animated scan rings flowing toward surface!)
  const beamUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(colorHex) },
    uPlanted: { value: 0 },
  };
  const beamGeo = new THREE.CylinderGeometry(padRadius * 0.62, padRadius * 0.96, beamHeight, 28, 1, true);
  beamGeo.translate(0, beamHeight * 0.5, 0);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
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
      uniform vec3 uColor;
      uniform float uPlanted;
      varying vec2 vUv;
      void main() {
        float fadeTop = smoothstep(1.0, 0.14, vUv.y);
        float fadeBot = smoothstep(0.0, 0.08, vUv.y);
        float scan = sin(vUv.y * 28.0 + uTime * 3.8) * 0.5 + 0.5;
        float chevron = smoothstep(0.72, 0.98, scan);
        vec3 baseCol = mix(uColor, vec3(0.88, 0.76, 0.42), uPlanted * 0.65);
        float alpha = (0.045 + chevron * 0.135) * fadeTop * fadeBot;
        gl_FragColor = vec4(baseCol, alpha);
      }
    `,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  rigGroup.add(beamMesh);

  // 3) 3 Hovering Approach Guide Rings guiding the ship smoothly down the corridor
  const guideRings = [];
  for (let i = 0; i < 3; i++) {
    const r = padRadius * (1.05 + i * 0.34);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.16, 8, 40),
      new THREE.MeshBasicMaterial({
        color: i === 1 ? 0xdcc278 : colorHex,
        transparent: true,
        opacity: 0.34 - i * 0.07,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 10 + i * 16;
    rigGroup.add(ring);
    guideRings.push(ring);
  }

  // 4) Class Starlight Flag Monument (illuminates & unfurls proudly after landing!)
  const flagGroup = new THREE.Group();
  flagGroup.position.set(padRadius * 0.72, 0, padRadius * 0.28);
  flagGroup.visible = false;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 11.5, 10),
    new THREE.MeshBasicMaterial({ color: 0xd8b86a })
  );
  pole.position.y = 5.75;
  flagGroup.add(pole);

  const starTop = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1, 0),
    new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
    })
  );
  starTop.position.y = 12.1;
  flagGroup.add(starTop);

  const bannerUniforms = { uTime: { value: 0 } };
  const bannerGeo = new THREE.PlaneGeometry(6.8, 3.8, 12, 4);
  bannerGeo.translate(3.4, 9.2, 0);
  const bannerMat = new THREE.ShaderMaterial({
    uniforms: bannerUniforms,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(uv.x * 7.5 - uTime * 3.8) * 0.42 * uv.x;
        p.y += cos(uv.x * 5.0 - uTime * 2.6) * 0.16 * uv.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        float stripe = smoothstep(0.42, 0.5, abs(vUv.y - 0.5));
        vec3 cGold = vec3(0.88, 0.72, 0.28);
        vec3 cCyan = vec3(0.26, 0.72, 0.86);
        vec3 col = mix(cCyan, cGold, smoothstep(0.15, 0.85, vUv.x) * 0.65 + stripe * 0.55);
        float border = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
        gl_FragColor = vec4(col, (0.76 + stripe * 0.16) * border);
      }
    `,
  });
  const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
  flagGroup.add(bannerMesh);
  rigGroup.add(flagGroup);

  return {
    group: rigGroup,
    normal,
    padRing,
    guideRings,
    flagGroup,
    starTop,
    beamUniforms,
    bannerUniforms,
    planted: false,
    plantedCaptain: '',
    update(dt, elapsed) {
      beamUniforms.uTime.value = elapsed;
      bannerUniforms.uTime.value = elapsed;
      padRing.rotation.z = elapsed * 0.35;
      guideRings.forEach((ring, i) => {
        ring.rotation.z = elapsed * (0.45 - i * 0.12) * (i % 2 === 0 ? 1 : -1);
        const pulse = 1.0 + Math.sin(elapsed * 2.4 - i * 1.1) * 0.06;
        ring.scale.set(pulse, pulse, 1);
      });
      if (flagGroup.visible) {
        starTop.rotation.y = elapsed * 1.4;
      }
    },
    setDockedMode(isDocked = false) {
      beamMesh.visible = !isDocked;
      guideRings.forEach((r) => {
        r.visible = !isDocked;
      });
      padMat.opacity = isDocked ? 0.36 : 0.48;
      innerPadMat.opacity = isDocked ? 0.14 : 0.2;
    },
    plantFlag(captainName = '') {
      this.planted = true;
      this.plantedCaptain = captainName || '香农舰长';
      flagGroup.visible = true;
      beamUniforms.uPlanted.value = 1.0;
    },
    resetFlag() {
      this.planted = false;
      this.plantedCaptain = '';
      flagGroup.visible = false;
      beamUniforms.uPlanted.value = 0.0;
      this.setDockedMode(false);
    },
  };
}

/**
 * 1) HOMEWORLD EARTH & LUNA (地球母星 · 2027 发射母港)
 * Positioned right behind the launch coordinates so the Christmas Tree Ark departs straight from Earth orbit!
 * Features:
 * - Procedural sapphire oceans with sun specular glints + FBM emerald/ochre continents + polar ice caps
 * - Warm golden city nightlights shining across the dark nightside!
 * - Swirling dynamic white cloud layer + calibrated Rayleigh blue atmospheric limb halo
 * - 2027 Orbital Launch Ring (星港发射环) + Orbiting cratered Luna (月球)
 * - Landable Orbital Port!
 */
export class EarthHomeworldSystem {
  constructor(sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize(), quality = 'cinematic') {
    this.id = 'earth_home';
    this.name = '地球母星 · EARTH';
    this.subtitle = '2027 启航母港 · 可低速着陆补给';
    this.waypointColor = '#5cd6ff';
    this.isLandable = true;

    this.radius = 56;
    this.position = new THREE.Vector3(0, -48, 210);
    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.earthUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: this.sunDir.clone() },
    };
    this.cloudUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: this.sunDir.clone() },
    };

    this._buildEarthBody();
    this._buildCloudLayer();
    this._buildAtmosphereHalo();
    this._buildOrbitalLaunchRing();
    this._buildLuna();

    // Landing pad positioned on the sunlit upper-north hemisphere facing straight toward the Ark's launch zone!
    this.landingNormal = new THREE.Vector3(0.14, 0.84, -0.52).normalize();
    this.beacon = createLandingBeaconRig({
      surfaceRadius: this.radius,
      normalDir: this.landingNormal,
      colorHex: 0x56f5d2,
      beamHeight: 58,
      padRadius: 9.8,
    });
    this.group.add(this.beacon.group);
    this._worldPadPos = new THREE.Vector3();
  }

  _buildEarthBody() {
    const segs = this.quality === 'performance' ? 56 : 84;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.earthUniforms,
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
          for (int i = 0; i < 5; i++) {
            v += a * noise3(p);
            p = p * 2.08 + vec3(13.7, 7.1, 19.3);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 p = vLocal;
          float warp = fbm(p * 2.4 + vec3(2.1, -1.4, 0.8));
          float continent = fbm(p * 3.1 + vec3(warp * 1.45));
          float lat = abs(p.y);

          float landMask = smoothstep(0.49, 0.535, continent);
          float iceMask = smoothstep(0.78, 0.91, lat + (continent - 0.5) * 0.16);

          // Rich sapphire ocean vs emerald/desert continents vs crisp polar snowcaps
          vec3 deepOcean = vec3(0.03, 0.13, 0.34);
          vec3 shallowOcean = vec3(0.06, 0.29, 0.50);
          vec3 oceanCol = mix(deepOcean, shallowOcean, smoothstep(0.32, 0.49, continent));

          float biome = fbm(p * 6.5 + vec3(5.2));
          vec3 forestCol = vec3(0.11, 0.31, 0.16);
          vec3 savannaCol = vec3(0.38, 0.34, 0.20);
          vec3 mountainCol = vec3(0.32, 0.28, 0.25);
          vec3 landCol = mix(forestCol, savannaCol, smoothstep(0.42, 0.72, biome));
          landCol = mix(landCol, mountainCol, smoothstep(0.66, 0.84, continent));

          vec3 albedo = mix(oceanCol, landCol, landMask);
          albedo = mix(albedo, vec3(0.66, 0.70, 0.74), iceMask);

          vec3 N = normalize(vWN);
          vec3 L = normalize(uSunDir);
          vec3 V = normalize(cameraPosition - vWP);
          float ndlRaw = dot(N, L);
          float ndl = smoothstep(-0.14, 0.86, ndlRaw);

          // Ocean sun specular glint (non-blooming crisp sheen)
          vec3 H = normalize(L + V);
          float spec = pow(max(0.0, dot(N, H)), 38.0) * (1.0 - landMask) * (1.0 - iceMask) * smoothstep(0.0, 0.3, ndlRaw);

          // Warm golden city nightlights on dark continents!
          float nightMask = smoothstep(0.08, -0.26, ndlRaw);
          float cityNoise = noise3(p * 34.0) * noise3(p * 15.0 + vec3(3.7));
          float cities = smoothstep(0.36, 0.56, cityNoise) * landMask * (1.0 - iceMask) * nightMask;

          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.1);
          vec3 atmoRim = vec3(0.24, 0.62, 1.0) * fresnel * (0.18 + 0.45 * ndl);

          vec3 col = albedo * (0.04 + ndl * 0.68) + vec3(0.42, 0.54, 0.68) * spec * 0.45;
          col += vec3(1.0, 0.74, 0.34) * cities * 0.72 + atmoRim;
          gl_FragColor = vec4(min(col, vec3(0.73)), 1.0);
        }
      `,
    });
    this.earthMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.earthMesh);
  }

  _buildCloudLayer() {
    const segs = this.quality === 'performance' ? 40 : 64;
    const geo = new THREE.SphereGeometry(this.radius * 1.018, segs, Math.floor(segs * 0.75));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.cloudUniforms,
      transparent: true,
      depthWrite: false,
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
        uniform float uTime;
        uniform vec3 uSunDir;
        varying vec3 vLocal;
        varying vec3 vWN;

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
            p = p * 2.15 + vec3(9.2, 4.1, 11.7);
            a *= 0.48;
          }
          return v;
        }
        void main() {
          vec3 p = vLocal;
          float swirl = fbm(p * 3.4 + vec3(uTime * 0.008, 0.0, 0.0));
          float c = fbm(p * 4.8 + vec3(swirl * 1.6, 0.0, -uTime * 0.006));
          float alpha = smoothstep(0.51, 0.78, c) * 0.56;
          float ndl = smoothstep(-0.18, 0.75, dot(normalize(vWN), normalize(uSunDir)));
          vec3 col = vec3(0.68, 0.74, 0.80) * (0.06 + ndl * 0.88);
          gl_FragColor = vec4(col, alpha * (0.18 + 0.82 * ndl));
        }
      `,
    });
    this.cloudMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.cloudMesh);
  }

  _buildAtmosphereHalo() {
    const geo = new THREE.SphereGeometry(this.radius * 1.11, 48, 36);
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
          vec3 V = normalize(cameraPosition - vWP);
          vec3 N = normalize(vWN);
          float rim = pow(clamp(1.0 + dot(N, V), 0.0, 1.0), 3.6);
          float sunSide = smoothstep(-0.28, 0.68, dot(-N, normalize(uSunDir)));
          vec3 col = mix(vec3(0.14, 0.48, 0.98), vec3(0.45, 0.84, 1.0), rim);
          gl_FragColor = vec4(col, rim * (0.14 + 0.56 * sunSide));
        }
      `,
    });
    this.group.add(new THREE.Mesh(geo, mat));
  }

  _buildOrbitalLaunchRing() {
    // Sleek 2027 Orbital Launch Ring encircling Earth — home port of the Wandering Christmas Tree Ark!
    this.orbitalRing = new THREE.Group();
    this.orbitalRing.rotation.set(0.32, 0.25, -0.22);

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(this.radius * 1.44, 0.55, 10, 96),
      new THREE.MeshBasicMaterial({
        color: 0x62dcff,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ringMesh.rotation.x = Math.PI / 2;
    this.orbitalRing.add(ringMesh);

    const accentRing = new THREE.Mesh(
      new THREE.TorusGeometry(this.radius * 1.48, 0.22, 8, 96),
      new THREE.MeshBasicMaterial({
        color: 0xffe296,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    accentRing.rotation.x = Math.PI / 2;
    this.orbitalRing.add(accentRing);

    this.group.add(this.orbitalRing);
  }

  _buildLuna() {
    this.lunaOrbitRadius = 152;
    this.lunaRadius = 12.5;
    const geo = new THREE.SphereGeometry(this.lunaRadius, 32, 24);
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
        void main() {
          float maria = noise3(vLocal * 3.8);
          float craters = noise3(vLocal * 13.5);
          vec3 col = mix(vec3(0.32, 0.33, 0.36), vec3(0.62, 0.62, 0.64), smoothstep(0.35, 0.72, maria * 0.65 + craters * 0.35));
          float ndl = smoothstep(-0.1, 0.85, dot(normalize(vWN), normalize(uSunDir)));
          gl_FragColor = vec4(col * (0.06 + ndl * 0.66), 1.0);
        }
      `,
    });
    this.lunaMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.lunaMesh);
  }

  getLandingSite() {
    this._worldPadPos.copy(this.position).addScaledVector(this.landingNormal, this.radius + 0.5);
    return {
      siteId: this.id,
      siteName: '地球母星 · 2027 轨道发射港',
      subtitle: '家园泊岸补给 · 护盾全满 / 真实模式 +1 层量子护盾',
      worldPos: this._worldPadPos.clone(),
      surfaceNormal: this.landingNormal.clone(),
      approachRadius: 68,
      surfaceRadius: this.radius,
      overviewDist: 215,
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
    this.earthUniforms.uTime.value = elapsed;
    this.cloudUniforms.uTime.value = elapsed;
    this.earthMesh.rotation.y = elapsed * 0.014;
    this.cloudMesh.rotation.y = elapsed * 0.019;
    this.orbitalRing.rotation.y = elapsed * 0.05;

    const a = 0.85 + elapsed * 0.032;
    this.lunaMesh.position.set(Math.cos(a) * this.lunaOrbitRadius, 24 * Math.sin(a * 0.7), Math.sin(a) * this.lunaOrbitRadius);
    this.lunaMesh.rotation.y = -a;
    this.beacon.update(dt, elapsed);
  }

  evaluatePhysics(shipPos, shipVel, shipRadius = 3.6, isSafeLanding = false) {
    const toEarth = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1, toEarth.length());
    const forceVector = new THREE.Vector3();
    if (dist < 280 && !isSafeLanding) {
      forceVector.copy(toEarth).divideScalar(dist).multiplyScalar(Math.min(28, 120000 / (dist * dist)));
    }
    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude: Math.max(0, dist - this.radius),
      discoveryEligible: dist < 210,
      forceVector,
      gravityG: forceVector.length() / 9.8,
      inCriticalZone: false,
      hazardDepth: 0,
      cryoIntensity: 0,
      heatIntensity: 0,
      windIntensity: 0,
      inSlingshotZone: false,
      instantFatalCause:
        !isSafeLanding && dist <= this.radius * 1.035 ? '超速坠入地球大气层 · 未按规程减速着陆导致舰体烧毁' : null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: 0,
      warningText: '',
      warningSub: '',
    };
  }
}

/**
 * 2) MARS RED-SAND OUTPOST (火星赤砂前哨 · 首个前沿可着陆固态行星)
 * Positioned cleanly on the port-forward transit route toward Jupiter (~690u from spawn)!
 */
export class MarsOutpostSystem {
  constructor(sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize(), quality = 'cinematic') {
    this.id = 'mars_outpost';
    this.name = '火星前哨 · MARS';
    this.subtitle = '固态赤砂行星 · 奥林匹斯山可着陆补给站';
    this.waypointColor = '#ff7b54';
    this.isLandable = true;

    this.radius = 44;
    this.position = new THREE.Vector3(-460, -45, -520);
    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.marsUniforms = { uSunDir: { value: this.sunDir.clone() } };
    this._buildMarsBody();
    this._buildAtmosphereHalo();
    this._buildPhobos();

    // Landing pad faces forward-starboard toward incoming ships from Earth!
    this.landingNormal = new THREE.Vector3(0.55, 0.65, 0.52).normalize();
    this.beacon = createLandingBeaconRig({
      surfaceRadius: this.radius,
      normalDir: this.landingNormal,
      colorHex: 0x5cf2d6,
      beamHeight: 54,
      padRadius: 9.0,
    });
    this.group.add(this.beacon.group);
    this._worldPadPos = new THREE.Vector3();
  }

  _buildMarsBody() {
    const segs = this.quality === 'performance' ? 48 : 72;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.marsUniforms,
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
          for (int i = 0; i < 5; i++) {
            v += a * noise3(p);
            p = p * 2.1 + vec3(11.3, 5.7, 17.9);
            a *= 0.48;
          }
          return v;
        }
        void main() {
          float n1 = fbm(vLocal * 3.8);
          float n2 = fbm(vLocal * 9.5 + vec3(n1 * 1.4));
          float lat = abs(vLocal.y);
          float iceCap = smoothstep(0.84, 0.94, lat + (n1 - 0.5) * 0.12);

          vec3 rustLight = vec3(0.68, 0.34, 0.20);
          vec3 rustMid = vec3(0.52, 0.22, 0.13);
          vec3 basaltDark = vec3(0.24, 0.14, 0.11);
          vec3 albedo = mix(basaltDark, rustMid, smoothstep(0.28, 0.58, n1));
          albedo = mix(albedo, rustLight, smoothstep(0.55, 0.85, n2));
          albedo = mix(albedo, vec3(0.70, 0.68, 0.66), iceCap);

          vec3 N = normalize(vWN);
          vec3 V = normalize(cameraPosition - vWP);
          float ndl = smoothstep(-0.14, 0.88, dot(N, normalize(uSunDir)));
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);
          vec3 col = albedo * (0.05 + ndl * 0.68) + vec3(0.86, 0.44, 0.26) * fresnel * (0.14 + 0.32 * ndl);
          gl_FragColor = vec4(min(col, vec3(0.72)), 1.0);
        }
      `,
    });
    this.marsMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.marsMesh);
  }

  _buildAtmosphereHalo() {
    const geo = new THREE.SphereGeometry(this.radius * 1.09, 40, 28);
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
          vec3 V = normalize(cameraPosition - vWP);
          vec3 N = normalize(vWN);
          float rim = pow(clamp(1.0 + dot(N, V), 0.0, 1.0), 3.4);
          float sunSide = smoothstep(-0.24, 0.68, dot(-N, normalize(uSunDir)));
          gl_FragColor = vec4(vec3(0.95, 0.48, 0.28), rim * (0.10 + 0.44 * sunSide));
        }
      `,
    });
    this.group.add(new THREE.Mesh(geo, mat));
  }

  _buildPhobos() {
    const geo = new THREE.IcosahedronGeometry(5.2, 1);
    geo.scale(1.25, 0.85, 0.95);
    this.phobos = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x8f7464, roughness: 0.92, metalness: 0.08 })
    );
    this.group.add(this.phobos);
  }

  getLandingSite() {
    this._worldPadPos.copy(this.position).addScaledVector(this.landingNormal, this.radius + 0.5);
    return {
      siteId: this.id,
      siteName: '火星赤砂前哨 · 奥林匹斯着陆坪',
      subtitle: '前沿补给基地 · 护盾全满 / 真实模式 +1 层量子护盾',
      worldPos: this._worldPadPos.clone(),
      surfaceNormal: this.landingNormal.clone(),
      approachRadius: 64,
      surfaceRadius: this.radius,
      overviewDist: 164,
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
    this.marsMesh.rotation.y = elapsed * 0.016;
    const a = elapsed * 0.085;
    this.phobos.position.set(Math.cos(a) * 86, Math.sin(a * 0.6) * 14, Math.sin(a) * 86);
    this.phobos.rotation.y = elapsed * 0.4;
    this.beacon.update(dt, elapsed);
  }

  evaluatePhysics(shipPos, shipVel, shipRadius = 3.6, isSafeLanding = false) {
    const toMars = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1, toMars.length());
    const forceVector = new THREE.Vector3();
    if (dist < 230 && !isSafeLanding) {
      forceVector.copy(toMars).divideScalar(dist).multiplyScalar(Math.min(24, 92000 / (dist * dist)));
    }
    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude: Math.max(0, dist - this.radius),
      discoveryEligible: dist < 195,
      forceVector,
      gravityG: forceVector.length() / 9.8,
      inCriticalZone: false,
      hazardDepth: 0,
      cryoIntensity: 0,
      heatIntensity: 0,
      windIntensity: 0,
      inSlingshotZone: false,
      instantFatalCause:
        !isSafeLanding && dist <= this.radius * 1.04 ? '超速撞击火星赤砂岩壳 · 未按规程减速导致坠毁解体' : null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: 0,
      warningText: '',
      warningSub: '',
    };
  }
}

/**
 * 3) VOYAGER 1 · GOLDEN RECORD DEEP-SPACE MONUMENT (反方向深空隐藏彩蛋!)
 * Hidden far behind Earth in reverse +Z deep space (190, 130, 3450)!
 * Rewards adventurous classmates who turn 180° around at launch with a monumental etched Golden Record
 * radiating warm harmonic sound rings — fully dockable for a legendary Aegis Shield + Easter Egg celebration!
 */
export class VoyagerMonumentSystem {
  constructor(quality = 'cinematic') {
    this.id = 'voyager_easter_egg';
    this.name = '旅行者金唱片 · VOYAGER';
    this.subtitle = '深空反方向隐藏彩蛋 · 人类星际遗珍（可停靠）';
    this.waypointColor = '#ffd966';
    this.isLandable = true;
    this.isEasterEgg = true;

    this.radius = 28;
    this.position = new THREE.Vector3(190, 130, 3450);
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.discUniforms = { uTime: { value: 0 } };
    this._buildGoldenRecordMonument();

    this.landingNormal = new THREE.Vector3(0, 1, 0);
    this.beacon = createLandingBeaconRig({
      surfaceRadius: 14,
      normalDir: this.landingNormal,
      colorHex: 0xffd966,
      beamHeight: 54,
      padRadius: 10.5,
    });
    this.group.add(this.beacon.group);
    this._worldPadPos = new THREE.Vector3();
  }

  _buildGoldenRecordMonument() {
    // Colossal etched Golden Record Vinyl Disc hovering horizontally as a deep-space sanctuary platform!
    const discGeo = new THREE.CylinderGeometry(28, 28, 2.2, 64);
    const discMat = new THREE.ShaderMaterial({
      uniforms: this.discUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vPos;
        void main() {
          float r = length(vPos.xz) / 28.0;
          float ang = atan(vPos.z, vPos.x);
          // Fine concentric golden vinyl grooves + pulsar star-map radial ticks!
          float grooves = sin(r * 165.0) * 0.5 + 0.5;
          float sheen = pow(0.5 + 0.5 * sin(ang * 2.0 - uTime * 0.9), 3.0);
          float ticks = smoothstep(0.92, 0.99, sin(ang * 14.0)) * smoothstep(0.28, 0.72, r) * (1.0 - smoothstep(0.75, 0.82, r));
          float labelRing = smoothstep(0.26, 0.24, r);

          vec3 goldBase = mix(vec3(0.58, 0.42, 0.12), vec3(0.92, 0.74, 0.30), grooves * 0.55 + sheen * 0.45);
          vec3 col = mix(goldBase, vec3(0.85, 0.68, 0.28), labelRing);
          col += vec3(0.55, 0.92, 1.0) * ticks * 0.45;
          gl_FragColor = vec4(min(col, vec3(0.88)), 1.0);
        }
      `,
    });
    this.discMesh = new THREE.Mesh(discGeo, discMat);
    this.group.add(this.discMesh);

    // Voyager High-Gain Dish & Magnetometer Boom mounted beneath the record!
    const dish = new THREE.Mesh(
      new THREE.ConeGeometry(16, 7.5, 32, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xe6edf5,
        roughness: 0.4,
        metalness: 0.65,
        side: THREE.DoubleSide,
      })
    );
    dish.position.y = -7.5;
    this.group.add(dish);

    // Radiating golden harmonic sound-wave rings pulsing gently into the void!
    this.pulseRings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(36 + i * 14, 0.42, 8, 64),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0x70ecff : 0xffdf7a,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI / 2;
      this.group.add(ring);
      this.pulseRings.push(ring);
    }
  }

  getLandingSite() {
    this._worldPadPos.copy(this.position).add(new THREE.Vector3(0, 3.0, 0));
    return {
      siteId: this.id,
      siteName: '旅行者 1 号 · 2027 黄金唱片纪念碑',
      subtitle: '隐藏深空彩蛋 · 获赠全满护盾 + 真实模式量子护盾 + 超载祝福',
      worldPos: this._worldPadPos.clone(),
      surfaceNormal: this.landingNormal.clone(),
      approachRadius: 72,
      surfaceRadius: 16,
      overviewDist: 120,
      safeSpeedKmS: 960,
      isEasterEgg: true,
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
    this.discUniforms.uTime.value = elapsed;
    this.discMesh.rotation.y = elapsed * 0.18;
    this.pulseRings.forEach((ring, i) => {
      const phase = (elapsed * 0.28 + i * 0.333) % 1.0;
      const scale = 0.85 + phase * 1.45;
      ring.scale.set(scale, scale, 1);
      ring.material.opacity = Math.sin(phase * Math.PI) * 0.45;
    });
    this.beacon.update(dt, elapsed);
  }

  evaluatePhysics(shipPos) {
    const dist = Math.max(1, shipPos.distanceTo(this.position));
    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude: Math.max(0, dist - this.radius),
      discoveryEligible: dist < 240,
      forceVector: new THREE.Vector3(),
      gravityG: 0.05,
      inCriticalZone: false,
      hazardDepth: 0,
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
  }
}

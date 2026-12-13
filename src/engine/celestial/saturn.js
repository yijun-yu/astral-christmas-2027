import * as THREE from 'three';

/**
 * Cinema-grade Procedural Saturn System (Batch 2):
 * - Warm champagne-gold & butterscotch banded gas giant with North Polar Hexagon vortex
 * - Analytical Ring Shadow cast onto Saturn's cloud bands + Analytical Planet Shadow cast across the Ice Rings!
 * - Multi-band translucent ice ring shader (C-Ring, B-Ring, Cassini Division, A-Ring, Encke Gap)
 * - Single-Draw-Call 3D Instanced Ice Chunks swirling in the A/B ring lanes (with navigable Cassini Division corridor!)
 * - Hazy golden-amber Titan moon + Newtonian gravity, slingshot assist & ice-ring collision hazard
 */
export class SaturnSystem {
  constructor(sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize(), quality = 'cinematic') {
    this.id = 'saturn';
    this.name = '土星 · SATURN';
    this.subtitle = '宏伟冰晶星环 · 卡西尼环缝穿越';
    this.waypointColor = '#f5d282';

    this.radius = 106;
    this.ringInner = 132;
    this.ringOuter = 256;
    this.cassiniInner = 186;
    this.cassiniOuter = 202;

    // Realistic wide outer-solar orbital separation on the far port-forward quadrant!
    this.position = new THREE.Vector3(-1550, 180, -1750);
    this.surfaceKillRadius = this.radius * 1.04;
    this.gravityRange = this.radius * 4.2;
    this.gravityStrength = 340000;

    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    // Classic iconic 26.7° Cassini axial tilt oriented so the ring plane displays gloriously!
    this.tiltGroup = new THREE.Group();
    this.tiltGroup.rotation.set(THREE.MathUtils.degToRad(24), THREE.MathUtils.degToRad(-14), THREE.MathUtils.degToRad(19));
    this.group.add(this.tiltGroup);

    // Precompute local-space sun direction inside the tilted ring frame for fast analytical shadows!
    this.tiltGroup.updateMatrixWorld(true);
    this.invTiltQuat = this.tiltGroup.quaternion.clone().invert();
    this.localSunDir = this.sunDir.clone().applyQuaternion(this.invTiltQuat).normalize();

    this.iceChunks = [];
    this.titanWorldPos = new THREE.Vector3();

    this._buildPlanetBody();
    this._buildAtmosphereShell();
    this._buildIceRings();
    this._build3DIceChunks();
    this._buildTitan();
  }

  _buildPlanetBody() {
    const segs = this.quality === 'performance' ? 60 : 88;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));

    this.planetUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: this.sunDir.clone() },
      uLocalSunDir: { value: this.localSunDir.clone() },
      uRingInner: { value: this.ringInner / this.radius },
      uRingOuter: { value: this.ringOuter / this.radius },
      uCassiniInner: { value: this.cassiniInner / this.radius },
      uCassiniOuter: { value: this.cassiniOuter / this.radius },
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
        uniform vec3 uLocalSunDir;
        uniform float uRingInner;
        uniform float uRingOuter;
        uniform float uCassiniInner;
        uniform float uCassiniOuter;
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
            p = p * 2.05 + vec3(19.3, 11.7, 23.1);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 p = normalize(vLocalPos);
          float lat = asin(clamp(p.y, -1.0, 1.0));
          float lon = atan(p.z, p.x);

          // Silky laminar Saturnian jet streams (smoother than Jupiter, subtle warm haze)
          float driftLon = lon + uTime * (0.012 + sin(lat * 9.0) * 0.008);
          vec3 flow = vec3(cos(driftLon) * cos(lat), p.y * 2.8, sin(driftLon) * cos(lat));
          float n1 = fbm(flow * 3.2);
          float n2 = fbm(flow * 7.4 + vec3(n1 * 1.4));

          float bandLat = lat + (n1 - 0.5) * 0.06 + (n2 - 0.5) * 0.024;

          vec3 colChampagne = vec3(0.92, 0.84, 0.66);
          vec3 colButter    = vec3(0.82, 0.69, 0.48);
          vec3 colTawny     = vec3(0.67, 0.54, 0.37);
          vec3 colIvory     = vec3(0.96, 0.91, 0.78);
          vec3 colPolarHex  = vec3(0.38, 0.49, 0.54);

          float b1 = sin(bandLat * 18.0) * 0.5 + 0.5;
          float b2 = cos(bandLat * 34.0 + 0.8) * 0.5 + 0.5;

          vec3 albedo = mix(colButter, colChampagne, smoothstep(0.2, 0.82, b1));
          albedo = mix(albedo, colTawny, smoothstep(0.55, 0.92, b2) * 0.48);
          albedo = mix(albedo, colIvory, exp(-pow(bandLat * 4.2, 2.0)) * 0.52);

          // Authentic Cassini North Polar Hexagon jet stream!
          if (p.y > 0.74) {
            float hexDist = length(p.xz) * (1.0 + 0.095 * cos(6.0 * (lon + uTime * 0.03)));
            float hexMask = smoothstep(0.66, 0.36, hexDist) * smoothstep(0.74, 0.88, p.y);
            albedo = mix(albedo, colPolarHex, hexMask * 0.72);
          } else if (p.y < -0.76) {
            albedo = mix(albedo, colPolarHex * 0.9, smoothstep(-0.76, -0.95, p.y) * 0.55);
          }

          albedo *= 0.92 + 0.16 * n2;

          // ===== ANALYTICAL RING SHADOW CAST ONTO SATURN'S CLOUD TOPS =====
          float ringShadow = 1.0;
          if (abs(uLocalSunDir.y) > 0.001) {
            float tHit = -p.y / uLocalSunDir.y;
            if (tHit > 0.0) {
              vec3 hitPos = p + uLocalSunDir * tHit;
              float r = length(hitPos.xz);
              if (r >= uRingInner && r <= uRingOuter) {
                // Clear sunlight passes cleanly through the Cassini Division!
                float inCassini = smoothstep(uCassiniInner, uCassiniInner + 0.04, r) *
                                  (1.0 - smoothstep(uCassiniOuter - 0.04, uCassiniOuter, r));
                float density = mix(0.68, 0.08, inCassini);
                // C-ring (inner) is more translucent than dense B-ring
                density *= smoothstep(uRingInner, uRingInner + 0.22, r) * 0.65 + 0.35;
                float fineStripes = 0.82 + 0.18 * sin(r * 75.0);
                ringShadow = 1.0 - density * fineStripes * 0.76;
              }
            }
          }

          // ===== TRUE CINEMA LIGHTING (Calibrated below bloom threshold!) =====
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          float NdotL = dot(N, L);

          float diffuse = smoothstep(-0.14, 0.96, NdotL);
          float sunlit = pow(max(0.0, NdotL), 0.85);
          float lightFactor = mix(diffuse, sunlit, 0.5) * ringShadow;

          float term = exp(-pow((NdotL + 0.02) * 6.0, 2.0));
          vec3 twilight = vec3(0.65, 0.38, 0.16) * term * 0.18 * ringShadow;
          vec3 nightAmbient = albedo * vec3(0.014, 0.018, 0.032);

          vec3 col = albedo * lightFactor * 0.65 + twilight + nightAmbient;

          // Soft golden-amber atmospheric Rayleigh rim
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.8);
          float sunEdge = smoothstep(-0.22, 0.55, NdotL);
          col += vec3(0.86, 0.72, 0.44) * fresnel * sunEdge * 0.32;

          gl_FragColor = vec4(min(col, vec3(0.70)), 1.0);
        }
      `,
    });

    this.planetMesh = new THREE.Mesh(geo, mat);
    this.tiltGroup.add(this.planetMesh);
  }

  _buildAtmosphereShell() {
    const segs = this.quality === 'performance' ? 44 : 64;
    const geo = new THREE.SphereGeometry(this.radius * 1.042, segs, Math.floor(segs * 0.75));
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
          float halo = pow(rim, 2.8) * smoothstep(0.88, 0.14, rim);
          float sunSide = smoothstep(-0.26, 0.55, dot(N, normalize(uSunDir)));
          vec3 col = mix(vec3(0.88, 0.72, 0.44), vec3(0.62, 0.78, 0.94), smoothstep(0.2, 0.8, rim));
          gl_FragColor = vec4(col, halo * (0.06 + sunSide * 0.32));
        }
      `,
    });
    this.tiltGroup.add(new THREE.Mesh(geo, mat));
  }

  _buildIceRings() {
    const geo = new THREE.RingGeometry(this.ringInner, this.ringOuter, 160, 4);
    geo.rotateX(-Math.PI / 2);

    this.ringUniforms = {
      uTime: { value: 0 },
      uLocalSunDir: { value: this.localSunDir.clone() },
      uSunDir: { value: this.sunDir.clone() },
      uPlanetRadius: { value: this.radius },
      uRingInner: { value: this.ringInner },
      uRingOuter: { value: this.ringOuter },
      uCassiniInner: { value: this.cassiniInner },
      uCassiniOuter: { value: this.cassiniOuter },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.ringUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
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
        uniform vec3 uLocalSunDir;
        uniform vec3 uSunDir;
        uniform float uPlanetRadius;
        uniform float uRingInner;
        uniform float uRingOuter;
        uniform float uCassiniInner;
        uniform float uCassiniOuter;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;

        void main() {
          float r = length(vLocalPos.xz);
          float t = clamp((r - uRingInner) / (uRingOuter - uRingInner), 0.0, 1.0);
          float ang = atan(vLocalPos.z, vLocalPos.x);

          // Multi-frequency fine concentric icy ringlets
          float r1 = sin(r * 1.45) * 0.5 + 0.5;
          float r2 = sin(r * 4.3 + 1.1) * 0.5 + 0.5;
          float r3 = sin(r * 11.5 - 0.6) * 0.5 + 0.5;
          float shimmer = 0.92 + 0.08 * sin(ang * 24.0 + r * 0.35 - uTime * 0.35);

          // Ring zones: C-Ring (0..0.18), dense B-Ring (0.18..0.44), Cassini Division, A-Ring (0.56..0.97), Encke Gap
          float cRing = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.16, 0.21, t));
          float bRing = smoothstep(0.17, 0.22, t) * (1.0 - smoothstep(0.42, 0.45, t));
          float aRing = smoothstep(0.55, 0.58, t) * (1.0 - smoothstep(0.95, 1.0, t));

          // Crisp dark Cassini Division!
          float cassiniGap = smoothstep(uCassiniInner - 2.0, uCassiniInner + 2.5, r) *
                             (1.0 - smoothstep(uCassiniOuter - 2.5, uCassiniOuter + 2.0, r));
          // Thin Encke Gap inside outer A-ring
          float enckeGap = exp(-pow((t - 0.84) * 58.0, 2.0));

          float density = cRing * (0.24 + 0.14 * r2)
                        + bRing * (0.68 + 0.22 * r1 + 0.10 * r3)
                        + aRing * (0.48 + 0.18 * r2 + 0.08 * r3);
          density *= (1.0 - cassiniGap * 0.95) * (1.0 - enckeGap * 0.85);
          if (density < 0.015) discard;

          vec3 colC = vec3(0.56, 0.54, 0.58);
          vec3 colB = vec3(0.86, 0.77, 0.60);
          vec3 colA = vec3(0.76, 0.71, 0.63);
          vec3 ringCol = mix(colC, colB, smoothstep(0.14, 0.24, t));
          ringCol = mix(ringCol, colA, smoothstep(0.48, 0.62, t));
          ringCol *= (0.82 + 0.24 * r2) * shimmer;

          // ===== ANALYTICAL SPHERICAL PLANET SHADOW CAST ACROSS THE RINGS =====
          // Ray from ring point vLocalPos along uLocalSunDir against Saturn sphere (center 0, radius uPlanetRadius)
          float bProj = dot(vLocalPos, uLocalSunDir);
          float shadow = 1.0;
          if (bProj < 0.0) {
            vec3 closest = vLocalPos - uLocalSunDir * bProj;
            float d = length(closest);
            // Soft penumbra right along Saturn's spherical umbra edge!
            shadow = smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.045, d);
          }

          // Subtle forward-scattering glow when looking across the rings toward the Sun
          vec3 V = normalize(cameraPosition - vWorldPos);
          float forwardScatter = pow(max(0.0, dot(-V, normalize(uSunDir))), 3.5) * 0.24;

          vec3 lit = ringCol * (0.035 + shadow * (0.64 + forwardScatter));
          gl_FragColor = vec4(min(lit, vec3(0.72)), clamp(density * 0.9, 0.0, 0.92));
        }
      `,
    });

    this.ringMesh = new THREE.Mesh(geo, mat);
    this.tiltGroup.add(this.ringMesh);
  }

  /**
   * 3D Instanced crystalline ice chunks swirling inside Saturn's A & B rings!
   * Intentionally keeps the Cassini Division open so skilled pilots can thread the gap!
   */
  _build3DIceChunks() {
    const count = this.quality === 'performance' ? 200 : 340;
    const baseGeo = new THREE.IcosahedronGeometry(1, 0);
    const pos = baseGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = 0.72 + 0.45 * Math.sin(v.x * 5.2 + v.y * 4.1) * Math.cos(v.z * 6.3);
      v.multiplyScalar(n);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    baseGeo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xd6e4f2,
      roughness: 0.42,
      metalness: 0.14,
    });

    this.iceMesh = new THREE.InstancedMesh(baseGeo, mat, count);
    this.iceMesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    this._dummy = dummy;
    this._tempVec = new THREE.Vector3();
    this.iceChunks = [];

    for (let i = 0; i < count; i++) {
      // Spawn inside B-Ring (142..183) or A-Ring (205..250) — leaving Cassini Division (186..202) navigable!
      const inBRing = Math.random() < 0.56;
      const orbitR = inBRing
        ? 142 + Math.random() * 41
        : 205 + Math.random() * 45;
      const angle = Math.random() * Math.PI * 2;
      const yOffset = (Math.random() - 0.5) * 11.5;
      const scale = 1.4 + Math.pow(Math.random(), 2.1) * 4.2;
      const orbitSpeed = (0.015 + Math.random() * 0.016) * (180 / orbitR);

      const entry = {
        orbitR,
        angle,
        yOffset,
        scale,
        orbitSpeed,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        spinX: (Math.random() - 0.5) * 1.1,
        spinY: (Math.random() - 0.5) * 1.1,
        worldPos: new THREE.Vector3(),
      };
      this.iceChunks.push(entry);

      dummy.position.set(Math.cos(angle) * orbitR, yOffset, Math.sin(angle) * orbitR);
      dummy.rotation.set(entry.rotX, entry.rotY, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      this.iceMesh.setMatrixAt(i, dummy.matrix);
    }

    this.iceMesh.instanceMatrix.needsUpdate = true;
    this.tiltGroup.add(this.iceMesh);
  }

  _buildTitan() {
    this.titanRadius = 11.5;
    this.titanOrbitR = 305;
    this.titanGroup = new THREE.Group();
    this.tiltGroup.add(this.titanGroup);

    const coreGeo = new THREE.SphereGeometry(this.titanRadius, 32, 24);
    const coreMat = new THREE.ShaderMaterial({
      uniforms: { uSunDir: { value: this.sunDir.clone() } },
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
          float ndl = smoothstep(-0.15, 0.92, dot(N, normalize(uSunDir)));
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.8);
          vec3 col = vec3(0.82, 0.56, 0.24) * (0.025 + ndl * 0.62)
                   + vec3(0.92, 0.62, 0.22) * fresnel * smoothstep(-0.2, 0.5, dot(N, normalize(uSunDir))) * 0.36;
          gl_FragColor = vec4(min(col, vec3(0.70)), 1.0);
        }
      `,
    });
    this.titanGroup.add(new THREE.Mesh(coreGeo, coreMat));
  }

  update(dt, elapsed) {
    this.planetUniforms.uTime.value = elapsed;
    this.ringUniforms.uTime.value = elapsed;
    this.planetMesh.rotation.y = elapsed * 0.02;

    // Update Titan orbit
    const tAng = 0.72 + elapsed * 0.011;
    this.titanGroup.position.set(Math.cos(tAng) * this.titanOrbitR, 6, Math.sin(tAng) * this.titanOrbitR);
    this.titanGroup.getWorldPosition(this.titanWorldPos);

    // Update 3D ice chunks inside tilted ring plane
    this.tiltGroup.updateMatrixWorld();
    const tiltMat = this.tiltGroup.matrixWorld;

    for (let i = 0; i < this.iceChunks.length; i++) {
      const c = this.iceChunks[i];
      c.angle += c.orbitSpeed * dt;
      c.rotX += c.spinX * dt;
      c.rotY += c.spinY * dt;

      const lx = Math.cos(c.angle) * c.orbitR;
      const lz = Math.sin(c.angle) * c.orbitR;
      this._dummy.position.set(lx, c.yOffset, lz);
      this._dummy.rotation.set(c.rotX, c.rotY, 0);
      this._dummy.scale.setScalar(c.scale);
      this._dummy.updateMatrix();
      this.iceMesh.setMatrixAt(i, this._dummy.matrix);

      c.worldPos.set(lx, c.yOffset, lz).applyMatrix4(tiltMat);
    }
    this.iceMesh.instanceMatrix.needsUpdate = true;
  }

  evaluatePhysics(shipPos, shipVel, shipRadius = 3.6) {
    const toPlanet = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toPlanet.length());
    const altitude = Math.max(0, dist - this.radius);

    // Transform ship position into Saturn's tilted ring frame to test ring-plane proximity!
    const localShip = shipPos.clone().sub(this.position).applyQuaternion(this.invTiltQuat);
    const radialDist = Math.hypot(localShip.x, localShip.z);
    const inRingThickness = Math.abs(localShip.y) < 12.5;
    const inCassiniCorridor = inRingThickness && radialDist >= this.cassiniInner && radialDist <= this.cassiniOuter;
    const inDenseIceRing =
      inRingThickness &&
      radialDist >= this.ringInner + 4 &&
      radialDist <= this.ringOuter - 2 &&
      !inCassiniCorridor;

    const result = {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < this.radius * 3.1,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      criticalLimitSec: 2.0,
      criticalFatalCause: '',
      criticalLabel: '',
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

    // 1) Newtonian Gravity Well
    if (dist < this.gravityRange) {
      const dir = toPlanet.clone().divideScalar(dist);
      const edgeFade = THREE.MathUtils.smoothstep(this.gravityRange - dist, 0, this.radius * 0.9);
      const accelMag = Math.min(54, (this.gravityStrength / (dist * dist)) * edgeFade);
      result.forceVector.copy(dir).multiplyScalar(accelMag);
      result.gravityG = accelMag / 9.8;

      // Threading the Cassini Division at high speed grants a glorious Ring-Run Slingshot!
      if (inCassiniCorridor && shipVel.length() > 38) {
        result.inSlingshotZone = true;
      }
    }

    // 2) Atmospheric Crush
    if (dist <= this.surfaceKillRadius) {
      result.instantFatalCause = '坠入土星深层气态大气 · 船体在高压风暴中解体';
      result.warningLevel = 2;
      result.warningText = '大气层坠毁 · ATMOSPHERIC CRUSH';
      return result;
    }

    // 3) Ring navigation guidance banners
    if (inCassiniCorridor) {
      result.warningLevel = 1;
      result.warningText = '✦ 卡西尼安全环缝 · CASSINI DIVISION';
      result.warningSub = '成功切入环缝安全通道！保持航向高速穿行！';
    } else if (inDenseIceRing) {
      result.warningLevel = 1;
      result.warningText = '⚠ 冰晶星环碎石流 · DENSE ICE RING';
      result.warningSub = '正在穿越土星密集冰环！小心翻滚冰岩，或向卡西尼环缝拉升！';
      result.hazardDepth = 0.25;
    }

    // 4) Collision check against Titan
    if (shipPos.distanceTo(this.titanWorldPos) < this.titanRadius + shipRadius) {
      const knock = new THREE.Vector3().subVectors(shipPos, this.titanWorldPos).normalize();
      result.collisionHit = {
        cause: '高速撞击土卫六（泰坦）浓密甲烷大气层 · 船体解体',
        damage: 140,
        knockback: knock.multiplyScalar(48),
        fatalInRealism: true,
      };
      return result;
    }

    // 5) Collision check against 3D Ring Ice Chunks (only run inner loop when near the ring plane!)
    if (Math.abs(localShip.y) < 24 && radialDist > this.ringInner - 15 && radialDist < this.ringOuter + 15) {
      for (let i = 0; i < this.iceChunks.length; i++) {
        const c = this.iceChunks[i];
        const hitR = c.scale * 0.92 + shipRadius;
        if (shipPos.distanceToSquared(c.worldPos) < hitR * hitR) {
          const knock = new THREE.Vector3().subVectors(shipPos, c.worldPos).normalize();
          result.collisionHit = {
            cause: '高速撞击土星冰环巨型冰岩 · 护盾当场粉碎',
            damage: 62 + Math.round(c.scale * 8),
            knockback: knock.multiplyScalar(44),
            fatalInRealism: true,
          };
          return result;
        }
      }
    }

    return result;
  }
}

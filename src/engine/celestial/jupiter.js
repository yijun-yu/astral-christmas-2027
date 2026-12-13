import * as THREE from 'three';

/**
 * Cinema-grade procedural Jupiter System:
 * - Multi-band zonal jet streams with differential shear & domain-warped FBM eddies
 * - Embedded Great Red Spot (anticyclonic vortex) + trailing wake
 * - True directional solar day/night terminator + Rayleigh/Mie atmospheric scattering shell
 * - Shimmering magnetic polar aurora curtains (visible even on the dark night side!)
 * - Galilean moons (Io & Europa) + InstancedMesh orbital debris boulders (single draw call)
 * - Authentic Newtonian gravity well, Gravity Slingshot assist, and Roche Limit tidal hazard
 */
export class JupiterSystem {
  constructor(sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize(), quality = 'cinematic') {
    this.id = 'jupiter';
    this.name = '木星 · JUPITER';
    this.subtitle = '气态巨行星 · 洛希极限引力弹弓';
    this.waypointColor = '#f2a96b';

    // Monumental cinema scale relative to the ~8-unit Wandering Christmas Tree Ark
    this.radius = 128;
    this.position = new THREE.Vector3(110, -20, -1050);

    // Physical boundaries (multipliers of Jupiter radius)
    this.surfaceKillRadius = this.radius * 1.035; // Cloud-top atmospheric crush
    this.rocheRadius = this.radius * 1.38; // Roche limit tidal shear zone (red alert)
    this.slingshotOuterRadius = this.radius * 2.15; // Optimal slingshot shell
    this.gravityRange = this.radius * 4.4; // Noticeable gravity influence well

    // Gravity constant tuned for thrilling, readable orbital bending & slingshots
    this.gravityStrength = 520000;

    this.sunDir = sunDir.clone().normalize();
    this.quality = quality;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.boulderData = [];
    this.moons = [];

    this._buildPlanetBody();
    this._buildAtmosphereShell();
    this._buildPolarAuroras();
    this._buildRocheWarningRing();
    this._buildGalileanMoons();
    this._buildOrbitalDebris();
  }

  _buildPlanetBody() {
    const segs = this.quality === 'performance' ? 64 : 96;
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
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSunDir;
        varying vec3 vLocalPos;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

        // Fast, artifact-free 3D value noise for gas-giant fluid turbulence
        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);

          float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
          float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
          float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
          float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
          float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
          float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
          float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
          float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

          float nx00 = mix(n000, n100, f.x);
          float nx10 = mix(n010, n110, f.x);
          float nx01 = mix(n001, n101, f.x);
          float nx11 = mix(n011, n111, f.x);

          float nxy0 = mix(nx00, nx10, f.y);
          float nxy1 = mix(nx01, nx11, f.y);
          return mix(nxy0, nxy1, f.z);
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float amp = 0.52;
          for (int i = 0; i < 4; i++) {
            v += amp * noise3(p);
            p = p * 2.07 + vec3(17.1, 31.7, 11.3);
            amp *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 p = normalize(vLocalPos);
          float lat = asin(clamp(p.y, -1.0, 1.0)); // [-pi/2, pi/2]
          float lon = atan(p.z, p.x);              // [-pi, pi]

          // Differential zonal jet winds: alternating prograde/retrograde bands
          float jetShear = sin(lat * 11.5) * 0.24 + cos(lat * 23.0) * 0.08;
          float driftLon = lon + uTime * (0.011 + jetShear * 0.018);

          // Sample seamless cylindrical-spherical coordinates for fluid warping
          vec3 flowCoord = vec3(cos(driftLon) * cos(lat), p.y * 2.35, sin(driftLon) * cos(lat));
          float warp1 = fbm(flowCoord * 3.8 + vec3(0.0, uTime * 0.01, 0.0));
          float warp2 = fbm(flowCoord * 8.6 + vec3(warp1 * 2.1, -warp1 * 1.4, warp1 * 1.7));

          // Distorted latitude creates authentic Kelvin-Helmholtz swirls along band edges
          float bandLat = lat + (warp1 - 0.5) * 0.16 + (warp2 - 0.5) * 0.065;

          // Classic Jovian atmospheric palette (NASA Juno / Cassini color science)
          vec3 colCream   = vec3(0.92, 0.85, 0.74); // Ammonia cloud zones
          vec3 colOchre   = vec3(0.76, 0.51, 0.34); // North/South equatorial belts
          vec3 colRust    = vec3(0.56, 0.29, 0.18); // Deep reddish cyclonic streaks
          vec3 colIvory   = vec3(0.97, 0.92, 0.83); // Bright equatorial zone
          vec3 colSlate   = vec3(0.36, 0.39, 0.47); // Polar haze & blue-grey festoons

          float b1 = sin(bandLat * 14.0) * 0.5 + 0.5;
          float b2 = sin(bandLat * 27.5 + 1.2) * 0.5 + 0.5;
          float b3 = cos(bandLat * 7.2) * 0.5 + 0.5;

          vec3 albedo = mix(colOchre, colCream, smoothstep(0.24, 0.78, b1));
          albedo = mix(albedo, colRust, smoothstep(0.62, 0.94, b2) * (1.0 - abs(p.y)) * 0.68);
          albedo = mix(albedo, colIvory, exp(-pow(bandLat * 4.8, 2.0)) * (0.55 + 0.35 * warp2));

          // Equatorial blue-grey festoon wisps
          float festoon = smoothstep(0.64, 0.86, warp2) * exp(-pow((bandLat - 0.14) * 7.5, 2.0));
          albedo = mix(albedo, colSlate, festoon * 0.42);

          // Polar cooling into dusty slate-blue cyclones
          float polarMask = smoothstep(0.66, 0.96, abs(p.y));
          albedo = mix(albedo, colSlate * (0.72 + 0.35 * warp1), polarMask * 0.82);

          // Fine turbulent marbling
          albedo *= 0.88 + 0.24 * warp2;

          // ===== GREAT RED SPOT (Anticyclonic Vortex positioned heroically on the sunlit approach hemisphere!) =====
          float grsLat = -0.34;
          float grsLon = 1.12 - uTime * 0.008;
          float dLon = atan(sin(lon - grsLon), cos(lon - grsLon));
          float dLat = lat - grsLat;
          // Elliptical storm coordinates (wider horizontally than vertically)
          vec2 grsUV = vec2(dLon * 2.45, dLat * 4.7);
          float grsDist = length(grsUV);

          if (grsDist < 1.38) {
            float angle = atan(grsUV.y, grsUV.x);
            float swirlAngle = angle + (1.38 - grsDist) * 5.2 - uTime * 0.25;
            float spiralTex = sin(swirlAngle * 3.0 + grsDist * 9.5) * 0.5 + 0.5;
            float vortexCore = 1.0 - smoothstep(0.0, 0.96, grsDist);
            float vortexRing = smoothstep(0.32, 0.72, grsDist) * (1.0 - smoothstep(0.72, 1.1, grsDist));

            vec3 grsCrimson = vec3(0.68, 0.19, 0.11);
            vec3 grsTerracotta = vec3(0.84, 0.38, 0.19);
            vec3 grsCol = mix(grsCrimson, grsTerracotta, spiralTex * 0.65 + warp2 * 0.35);

            // Collar of bright pale cloud wrapping the storm
            albedo = mix(albedo, colIvory, vortexRing * 0.56);
            albedo = mix(albedo, grsCol, smoothstep(0.05, 0.88, vortexCore) * 0.94);
          }

          // ===== TRUE CINEMA SPACE LIGHTING (Calibrated strictly below bloom threshold so cloud bands stay razor-crisp!) =====
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          float NdotL = dot(N, L);
          // Rich crisp terminator with realistic atmospheric wrap-around twilight
          float diffuse = smoothstep(-0.14, 0.96, NdotL);
          float sunlit = pow(max(0.0, NdotL), 0.88);
          float lightFactor = mix(diffuse, sunlit, 0.52);

          // Warm amber sunset scatter right across the day-night terminator
          float terminatorBand = exp(-pow((NdotL + 0.03) * 6.2, 2.0));
          vec3 twilightTint = vec3(0.62, 0.27, 0.10) * terminatorBand * 0.22;

          // Deep-space night side stays authentically ominous dark (subtle cosmic bounce so silhouette breathes)
          vec3 nightAmbient = albedo * vec3(0.011, 0.016, 0.030);
          // Keep peak sunlit albedo around ~0.64 so UnrealBloomPass never blows out the planetary bands!
          vec3 litColor = albedo * lightFactor * 0.66 + twilightTint + nightAmbient;

          // Restrained Rayleigh limb scatter on sunlit horizon edge
          float fresnel = pow(1.0 - max(0.0, dot(N, V)), 4.0);
          float sunEdgeMask = smoothstep(-0.22, 0.55, NdotL);
          vec3 limbScatter = mix(vec3(0.78, 0.48, 0.26), vec3(0.32, 0.56, 0.88), polarMask * 0.55);
          litColor += limbScatter * fresnel * sunEdgeMask * 0.32;

          // Soft filmic cap to preserve every cloud swirl on the bright limb
          litColor = min(litColor, vec3(0.72));

          gl_FragColor = vec4(litColor, 1.0);
        }
      `,
    });

    this.planetMesh = new THREE.Mesh(geo, mat);
    // Slight realistic 3.13° axial tilt
    this.planetMesh.rotation.z = THREE.MathUtils.degToRad(3.13);
    this.group.add(this.planetMesh);
  }

  _buildAtmosphereShell() {
    const segs = this.quality === 'performance' ? 48 : 72;
    const atmoGeo = new THREE.SphereGeometry(this.radius * 1.045, segs, Math.floor(segs * 0.75));
    this.atmoUniforms = {
      uSunDir: { value: this.sunDir.clone() },
    };

    const atmoMat = new THREE.ShaderMaterial({
      uniforms: this.atmoUniforms,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          // For BackSide sphere, dot(-N, V) is near 0 at outer limb and rises inward
          float rim = clamp(dot(-N, V), 0.0, 1.0);
          float halo = pow(rim, 2.8) * smoothstep(0.86, 0.14, rim);
          float sunSide = smoothstep(-0.26, 0.58, dot(N, normalize(uSunDir)));
          vec3 col = mix(vec3(0.82, 0.48, 0.22), vec3(0.42, 0.68, 0.96), smoothstep(0.15, 0.78, rim));
          float alpha = halo * (0.06 + sunSide * 0.34);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.atmosphereMesh = new THREE.Mesh(atmoGeo, atmoMat);
    this.group.add(this.atmosphereMesh);
  }

  _buildPolarAuroras() {
    this.auroraUniforms = {
      uTime: { value: 0 },
    };

    const auroraMat = new THREE.ShaderMaterial({
      uniforms: this.auroraUniforms,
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
          float angle = vUv.x * 6.2831853;
          float wave1 = sin(angle * 7.0 + uTime * 0.9) * 0.5 + 0.5;
          float wave2 = sin(angle * 15.0 - uTime * 1.4) * 0.5 + 0.5;
          float curtain = pow(1.0 - abs(vUv.y - 0.5) * 2.0, 1.7);
          float intensity = curtain * (0.28 + 0.72 * wave1 * wave2);
          vec3 col = mix(vec3(0.18, 0.62, 1.0), vec3(0.62, 0.32, 1.0), wave2 * 0.6);
          gl_FragColor = vec4(col, intensity * 0.45);
        }
      `,
    });

    // North & South magnetic polar aurora ovals
    [-1, 1].forEach((hemi) => {
      const cyl = new THREE.CylinderGeometry(this.radius * 0.28, this.radius * 0.34, this.radius * 0.085, 64, 1, true);
      const mesh = new THREE.Mesh(cyl, auroraMat);
      mesh.position.y = hemi * this.radius * 0.965;
      mesh.rotation.z = THREE.MathUtils.degToRad(3.13);
      this.group.add(mesh);
    });
  }

  /**
   * Subtle holographic diegetic Roche Limit boundary rings that fade into view ONLY as the ship nears danger!
   */
  _buildRocheWarningRing() {
    const ringGeo = new THREE.RingGeometry(this.rocheRadius - 0.9, this.rocheRadius + 0.9, 128);
    this.rocheRingMat = new THREE.MeshBasicMaterial({
      color: 0xff4d5e,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.rocheRing1 = new THREE.Mesh(ringGeo, this.rocheRingMat);
    this.rocheRing1.rotation.x = Math.PI / 2;
    this.group.add(this.rocheRing1);

    this.rocheRing2 = new THREE.Mesh(ringGeo, this.rocheRingMat);
    this.rocheRing2.rotation.y = Math.PI / 4;
    this.group.add(this.rocheRing2);
  }

  _buildGalileanMoons() {
    const moonConfigs = [
      {
        name: 'Io',
        isIcy: 0.0,
        radius: 9.2,
        orbitR: this.radius * 1.92,
        speed: 0.018,
        phase: 0.95,
        inclination: 0.06,
        colA: new THREE.Color(0xc9a44c),
        colB: new THREE.Color(0x6b3218),
      },
      {
        name: 'Europa',
        isIcy: 1.0,
        radius: 7.6,
        orbitR: this.radius * 2.55,
        speed: 0.012,
        phase: 2.35,
        inclination: -0.09,
        colA: new THREE.Color(0xb8cde0),
        colB: new THREE.Color(0x6e4b3a),
      },
    ];

    moonConfigs.forEach((cfg) => {
      const geo = new THREE.SphereGeometry(cfg.radius, 36, 28);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uSunDir: { value: this.sunDir.clone() },
          uColA: { value: cfg.colA },
          uColB: { value: cfg.colB },
          uIsIcy: { value: cfg.isIcy },
        },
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
          uniform vec3 uColA;
          uniform vec3 uColB;
          uniform float uIsIcy;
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
              p = p * 2.12 + vec3(13.7, 29.1, 7.3);
              a *= 0.48;
            }
            return v;
          }

          void main() {
            float n1 = fbm(vLocal * 4.2);
            float n2 = fbm(vLocal * 9.5 + vec3(n1 * 1.8));
            vec3 alb;
            vec3 emissive = vec3(0.0);

            if (uIsIcy > 0.5) {
              // Europa: smooth icy crust carved by dark reddish tectonic fracture lineae
              float ridge = abs(n2 - 0.5) * 2.0;
              float cracks = 1.0 - smoothstep(0.0, 0.16, ridge);
              alb = mix(uColA * (0.85 + 0.25 * n1), uColB, cracks * 0.72);
            } else {
              // Io: mottled sulfur plains, dark basalt volcanic calderas, tiny hot magma vents
              alb = mix(uColA, uColB, smoothstep(0.32, 0.72, n1 * 0.65 + n2 * 0.35));
              float caldera = smoothstep(0.74, 0.88, n2);
              alb = mix(alb, vec3(0.16, 0.11, 0.09), caldera * 0.85);
              float lava = smoothstep(0.84, 0.93, n2);
              emissive = vec3(0.95, 0.34, 0.08) * lava * 0.55;
            }

            float ndl = smoothstep(-0.12, 0.94, dot(normalize(vWN), normalize(uSunDir)));
            vec3 finalCol = alb * (0.018 + ndl * 0.68) + emissive;
            gl_FragColor = vec4(finalCol, 1.0);
          }
        `,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.group.add(mesh);
      this.moons.push({ ...cfg, mesh, worldPos: new THREE.Vector3() });
    });
  }

  /**
   * Single-Draw-Call InstancedMesh orbital boulders circling Jupiter's outer Roche zone.
   * Gives dramatic foreground depth and genuine kinetic collision hazards!
   */
  _buildOrbitalDebris() {
    const count = this.quality === 'performance' ? 90 : 150;
    const baseGeo = new THREE.IcosahedronGeometry(1, 1);
    const posAttr = baseGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i);
      const n = 0.78 + 0.38 * Math.sin(v.x * 4.3 + v.y * 5.7) * Math.cos(v.z * 4.9);
      v.multiplyScalar(n);
      posAttr.setXYZ(i, v.x, v.y, v.z);
    }
    baseGeo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0x8a7d72,
      roughness: 0.92,
      metalness: 0.08,
    });

    this.debrisMesh = new THREE.InstancedMesh(baseGeo, mat, count);
    this.debrisMesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    this.boulderData = [];

    for (let i = 0; i < count; i++) {
      // Spread in a majestic inclined debris belt between 1.30R and 2.35R
      const orbitR = this.radius * (1.3 + Math.random() * 1.05);
      const angle = Math.random() * Math.PI * 2;
      const yOffset = (Math.random() - 0.5) * 34;
      const scale = 1.6 + Math.pow(Math.random(), 2.2) * 5.2;
      const orbitSpeed = (0.016 + Math.random() * 0.018) * (Math.random() < 0.92 ? 1 : -1);

      const entry = {
        orbitR,
        angle,
        yOffset,
        scale,
        orbitSpeed,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        spinX: (Math.random() - 0.5) * 0.9,
        spinY: (Math.random() - 0.5) * 0.9,
        worldPos: new THREE.Vector3(),
      };
      this.boulderData.push(entry);

      const lx = Math.cos(angle) * orbitR;
      const lz = Math.sin(angle) * orbitR;
      dummy.position.set(lx, yOffset, lz);
      dummy.rotation.set(entry.rotX, entry.rotY, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, dummy.matrix);
      entry.worldPos.set(this.position.x + lx, this.position.y + yOffset, this.position.z + lz);
    }

    this.debrisMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.debrisMesh);
    this._dummy = dummy;
  }

  update(dt, elapsed, shipPos) {
    this.planetUniforms.uTime.value = elapsed;
    this.auroraUniforms.uTime.value = elapsed;
    // Slow monumental planetary rotation
    this.planetMesh.rotation.y = elapsed * 0.018;

    // Update Galilean moons
    for (let i = 0; i < this.moons.length; i++) {
      const m = this.moons[i];
      const a = m.phase + elapsed * m.speed;
      const lx = Math.cos(a) * m.orbitR;
      const lz = Math.sin(a) * m.orbitR;
      const ly = Math.sin(a * 1.0) * m.orbitR * m.inclination;
      m.mesh.position.set(lx, ly, lz);
      m.mesh.rotation.y = elapsed * 0.06;
      m.worldPos.set(this.position.x + lx, this.position.y + ly, this.position.z + lz);
    }

    // Update orbital boulders
    for (let i = 0; i < this.boulderData.length; i++) {
      const b = this.boulderData[i];
      b.angle += b.orbitSpeed * dt;
      b.rotX += b.spinX * dt;
      b.rotY += b.spinY * dt;

      const lx = Math.cos(b.angle) * b.orbitR;
      const lz = Math.sin(b.angle) * b.orbitR;
      this._dummy.position.set(lx, b.yOffset, lz);
      this._dummy.rotation.set(b.rotX, b.rotY, 0);
      this._dummy.scale.setScalar(b.scale);
      this._dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, this._dummy.matrix);
      b.worldPos.set(this.position.x + lx, this.position.y + b.yOffset, this.position.z + lz);
    }
    this.debrisMesh.instanceMatrix.needsUpdate = true;

    // Fade in holographic Roche Limit boundary rings only when the Ark approaches dangerously close
    if (shipPos) {
      const dist = shipPos.distanceTo(this.position);
      const proximity = THREE.MathUtils.clamp((this.rocheRadius * 1.48 - dist) / (this.rocheRadius * 0.55), 0, 1);
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 5.2);
      this.rocheRingMat.opacity = proximity * 0.32 * pulse;
      this.rocheRing1.rotation.z = elapsed * 0.08;
      this.rocheRing2.rotation.z = -elapsed * 0.06;
    }
  }

  /**
   * Evaluates authentic space physics & hazards acting on the Ark at `shipPos` with velocity `shipVel`.
   * Designed as a clean interface so Batch 2/3 planets & hazards plug straight into the same pipeline!
   */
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
      discoveryEligible: dist < this.radius * 2.75,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inGravityWell: dist < this.gravityRange,
      inRocheZone: dist < this.rocheRadius,
      inCriticalZone: dist < this.rocheRadius,
      hazardDepth: 0,
      rocheDepth: 0,
      criticalLimitSec: 1.8,
      criticalFatalCause: '深陷木星洛希极限 · 船体被极端潮汐引力撕裂解体',
      criticalLabel: '洛希解体倒计时',
      cryoIntensity: 0,
      windIntensity: 0,
      inSlingshotZone: false,
      slingshotBonus: 0,
      instantFatalCause: null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: 0,
      warningText: '',
      warningSub: '',
    };

    // 1) Newtonian Inverse-Square Gravity Well
    if (dist < this.gravityRange) {
      const dir = toPlanet.clone().divideScalar(dist);
      // Smooth fade at outer edge of gravity well so no sudden pop
      const edgeFade = THREE.MathUtils.smoothstep(this.gravityRange - dist, 0, this.radius * 0.9);
      const accelMag = Math.min(82, (this.gravityStrength / (dist * dist)) * edgeFade);
      result.forceVector.copy(dir).multiplyScalar(accelMag);
      result.gravityG = accelMag / 9.8;

      // 2) Authentic Gravity Slingshot detection: high tangential speed skimming outside Roche Limit!
      if (dist >= this.rocheRadius * 0.98 && dist <= this.slingshotOuterRadius) {
        const speed = shipVel.length();
        if (speed > 26) {
          const velDir = shipVel.clone().divideScalar(speed);
          const radialAlignment = Math.abs(velDir.dot(dir)); // 0 = pure tangential skim!
          if (radialAlignment < 0.52) {
            result.inSlingshotZone = true;
            result.slingshotBonus = (1.0 - radialAlignment / 0.52) * 0.45;
          }
        }
      }
    }

    // 3) Atmospheric Crush — catastrophic instant hull breach
    if (dist <= this.surfaceKillRadius) {
      result.instantFatalCause = '坠入木星高压大气层 · 船体被极端气压彻底碾碎';
      result.warningLevel = 2;
      result.warningText = '大气层失控坠毁 · ATMOSPHERIC CRUSH';
      return result;
    }

    // 4) Roche Limit Tidal Shear & Radiation Crisis
    if (dist < this.rocheRadius) {
      const depth = THREE.MathUtils.clamp(
        (this.rocheRadius - dist) / (this.rocheRadius - this.surfaceKillRadius),
        0,
        1
      );
      result.rocheDepth = depth;
      result.hazardDepth = depth;
      result.continuousDps = 26 + depth * 68;
      result.warningLevel = 2;
      result.warningText = '⚠ 洛希极限告警 · ROCHE LIMIT BREACH';
      result.warningSub = '木星强潮汐引力正在撕裂星舰！立即按 SHIFT 曲速拉升挣脱！';
    } else if (dist < this.rocheRadius * 1.24) {
      result.warningLevel = 1;
      result.warningText = '引力临界接近 · GRAVITY WELL CAUTION';
      result.warningSub = '贴近木星轨道切线可触发引力弹弓，切勿跌入红色洛希边界';
    }

    // 5) Check collision with Galilean moons
    for (let i = 0; i < this.moons.length; i++) {
      const m = this.moons[i];
      const d = shipPos.distanceTo(m.worldPos);
      if (d < m.radius + shipRadius) {
        const knock = new THREE.Vector3().subVectors(shipPos, m.worldPos).normalize();
        result.collisionHit = {
          cause: `高速撞击木星卫星 ${m.name === 'Io' ? '木卫一 (Io)' : '木卫二 (Europa)'} · 船体结构彻底解体`,
          damage: 140,
          knockback: knock.multiplyScalar(48),
          fatalInRealism: true,
        };
        return result;
      }
    }

    // 6) Check collision with orbital boulders (fast squared-distance check)
    for (let i = 0; i < this.boulderData.length; i++) {
      const b = this.boulderData[i];
      const hitDist = b.scale * 0.92 + shipRadius;
      const dSq = shipPos.distanceToSquared(b.worldPos);
      if (dSq < hitDist * hitDist) {
        const knock = new THREE.Vector3().subVectors(shipPos, b.worldPos).normalize();
        result.collisionHit = {
          cause: '撞击木星轨道巨型陨石 · 量子护盾瞬间击穿',
          damage: 65 + Math.round(b.scale * 8),
          knockback: knock.multiplyScalar(42),
          fatalInRealism: true,
        };
        return result;
      }
    }

    return result;
  }
}

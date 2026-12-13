import * as THREE from 'three';

/**
 * Cinema-grade Interacting Binary Hypergiant Star System (Batch 4):
 * - Primary: Colossal boiling Red-Gold Supergiant (r = 86) with animated convective granulation cells,
 *   dark magnetic sunspots, and 3 towering 3D blazing Magnetic Coronal Prominence Loops!
 * - Companion: Electric-Blue White Dwarf / Blue Giant orbiting at 178u, actively siphoning a
 *   luminous curving 3D Roche-Lobe Plasma Accretion Bridge right off the Supergiant's surface!
 * - Real Thermal Overload Gameplay (+1200°C): mirror opposite of Uranus's -224°C freeze — approaching
 *   spikes hull temperature and heats viewport borders with solar thermal glare!
 */
export class BinaryHypergiantSystem {
  constructor(quality = 'cinematic') {
    this.id = 'binary_hypergiant';
    this.name = '双星吸积超巨星 · CYGNUS X';
    this.subtitle = '红超巨星与蓝星吸积桥 · +1200℃ 炙热日冕';
    this.waypointColor = '#ff7847';

    this.radius = 86;
    this.position = new THREE.Vector3(2550, -320, -3350);
    this.surfaceKillRadius = this.radius * 1.08;
    this.heatCriticalRadius = this.radius * 1.62;
    this.heatOuterRadius = this.radius * 3.1;
    this.gravityRange = this.radius * 4.5;
    this.gravityStrength = 490000;

    this.companionRadius = 25;
    this.companionOrbitR = 178;

    this.quality = quality;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    // Rotating orbital frame holding companion star + curving Roche-lobe plasma bridge
    this.binaryOrbitGroup = new THREE.Group();
    this.binaryOrbitGroup.rotation.z = THREE.MathUtils.degToRad(18);
    this.group.add(this.binaryOrbitGroup);

    this.companionWorldPos = new THREE.Vector3();

    this._buildBoilingSupergiant();
    this._buildCoronalProminenceLoops();
    this._buildBlueCompanionAndBridge();
  }

  _buildBoilingSupergiant() {
    const segs = this.quality === 'performance' ? 56 : 84;
    const geo = new THREE.SphereGeometry(this.radius, segs, Math.floor(segs * 0.75));
    this.starUniforms = { uTime: { value: 0 } };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vView;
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
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vView;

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
            p = p * 2.12 + vec3(13.1, 27.3, 9.7);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 p = normalize(vLocal);
          // Boiling solar convective plasma granulation + churning domain warp!
          float n1 = fbm(p * 4.6 + vec3(uTime * 0.14, -uTime * 0.09, uTime * 0.11));
          float n2 = fbm(p * 11.5 + vec3(n1 * 2.6 - uTime * 0.22));
          float cells = mix(n1, n2, 0.58);

          // Dark active magnetic sunspots scattered across the photosphere
          float spot = smoothstep(0.27, 0.14, n1 * 0.7 + n2 * 0.3);

          vec3 colDarkUmbra = vec3(0.28, 0.04, 0.01);
          vec3 colCrimson   = vec3(0.76, 0.16, 0.04);
          vec3 colAmber     = vec3(0.95, 0.48, 0.10);
          vec3 colGoldCore  = vec3(1.0, 0.86, 0.45);

          // Keep surface richly textured below full whiteout so boiling cells read razor-crisp!
          vec3 col = mix(colCrimson, colAmber, smoothstep(0.22, 0.62, cells));
          col = mix(col, colGoldCore, smoothstep(0.64, 0.90, cells));
          col = mix(col, colDarkUmbra, spot * 0.85);

          // Limb darkening + fiery chromosphere Fresnel corona edge
          float ndv = max(0.0, dot(normalize(vNormal), normalize(vView)));
          float limbDark = 0.48 + 0.52 * pow(ndv, 0.55);
          float rimGlow = pow(1.0 - ndv, 3.2);
          vec3 finalCol = col * limbDark * 0.78 + vec3(1.0, 0.38, 0.08) * rimGlow * 0.55;

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });

    this.starMesh = new THREE.Mesh(geo, mat);
    this.group.add(this.starMesh);

    // Outer fiery boiling solar corona shell
    const coronaGeo = new THREE.SphereGeometry(this.radius * 1.16, 44, 32);
    const coronaMat = new THREE.ShaderMaterial({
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
        varying vec3 vWN;
        varying vec3 vWP;
        void main() {
          float rim = clamp(dot(-normalize(vWN), normalize(cameraPosition - vWP)), 0.0, 1.0);
          float glow = pow(rim, 3.0) * smoothstep(0.9, 0.14, rim);
          vec3 col = mix(vec3(1.0, 0.25, 0.04), vec3(1.0, 0.72, 0.24), rim);
          gl_FragColor = vec4(col, glow * 0.62);
        }
      `,
    });
    this.group.add(new THREE.Mesh(coronaGeo, coronaMat));
  }

  /**
   * 3 Towering 3D Magnetic Coronal Prominence Arches erupting out of the boiling Red Supergiant!
   */
  _buildCoronalProminenceLoops() {
    this.loopUniforms = { uTime: { value: 0 } };
    const loopMat = new THREE.ShaderMaterial({
      uniforms: this.loopUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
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
          float flow = sin(vUv.x * 22.0 - uTime * 5.2) * 0.5 + 0.5;
          float archFade = sin(vUv.x * 3.14159265);
          vec3 col = mix(vec3(1.0, 0.28, 0.05), vec3(1.0, 0.85, 0.42), flow * 0.75);
          gl_FragColor = vec4(col, archFade * (0.45 + 0.45 * flow) * 0.78);
        }
      `,
    });

    const loopSpecs = [
      { rotY: 0.4, rotZ: 0.35, tiltX: 0.5, scale: 1.0 },
      { rotY: 2.3, rotZ: -0.45, tiltX: -0.3, scale: 0.86 },
      { rotY: 4.5, rotZ: 0.65, tiltX: 0.25, scale: 0.76 },
    ];

    loopSpecs.forEach((spec) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(this.radius * 0.94, -20, 0),
        new THREE.Vector3(this.radius * 1.48, 0, 26),
        new THREE.Vector3(this.radius * 1.38, 36, 12),
        new THREE.Vector3(this.radius * 0.94, 30, -8),
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 36, 3.2 * spec.scale, 10, false);
      const mesh = new THREE.Mesh(tubeGeo, loopMat);
      mesh.rotation.set(spec.tiltX, spec.rotY, spec.rotZ);
      this.group.add(mesh);
    });
  }

  /**
   * Electric-Blue Companion Star actively siphoning a glowing 3D Roche-lobe plasma stream off the Red Supergiant!
   */
  _buildBlueCompanionAndBridge() {
    this.companionGroup = new THREE.Group();
    this.companionGroup.position.set(this.companionOrbitR, 0, 0);
    this.binaryOrbitGroup.add(this.companionGroup);

    // Hot blue-white companion photosphere
    const blueGeo = new THREE.SphereGeometry(this.companionRadius, 40, 32);
    const blueMat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float ndv = max(0.0, dot(normalize(vNormal), normalize(vView)));
          vec3 col = mix(vec3(0.24, 0.68, 1.0), vec3(0.92, 0.98, 1.0), pow(ndv, 0.65));
          gl_FragColor = vec4(col * 0.95, 1.0);
        }
      `,
    });
    this.companionGroup.add(new THREE.Mesh(blueGeo, blueMat));

    // Swirling hot cyan-white accretion disk around the Blue Companion Star!
    const accGeo = new THREE.RingGeometry(this.companionRadius * 1.32, this.companionRadius * 2.95, 96);
    accGeo.rotateX(-Math.PI / 2);
    const accMat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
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
          float r = length(vPos.xz);
          float t = clamp((r - 33.0) / 41.0, 0.0, 1.0);
          float ang = atan(vPos.z, vPos.x);
          float spiral = sin(ang * 4.0 + r * 0.45 - uTime * 4.8) * 0.5 + 0.5;
          float fade = smoothstep(0.0, 0.14, t) * pow(1.0 - t, 1.4);
          vec3 col = mix(vec3(0.95, 0.99, 1.0), vec3(0.32, 0.74, 1.0), t);
          gl_FragColor = vec4(col, fade * (0.45 + 0.55 * spiral) * 0.8);
        }
      `,
    });
    this.companionGroup.add(new THREE.Mesh(accGeo, accMat));

    // Luminous curving Roche-Lobe Plasma Bridge siphoning matter from Red Supergiant -> Blue Star!
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this.radius * 0.96, 0, 0),
      new THREE.Vector3(this.radius * 1.32, 8, 22),
      new THREE.Vector3(this.companionOrbitR - 42, 4, 34),
      new THREE.Vector3(this.companionOrbitR - 18, 0, 20),
    ]);
    const bridgeGeo = new THREE.TubeGeometry(bridgeCurve, 44, 5.2, 10, false);
    const bridgeMat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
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
          float stream = sin(vUv.x * 26.0 - uTime * 8.0) * 0.5 + 0.5;
          // Plasma heats up from fiery orange-red (donor supergiant) to electric cyan-white (blue accretor!)
          vec3 col = mix(vec3(1.0, 0.42, 0.12), vec3(0.75, 0.95, 1.0), smoothstep(0.25, 0.92, vUv.x));
          float alpha = sin(vUv.x * 3.14159265) * (0.42 + 0.48 * stream) * 0.76;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.binaryOrbitGroup.add(new THREE.Mesh(bridgeGeo, bridgeMat));
  }

  update(dt, elapsed) {
    this.starUniforms.uTime.value = elapsed;
    this.loopUniforms.uTime.value = elapsed;
    this.starMesh.rotation.y = elapsed * 0.03;
    this.binaryOrbitGroup.rotation.y = elapsed * 0.095;
    this.companionGroup.getWorldPosition(this.companionWorldPos);
  }

  evaluatePhysics(shipPos, shipVel, shipRadius = 3.6) {
    const toPrimary = new THREE.Vector3().subVectors(this.position, shipPos);
    const dist = Math.max(1.0, toPrimary.length());
    const altitude = Math.max(0, dist - this.radius);

    const result = {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < this.heatOuterRadius * 1.25,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      criticalLimitSec: 2.0,
      criticalFatalCause: '双星日冕 +1200℃ 极端高温过载 · 星舰装甲彻底熔毁汽化',
      criticalLabel: '日冕过热熔毁',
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
      const dir = toPrimary.clone().divideScalar(dist);
      const edgeFade = THREE.MathUtils.smoothstep(this.gravityRange - dist, 0, this.radius);
      const accelMag = Math.min(70, (this.gravityStrength / (dist * dist)) * edgeFade);
      result.forceVector.copy(dir).multiplyScalar(accelMag);
      result.gravityG = accelMag / 9.8;
    }

    if (dist <= this.surfaceKillRadius) {
      result.instantFatalCause = '坠入红超巨星沸腾光球层 · 星舰在极端核聚变等离子体中瞬间蒸发';
      result.warningLevel = 2;
      result.warningText = '恒星光球蒸发 · PHOTOSPHERE VAPORIZATION';
      return result;
    }

    const compDist = shipPos.distanceTo(this.companionWorldPos);
    if (compDist <= this.companionRadius + shipRadius + 4) {
      result.instantFatalCause = '坠入炽热蓝巨伴星吸积核心 · 船体瞬间气化解体';
      result.warningLevel = 2;
      result.warningText = '蓝星吸积核蒸发 · COMPANION CRUSH';
      return result;
    }

    // Extreme thermal corona zone (+20°C -> +1200°C!)
    const nearestThermal = Math.min(dist, compDist * 1.45);
    if (nearestThermal < this.heatOuterRadius) {
      const heatNorm = THREE.MathUtils.clamp(
        (this.heatOuterRadius - nearestThermal) / (this.heatOuterRadius - this.surfaceKillRadius),
        0,
        1
      );
      result.heatIntensity = heatNorm;

      if (nearestThermal < this.heatCriticalRadius) {
        const depth = THREE.MathUtils.clamp(
          (this.heatCriticalRadius - nearestThermal) / (this.heatCriticalRadius - this.surfaceKillRadius),
          0,
          1
        );
        result.inCriticalZone = true;
        result.hazardDepth = Math.max(0.4, depth);
        result.continuousDps = 30 + depth * 64;
        result.warningLevel = 2;
        result.warningText = '🔥 恒星日冕极端过热告警 · THERMAL OVERLOAD (+1200℃)';
        result.warningSub = '舰体热盾达到熔毁临界！立即拉离双星吸积日冕区！';
      } else {
        result.warningLevel = 1;
        result.warningText = '🔥 双星吸积高温区 · CORONAL HEAT ZONE';
        result.warningSub = '正在接近沸腾红超巨星与蓝星物质吸积桥，注意监控船体温度！';
      }
    }

    return result;
  }
}

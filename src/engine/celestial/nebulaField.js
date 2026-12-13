import * as THREE from 'three';

function createSoftBillowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 34; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.72) * size * 0.27;
    const x = size * 0.5 + Math.cos(a) * dist;
    const y = size * 0.5 + Math.sin(a) * dist;
    const r = size * (0.14 + rand() * 0.24);
    const alpha = 0.042 + rand() * 0.068;

    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0.0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.45, `rgba(255,255,255,${alpha * 0.38})`);
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Infinite Streaming 360° Volumetric Nebula Ecosystem (Expansion Batch 1):
 * - 20 towering, multi-hued JWST/Hubble volumetric nebula clouds + thousands of embedded star-cluster jewels
 * - GPU-side 3D Toroidal Modulo Wrapping centered on shipPos (uWrapCenter):
 *   Fly in ANY direction (including infinite reverse +Z!) and lush 3D volumetric nebulae smoothly wrap
 *   and evolve around you with ZERO pop-in and ZERO extra GPU draw calls (still just 2 draw calls total)!
 */
export class GalacticNebulaField {
  constructor(scene, pixelRatio = 1.2, quality = 'cinematic') {
    this.scene = scene;
    this.quality = quality;
    this.pixelRatio = pixelRatio;
    this.wrapSpan = 14800.0;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.billowTex = createSoftBillowTexture();

    // 20 rich 3D volumetric nebula regions uniformly covering the 14,800u 3D wrap volume in ALL 6 directions!
    this.regions = [
      // Forward Solar & Deep Frontier Veils (-Z)
      { center: [-1100, 420, -2100], radius: 980, cols: [0x2299b8, 0xe89b48, 0xc94f82], weight: 1.0 },
      { center: [1350, -260, -2450], radius: 960, cols: [0xd95338, 0xf2a84b, 0x703494], weight: 1.0 },
      { center: [260, 880, -3700], radius: 1180, cols: [0x3c78d8, 0x8244cc, 0x52d6e8], weight: 1.0 },
      { center: [-1850, -520, -3900], radius: 1120, cols: [0x4c48c8, 0x2cb4e6, 0xd85aa2], weight: 1.0 },
      { center: [1950, 740, -5200], radius: 1280, cols: [0xe67c32, 0xb8365c, 0x3b76c4], weight: 1.0 },
      { center: [-140, 320, -6900], radius: 1450, cols: [0x3892d6, 0xf0c464, 0x9c56d8], weight: 1.1 },

      // Port & Starboard Expanses (-X / +X)
      { center: [-3600, 180, -1100], radius: 1260, cols: [0xd44a84, 0xf29f64, 0x3e88c8], weight: 1.0 },
      { center: [3750, 290, -1150], radius: 1240, cols: [0x26a69a, 0x58c4e8, 0xd68c3e], weight: 1.0 },
      { center: [-3850, -520, 1650], radius: 1320, cols: [0x28b5a0, 0xef6c48, 0x883cc4], weight: 1.0 },
      { center: [3800, 620, 1580], radius: 1300, cols: [0x3098e0, 0xe84862, 0xffbe5c], weight: 1.0 },
      { center: [-5600, 1100, -4200], radius: 1420, cols: [0x46c4e8, 0x7a4ce0, 0xf09260], weight: 0.95 },
      { center: [5600, -1050, -4400], radius: 1420, cols: [0xe86284, 0x4c76e0, 0x42e0c4], weight: 0.95 },

      // Aft (+Z behind Earth & Voyager corridor) — lush deep-space clouds so flying backward is breathtaking!
      { center: [-1150, 1420, 2550], radius: 1340, cols: [0xf0b858, 0x3e82cc, 0xd6628c], weight: 1.0 },
      { center: [1350, -1320, 2350], radius: 1300, cols: [0x2b58b8, 0x42c2e0, 0x6a38a8], weight: 1.0 },
      { center: [220, 480, 4450], radius: 1480, cols: [0x3eb8d6, 0xf2c25e, 0x8a46c8], weight: 1.05 },
      { center: [-2650, -820, 5150], radius: 1420, cols: [0xc84a92, 0x4c78d8, 0x4cd6b8], weight: 0.95 },
      { center: [2850, 920, 5350], radius: 1420, cols: [0xe88642, 0x3b86d6, 0x9c48c8], weight: 0.95 },

      // Galactic Zenith & Nadir (+Y / -Y)
      { center: [0, 3150, -1850], radius: 1520, cols: [0x4882d6, 0x9c52d4, 0x48d2d2], weight: 0.92 },
      { center: [150, -3100, -1650], radius: 1520, cols: [0xc84878, 0x563cb8, 0x2c84b8], weight: 0.92 },
      { center: [-240, 4600, 1800], radius: 1580, cols: [0x48d8c2, 0xe8a84e, 0x6c4cd8], weight: 0.9 },
    ];

    this._buildVolumetricClouds();
    this._buildClusterStars();
  }

  _buildVolumetricClouds() {
    const puffsPerRegion = this.quality === 'performance' ? 40 : 68;
    const total = this.regions.length * puffsPerRegion;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const alphas = new Float32Array(total);
    const phases = new Float32Array(total);

    let idx = 0;
    const cTmp = new THREE.Color();
    const cTmp2 = new THREE.Color();

    for (const reg of this.regions) {
      const [cx, cy, cz] = reg.center;
      const rad = reg.radius;
      const palette = reg.cols.map((hex) => new THREE.Color(hex));

      for (let i = 0; i < puffsPerRegion; i++) {
        const arm = i % 3;
        const u = Math.pow(Math.random(), 0.72);
        const angle = (arm * Math.PI * 2) / 3 + u * 2.8 + (Math.random() - 0.5) * 1.15;
        const elev = (Math.random() - 0.5) * Math.PI * 0.72;
        const r = u * rad;

        positions[idx * 3] = cx + Math.cos(angle) * Math.cos(elev) * r;
        positions[idx * 3 + 1] = cy + Math.sin(elev) * r * 0.68;
        positions[idx * 3 + 2] = cz + Math.sin(angle) * Math.cos(elev) * r;

        cTmp.copy(palette[arm % palette.length]);
        cTmp2.copy(palette[(arm + 1) % palette.length]);
        cTmp.lerp(cTmp2, Math.random() * 0.65);

        colors[idx * 3] = cTmp.r;
        colors[idx * 3 + 1] = cTmp.g;
        colors[idx * 3 + 2] = cTmp.b;

        sizes[idx] = (145 + Math.random() * 265) * (1.25 - u * 0.45);
        alphas[idx] = (0.046 + Math.random() * 0.054) * reg.weight;
        phases[idx] = Math.random() * Math.PI * 2;
        idx++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.cloudUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uMap: { value: this.billowTex },
      uWrapCenter: { value: new THREE.Vector3() },
      uWrapSpan: { value: this.wrapSpan },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.cloudUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aAlpha;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform vec3 uWrapCenter;
        uniform float uWrapSpan;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRot;

        vec3 shiftHue(vec3 col, float angle) {
          const vec3 k = vec3(0.57735, 0.57735, 0.57735);
          float cosA = cos(angle);
          return col * cosA + cross(k, col) * sin(angle) + k * dot(k, col) * (1.0 - cosA);
        }

        void main() {
          // GPU-side Infinite 3D Toroidal Wrapping around the Starship!
          vec3 rawRel = position - uWrapCenter;
          vec3 cellId = floor((rawRel + uWrapSpan * 0.5) / uWrapSpan);
          vec3 rel = mod(rawRel + uWrapSpan * 0.5, uWrapSpan) - uWrapSpan * 0.5;
          vec3 worldP = uWrapCenter + rel;

          // Subtly evolve nebula color palette in outer wrapped sectors while preserving central sector exact colors!
          float cellHash = fract(sin(dot(cellId, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          float isOuter = step(0.5, length(cellId));
          vColor = mix(color, max(vec3(0.05), shiftHue(color, cellHash * 6.28318)), isOuter * 0.65);
          vRot = aPhase + uTime * 0.014;

          vec4 mvPos = viewMatrix * vec4(worldP, 1.0);
          float depth = max(45.0, -mvPos.z);

          // Smooth outer-shell wrap fade so distant clouds materialize seamlessly with zero pop-in!
          float maxAxis = max(abs(rel.x), max(abs(rel.y), abs(rel.z)));
          float wrapFade = 1.0 - smoothstep(uWrapSpan * 0.34, uWrapSpan * 0.49, maxAxis);
          float nearFade = smoothstep(38.0, 220.0, -mvPos.z);
          vAlpha = aAlpha * (0.28 + 0.72 * nearFade) * wrapFade;

          gl_PointSize = clamp(aSize * 620.0 * uPixelRatio / depth, 6.0, 260.0 * uPixelRatio);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRot;

        void main() {
          if (vAlpha < 0.002) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float c = cos(vRot);
          float s = sin(vRot);
          vec2 ruv = mat2(c, -s, s, c) * uv + 0.5;
          float mask = texture2D(uMap, ruv).a;
          if (mask < 0.004) discard;
          gl_FragColor = vec4(vColor, mask * vAlpha);
        }
      `,
    });

    this.cloudPoints = new THREE.Points(geo, mat);
    this.cloudPoints.frustumCulled = false;
    this.group.add(this.cloudPoints);
  }

  _buildClusterStars() {
    const starsPerRegion = this.quality === 'performance' ? 120 : 210;
    const total = this.regions.length * starsPerRegion;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);

    const starPalette = [
      new THREE.Color(0xfff5dc),
      new THREE.Color(0xa6dcff),
      new THREE.Color(0xffc2e0),
      new THREE.Color(0xffd48a),
      new THREE.Color(0x7eeaff),
    ];

    let idx = 0;
    for (const reg of this.regions) {
      const [cx, cy, cz] = reg.center;
      const rad = reg.radius * 1.12;
      for (let i = 0; i < starsPerRegion; i++) {
        const r = Math.pow(Math.random(), 0.65) * rad;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        positions[idx * 3] = cx + r * Math.sin(ph) * Math.cos(th);
        positions[idx * 3 + 1] = cy + r * Math.cos(ph) * 0.72;
        positions[idx * 3 + 2] = cz + r * Math.sin(ph) * Math.sin(th);

        const c = starPalette[Math.floor(Math.random() * starPalette.length)];
        colors[idx * 3] = c.r;
        colors[idx * 3 + 1] = c.g;
        colors[idx * 3 + 2] = c.b;

        sizes[idx] = 2.5 + Math.pow(Math.random(), 2.2) * 11.0;
        phases[idx] = Math.random() * Math.PI * 2;
        idx++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uWrapCenter: { value: new THREE.Vector3() },
      uWrapSpan: { value: this.wrapSpan },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform vec3 uWrapCenter;
        uniform float uWrapSpan;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec3 rel = mod(position - uWrapCenter + uWrapSpan * 0.5, uWrapSpan) - uWrapSpan * 0.5;
          vec3 worldP = uWrapCenter + rel;
          float maxAxis = max(abs(rel.x), max(abs(rel.y), abs(rel.z)));
          float wrapFade = 1.0 - smoothstep(uWrapSpan * 0.36, uWrapSpan * 0.49, maxAxis);

          vColor = color;
          vTwinkle = (0.65 + 0.35 * sin(uTime * 2.2 + aPhase * 6.0)) * wrapFade;
          vec4 mvPos = viewMatrix * vec4(worldP, 1.0);
          float persp = 420.0 / max(45.0, -mvPos.z);
          gl_PointSize = clamp(aSize * uPixelRatio * persp, 1.4, 14.0 * uPixelRatio);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          if (vTwinkle < 0.01) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * d * 36.0);
          float halo = exp(-d * 6.0) * 0.4;
          gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.5), (core + halo) * vTwinkle * 0.88);
        }
      `,
    });

    this.starPoints = new THREE.Points(geo, mat);
    this.starPoints.frustumCulled = false;
    this.group.add(this.starPoints);
  }

  setPixelRatio(pr) {
    this.pixelRatio = pr;
    if (this.cloudUniforms) this.cloudUniforms.uPixelRatio.value = pr;
    if (this.starUniforms) this.starUniforms.uPixelRatio.value = pr;
  }

  update(dt, elapsed, shipPos = null) {
    this.cloudUniforms.uTime.value = elapsed;
    this.starUniforms.uTime.value = elapsed;
    if (shipPos) {
      this.cloudUniforms.uWrapCenter.value.copy(shipPos);
      this.starUniforms.uWrapCenter.value.copy(shipPos);
    }
  }
}

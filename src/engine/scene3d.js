import * as THREE from 'three';
import { TrackballControls } from 'three/examples/jsm/controls/TrackballControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import gsap from 'gsap';
import { MASTER_THEME } from '../data/themes.js';

/**
 * Custom Post-Processing Shader: HoYoverse Chromatic Aberration Tell + Subtle Optical Vignette
 */
const ChromaticVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAberration: { value: 0.0004 },
    uRadialGlow: { value: 0.0 },
    uGlowColor: { value: new THREE.Color(0xffd770) },
    uVignette: { value: 0.2 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uAberration;
    uniform float uRadialGlow;
    uniform vec3 uGlowColor;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      vec3 col;
      if (uAberration > 0.001) {
        vec2 dir = dist > 0.0001 ? centered / dist : vec2(0.0);
        float shift = uAberration * (0.35 + dist * 1.4);
        col = vec3(
          texture2D(tDiffuse, vUv + dir * shift).r,
          texture2D(tDiffuse, vUv).g,
          texture2D(tDiffuse, vUv - dir * shift).b
        );
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      if (uRadialGlow > 0.001) {
        col += uGlowColor * exp(-dist * 2.4) * uRadialGlow;
      }

      float vig = smoothstep(0.98, 0.3, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/**
 * Authentic NASA James Webb Space Telescope (JWST) 6+2 Point Diffraction Spike Texture.
 * Reproduces the exact optical diffraction signature of Webb's hexagonal primary mirrors (60-deg spikes)
 * plus the 2 subtle horizontal secondary mirror strut spikes.
 */
function createJWSTSpikeTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft warm-white Airy optical halo
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.24);
  halo.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  halo.addColorStop(0.1, 'rgba(255, 248, 224, 0.92)');
  halo.addColorStop(0.28, 'rgba(255, 224, 165, 0.34)');
  halo.addColorStop(0.62, 'rgba(150, 200, 255, 0.07)');
  halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  const drawRay = (angleDeg, length, thickness, alpha, tintHex = '255, 244, 212') => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);

    // Subtle colored optical outer fringe
    const outerG = ctx.createLinearGradient(-length, 0, length, 0);
    outerG.addColorStop(0.0, `rgba(${tintHex}, 0)`);
    outerG.addColorStop(0.32, `rgba(${tintHex}, ${alpha * 0.24})`);
    outerG.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
    outerG.addColorStop(0.68, `rgba(${tintHex}, ${alpha * 0.24})`);
    outerG.addColorStop(1.0, `rgba(${tintHex}, 0)`);
    ctx.fillStyle = outerG;
    ctx.beginPath();
    ctx.ellipse(0, 0, length, thickness, 0, 0, Math.PI * 2);
    ctx.fill();

    // Razor-sharp inner white optical needle
    const coreG = ctx.createLinearGradient(-length * 0.85, 0, length * 0.85, 0);
    coreG.addColorStop(0.0, 'rgba(255,255,255,0)');
    coreG.addColorStop(0.5, `rgba(255,255,255,${Math.min(1, alpha * 1.15)})`);
    coreG.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = coreG;
    ctx.beginPath();
    ctx.ellipse(0, 0, length * 0.85, thickness * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // 6 Primary Hexagonal Mirror Spikes (90°, 30°, 150° axes)
  drawRay(90, size * 0.49, 2.3, 0.96, '255, 232, 185');
  drawRay(30, size * 0.45, 2.0, 0.88, '185, 222, 255');
  drawRay(150, size * 0.45, 2.0, 0.88, '255, 226, 178');

  // 2 Delicate Horizontal Secondary Strut Spikes (0° axis — unmistakable JWST signature!)
  drawRay(0, size * 0.26, 1.2, 0.48, '185, 224, 255');

  // Tight incandescent stellar core dot
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 16);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.55, 'rgba(255,252,240,0.92)');
  core.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural Asymmetrical Fractal Interstellar Dust / Nebula Gas Puff Texture.
 * Avoids uniform round blobs so overlapping clouds form authentic wispy Hubble/JWST nebula dust!
 */
function createNebulaCloudTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Deterministic pseudo-random wisp cluster for organic interstellar cloud filaments
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.75) * size * 0.24;
    const x = size * 0.5 + Math.cos(a) * dist;
    const y = size * 0.5 + Math.sin(a) * dist;
    const r = size * (0.14 + rand() * 0.24);
    const alpha = 0.055 + rand() * 0.08;

    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(0.45, `rgba(255, 255, 255, ${alpha * 0.42})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSoftGlowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.24, 'rgba(255,236,190,0.52)');
  grad.addColorStop(0.58, 'rgba(180,210,255,0.1)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Gaussian random helper (Box-Muller) for authentic astrophysical star-arm clustering
 */
function gaussianRand() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Realistic Planckian blackbody star color selector (O/B blue-white, A/F diamond, G cream, K gold, M amber-rose)
 */
function pickAstrophysicalStarColor(warmBias = 0.0, allowHAlpha = true) {
  const r = Math.random();
  // Warm golden galactic core / Carina dust stars
  if (r < 0.24 + warmBias * 0.45) {
    const t = Math.random();
    if (t < 0.45) return new THREE.Color(0xfff1d6); // G-type solar cream
    if (t < 0.8) return new THREE.Color(0xffd28f); // K-type warm champagne gold
    return new THREE.Color(0xf5a96b); // M-type deep amber copper
  }
  // Occasional H-II star-forming nebula rose-pink knots (signature Hubble/JWST M51 & Carina touch)
  if (allowHAlpha && r < 0.31 + warmBias * 0.25) {
    return new THREE.Color(0xe67da0);
  }
  // Young hot O/B sapphire & diamond-white spiral arm stars
  const t = Math.random();
  if (t < 0.42) return new THREE.Color(0xf4f8ff); // A/F diamond white
  if (t < 0.78) return new THREE.Color(0xa6ceff); // B-type icy blue-white
  return new THREE.Color(0x74b0ff); // O-type deep sapphire giant
}

export class AstralTreeScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.theme = MASTER_THEME;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.isCutscene = false;
    this.activeTimeline = null;
    this.cutsceneSkipCallback = null;

    this.starNodes = new Map();
    this.burstLife = 0;

    this._initRenderer();
    this._initScene();
    this._initRealMilkyWaySkybox();
    this._initNebulaDustClouds();
    this._initGalacticStars();
    this._initJWSTSummitStar();
    this._initCutsceneRig();
    this._initPostProcessing();
    this._bindResize();

    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.35);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.theme.three.bgColor);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 260);
    this.defaultCamPos = new THREE.Vector3(0, 1.65, 15.8);
    this.defaultTarget = new THREE.Vector3(0, 0.1, 0);
    this.camera.position.copy(this.defaultCamPos);

    // True quaternion TrackballControls: unlimited 360° x 360° free tumbling with ZERO polar walls!
    this.controls = new TrackballControls(this.camera, this.canvas);
    this.controls.target.copy(this.defaultTarget);
    this.controls.rotateSpeed = 2.6;
    this.controls.zoomSpeed = 1.15;
    this.controls.noPan = true;
    this.controls.staticMoving = false;
    this.controls.dynamicDampingFactor = 0.085;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 26.0;

    this.galaxyGroup = new THREE.Group();
    this.scene.add(this.galaxyGroup);

    this.ornamentsGroup = new THREE.Group();
    this.galaxyGroup.add(this.ornamentsGroup);

    this.jwstSpikeTex = createJWSTSpikeTexture();
    this.nebulaCloudTex = createNebulaCloudTexture();
    this.glowTex = createSoftGlowTexture();
  }

  /**
   * Authentic 360° Full-Sky Real ESO Milky Way Astrophotography Panorama Skybox!
   * Orbits seamlessly in 3D when the user drags the camera — ZERO seams, ZERO fake gradients!
   */
  _initRealMilkyWaySkybox() {
    const loader = new THREE.TextureLoader();
    const skyTex = loader.load('./art/eso-milkyway.jpg');
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.minFilter = THREE.LinearMipmapLinearFilter;
    skyTex.magFilter = THREE.LinearFilter;
    skyTex.anisotropy = 4;

    const skyGeo = new THREE.SphereGeometry(115, 48, 32);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uMap: { value: skyTex },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec2 vUv;
        void main() {
          vec3 tex = texture2D(uMap, vUv).rgb;
          // Deepen faint background stars while keeping the Milky Way core ("深空之眼") dramatic & crisp,
          // shifting slightly cooler slate-indigo so the warm golden-teal foreground galaxy tree pops cleanly!
          vec3 contrasted = pow(max(tex, vec3(0.0)), vec3(1.22)) * 0.92;
          vec3 graded = contrasted * vec3(0.82, 0.90, 1.14) + vec3(0.004, 0.007, 0.018);
          gl_FragColor = vec4(graded, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    // Tilt the real Milky Way galactic plane diagonally at ~26° across the sky
    this.skyDome.rotation.z = 0.45;
    this.skyDome.rotation.y = 2.65;
    this.scene.add(this.skyDome);
  }

  /**
   * 390 Multi-Scale Volumetric Nebula Gas & Carina/M51 Cosmic Dust Clouds (1 single GPU draw call!).
   * Creates authentic luminous translucent gas clouds swirling inside the galaxy disk and rising tree spiral arms.
   */
  _initNebulaDustClouds() {
    const diskClouds = 140;
    const treeClouds = 260;
    const total = diskClouds + treeClouds;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const alphas = new Float32Array(total);
    const speeds = new Float32Array(total);
    const phases = new Float32Array(total);

    const colGoldDust = new THREE.Color(0xe09a4a); // Rich JWST Carina warm golden-ochre dust
    const colAmberCore = new THREE.Color(0xffc872); // Luminous warm champagne galactic core
    const colO3Blue = new THREE.Color(0x2884c8); // Vivid ionized O-III cosmic teal-blue gas
    const colDeepCyan = new THREE.Color(0x42b6e6); // Luminous nebula teal-cyan highlight
    const colHAlpha = new THREE.Color(0xd1527c); // H-alpha dusty rose star-forming nursery

    let idx = 0;

    // 1) Base Whirlpool Galaxy Disk Dust Clouds
    for (let i = 0; i < diskClouds; i++) {
      const arm = i % 4;
      const rNorm = Math.pow(Math.random(), 0.72);
      const r = 0.25 + rNorm * 5.8;
      const spiralAngle = (arm * Math.PI) / 2 + Math.log(r + 0.35) * 3.15 + gaussianRand() * 0.24;
      const y = -3.45 + gaussianRand() * (0.24 * (1.0 - rNorm * 0.55));

      positions[idx * 3] = Math.cos(spiralAngle) * r;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(spiralAngle) * r;

      const c = new THREE.Color();
      if (rNorm < 0.34) {
        c.copy(colAmberCore).lerp(colGoldDust, Math.random() * 0.45);
      } else {
        const pick = Math.random();
        if (pick < 0.48) c.copy(colGoldDust).lerp(colAmberCore, Math.random() * 0.4);
        else if (pick < 0.84) c.copy(colO3Blue).lerp(colDeepCyan, Math.random());
        else c.copy(colHAlpha);
      }
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;

      sizes[idx] = (1.6 + Math.random() * 2.1) * (1.15 - rNorm * 0.32);
      alphas[idx] = rNorm < 0.26 ? 0.17 : 0.085 + Math.random() * 0.055;
      speeds[idx] = 0.055 + (1.0 - rNorm) * 0.075;
      phases[idx] = Math.random() * Math.PI * 2;
      idx++;
    }

    // 2) Ascending Cosmic Spiral-Galaxy Christmas Tree Nebula Clouds (stronger warm-gold vs cool-sky separation!)
    for (let i = 0; i < treeClouds; i++) {
      const arm = i % 3;
      const u = Math.pow(Math.random(), 0.88);
      const y = -3.25 + u * 7.65;
      const baseR = Math.pow(1.0 - u, 0.9) * 3.55 + 0.08;
      const turns = 4.15;
      const angle = (arm * Math.PI * 2) / 3 + u * Math.PI * 2 * turns + gaussianRand() * 0.26;
      const r = Math.max(0.05, baseR + gaussianRand() * (0.3 * (1.0 - u * 0.65)));

      positions[idx * 3] = Math.cos(angle) * r;
      positions[idx * 3 + 1] = y + gaussianRand() * 0.16;
      positions[idx * 3 + 2] = Math.sin(angle) * r;

      const c = new THREE.Color();
      const pick = Math.random();
      if (arm === 0 || pick < 0.56) {
        c.copy(colGoldDust).lerp(colAmberCore, 0.3 + u * 0.55);
      } else if (pick < 0.86) {
        c.copy(colO3Blue).lerp(colDeepCyan, 0.25 + u * 0.65);
      } else {
        c.copy(colHAlpha);
      }
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;

      sizes[idx] = THREE.MathUtils.lerp(2.0, 0.82, u) * (0.78 + Math.random() * 0.6);
      alphas[idx] = 0.088 + Math.random() * 0.062;
      speeds[idx] = 0.065 + u * 0.06;
      phases[idx] = Math.random() * Math.PI * 2;
      idx++;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.nebulaUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uMap: { value: this.nebulaCloudTex },
      uEnergy: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: this.nebulaUniforms,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aAlpha;
        attribute float aSpeed;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uEnergy;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRot;

        void main() {
          vColor = color;
          vAlpha = aAlpha * uEnergy;
          vRot = aPhase + uTime * 0.06;

          vec3 p = position;
          float ang = uTime * aSpeed;
          float c = cos(ang);
          float s = sin(ang);
          p.xz = mat2(c, -s, s, c) * p.xz;

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * 340.0 * uPixelRatio / max(3.5, -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRot;

        void main() {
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

    this.nebulaPoints = new THREE.Points(geo, mat);
    this.galaxyGroup.add(this.nebulaPoints);
  }

  /**
   * 20,500 GPU-Rendered Astrophysical Stars (1 single draw call -> silky 60fps!).
   * Combines a grand M51 Whirlpool Spiral Galaxy Base Disk + an Ascending 3-Arm Spiral Galaxy Christmas Tree!
   */
  _initGalacticStars() {
    const diskCount = 7500;
    const treeCount = 13000;
    const total = diskCount + treeCount;

    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const speeds = new Float32Array(total);
    const phases = new Float32Array(total);
    const brightFlags = new Float32Array(total); // 1.0 for foreground supergiants with micro-diffraction sparkle

    let idx = 0;

    // ========== POPULATION A: M51 Whirlpool Spiral Galaxy Base Disk ==========
    for (let i = 0; i < diskCount; i++) {
      const isBulge = i < 1300;
      let x, y, z, rNorm;

      if (isBulge) {
        // Dense glowing warm galactic nucleus bulge
        const r = Math.abs(gaussianRand()) * 0.72;
        const a = Math.random() * Math.PI * 2;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = -3.45 + gaussianRand() * (0.28 * Math.exp(-r * 0.9));
        rNorm = Math.min(1, r / 6.5);
      } else {
        // 4 organic logarithmic spiral arms + sparse galactic halo scatter
        const arm = i % 4;
        rNorm = Math.pow(Math.random(), 0.78);
        const r = 0.22 + rNorm * 6.45;
        const armTightness = 3.2;
        const scatter = Math.pow(Math.random(), 1.8) * (Math.random() < 0.5 ? 1 : -1) * (0.55 + rNorm * 0.52);
        const angle = (arm * Math.PI) / 2 + Math.log(r + 0.35) * armTightness + scatter;

        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        y = -3.45 + gaussianRand() * (0.12 + rNorm * 0.16);
      }

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      const warmBias = isBulge ? 0.95 : Math.max(0, 0.55 - rNorm * 0.7);
      const col = pickAstrophysicalStarColor(warmBias, !isBulge);
      colors[idx * 3] = col.r;
      colors[idx * 3 + 1] = col.g;
      colors[idx * 3 + 2] = col.b;

      // Realistic power-law stellar luminosity distribution
      const mag = Math.random();
      if (mag > 0.985) {
        sizes[idx] = 6.2 + Math.random() * 3.8;
        brightFlags[idx] = 1.0;
      } else if (mag > 0.85) {
        sizes[idx] = 2.6 + Math.random() * 2.0;
        brightFlags[idx] = 0.25;
      } else {
        sizes[idx] = 1.05 + Math.random() * 1.45;
        brightFlags[idx] = 0.0;
      }

      // Keplerian differential rotation: inner core orbits faster than outer spiral arms
      speeds[idx] = 0.042 + (1.0 - rNorm) * 0.095;
      phases[idx] = Math.random() * Math.PI * 2;
      idx++;
    }

    // ========== POPULATION B: Ascending Cosmic Spiral-Galaxy Christmas Tree ==========
    for (let i = 0; i < treeCount; i++) {
      // Skew gently toward fuller lower/mid spiral arms like a majestic pine galaxy
      const u = Math.pow(Math.random(), 0.86);
      const yBase = -3.3 + u * 7.82;

      // 3 intertwined rising galactic spiral arms with organic astrophysical filament clustering
      const arm = i % 3;
      const turns = 4.35;
      // Tighter spiral arm ridges + richer warm champagne-gold contrast against the cooler Milky Way!
      const isHaloDust = Math.random() < 0.16;
      const treeRadiusAtU = Math.pow(1.0 - u, 0.92) * 3.75 + 0.06;

      let r, angle, y;
      if (isHaloDust) {
        const fillR = Math.pow(Math.random(), 0.55) * treeRadiusAtU * 1.02;
        angle = Math.random() * Math.PI * 2;
        r = fillR;
        y = yBase + gaussianRand() * 0.12;
      } else {
        const armAngle = (arm * Math.PI * 2) / 3 + u * Math.PI * 2 * turns;
        const angularSpread = gaussianRand() * (0.21 + (1.0 - u) * 0.11);
        const radialSpread = gaussianRand() * (0.22 * (1.0 - u * 0.65));
        angle = armAngle + angularSpread;
        r = Math.max(0.03, treeRadiusAtU + radialSpread);
        y = yBase + gaussianRand() * (0.11 * (1.0 - u * 0.5));
      }

      positions[idx * 3] = Math.cos(angle) * r;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(angle) * r;

      // Stronger warm golden-amber stellar dominance on arms 0 & 2 vs luminous ice-cyan on arm 1
      const warmBias = arm === 1 ? 0.25 : 0.78;
      const col = pickAstrophysicalStarColor(warmBias, true);
      colors[idx * 3] = col.r;
      colors[idx * 3 + 1] = col.g;
      colors[idx * 3 + 2] = col.b;

      const mag = Math.random();
      if (mag > 0.978) {
        sizes[idx] = 7.4 + Math.random() * 4.6;
        brightFlags[idx] = 1.0;
      } else if (mag > 0.8) {
        sizes[idx] = 3.2 + Math.random() * 2.4;
        brightFlags[idx] = 0.35;
      } else {
        sizes[idx] = 1.25 + Math.random() * 1.75;
        brightFlags[idx] = 0.0;
      }

      speeds[idx] = 0.058 + u * 0.068;
      phases[idx] = Math.random() * Math.PI * 2;
      idx++;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aBright', new THREE.BufferAttribute(brightFlags, 1));

    this.galaxyStarUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uEnergy: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: this.galaxyStarUniforms,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aSpeed;
        attribute float aPhase;
        attribute float aBright;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uEnergy;

        varying vec3 vColor;
        varying float vTwinkle;
        varying float vBright;

        void main() {
          vColor = color;
          vBright = aBright;

          // Smooth Keplerian orbital rotation directly on the GPU
          vec3 p = position;
          float ang = uTime * aSpeed;
          float c = cos(ang);
          float s = sin(ang);
          p.xz = mat2(c, -s, s, c) * p.xz;

          // Subtle natural astronomical scintillation
          float scin = sin(uTime * (1.8 + aBright * 2.2) + aPhase * 5.0) * 0.5 + 0.5;
          vTwinkle = mix(0.68, 1.08, scin);

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          float perspectiveScale = 14.5 / max(2.5, -mvPos.z);
          gl_PointSize = max(1.15, aSize * uPixelRatio * perspectiveScale * uEnergy);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        varying float vBright;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;

          // Sharp telescope pinpoint core + soft optical airy falloff
          float core = exp(-d * d * 42.0);
          float halo = exp(-d * 6.5) * 0.45;

          // Delicate 6-point JWST micro-diffraction glints ONLY on the top ~2% supergiant stars!
          float spike = 0.0;
          if (vBright > 0.8) {
            float s1 = exp(-abs(uv.x) * 32.0) * exp(-abs(uv.y) * 5.0);
            vec2 r60 = vec2(uv.x * 0.5 - uv.y * 0.866, uv.x * 0.866 + uv.y * 0.5);
            vec2 r120 = vec2(uv.x * 0.5 + uv.y * 0.866, -uv.x * 0.866 + uv.y * 0.5);
            float s2 = exp(-abs(r60.x) * 32.0) * exp(-abs(r60.y) * 5.5);
            float s3 = exp(-abs(r120.x) * 32.0) * exp(-abs(r120.y) * 5.5);
            spike = (s1 + s2 + s3) * 0.42;
          }

          float lum = (core + halo + spike) * vTwinkle;
          vec3 finalCol = mix(vColor, vec3(1.0, 0.98, 0.93), core * 0.58);
          float alpha = min(1.0, lum * (0.76 + vBright * 0.36));

          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
    });

    this.galaxyStarPoints = new THREE.Points(geo, mat);
    this.galaxyGroup.add(this.galaxyStarPoints);
  }

  /**
   * Summit Star: Authentic NASA James Webb Space Telescope (JWST) 6+2 Point Diffraction Primary Star.
   * Zero plastic 3D shapes — pure optical telescope realism!
   */
  _initJWSTSummitStar() {
    this.summitGroup = new THREE.Group();
    this.summitGroup.position.set(0, 4.65, 0);
    this.galaxyGroup.add(this.summitGroup);

    // Primary crisp JWST 6+2 diffraction spike star sprite
    this.summitSpikeSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.jwstSpikeTex,
        color: 0xfff6e0,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.summitSpikeSprite.scale.set(3.25, 3.25, 1);
    this.summitGroup.add(this.summitSpikeSprite);

    // Subtle warm outer corona glow
    this.summitCorona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffd78a,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.summitCorona.scale.set(1.9, 1.9, 1);
    this.summitGroup.add(this.summitCorona);
  }

  _initCutsceneRig() {
    this.cutsceneGroup = new THREE.Group();
    this.scene.add(this.cutsceneGroup);

    // Warp Hyperspace Star Streaks
    const streakCount = 260;
    const streakPos = new Float32Array(streakCount * 6);
    for (let i = 0; i < streakCount; i++) {
      const r = 1.6 + Math.random() * 14;
      const a = Math.random() * Math.PI * 2;
      const z = (Math.random() - 0.5) * 44;
      const len = 1.8 + Math.random() * 3.6;
      streakPos[i * 6] = Math.cos(a) * r;
      streakPos[i * 6 + 1] = Math.sin(a) * r + 3.0;
      streakPos[i * 6 + 2] = z;
      streakPos[i * 6 + 3] = Math.cos(a) * r;
      streakPos[i * 6 + 4] = Math.sin(a) * r + 3.0;
      streakPos[i * 6 + 5] = z - len;
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
    this.warpStreakMat = new THREE.LineBasicMaterial({
      color: 0x9ee8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.warpStreaks = new THREE.LineSegments(streakGeo, this.warpStreakMat);
    this.cutsceneGroup.add(this.warpStreaks);

    // Shooting Star / Comet plunging into the JWST Summit Star
    this.cometGroup = new THREE.Group();
    this.cometGroup.visible = false;
    this.cutsceneGroup.add(this.cometGroup);

    this.cometFlareMat = new THREE.SpriteMaterial({
      map: this.jwstSpikeTex,
      color: 0x8ad8ff,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometFlare = new THREE.Sprite(this.cometFlareMat);
    this.cometFlare.scale.set(3.2, 3.2, 1);
    this.cometGroup.add(this.cometFlare);

    this.trailLength = 120;
    this.trailHistory = Array.from({ length: this.trailLength }, () => new THREE.Vector3(0, 20, 0));
    const trailPos = new Float32Array(this.trailLength * 3);
    const trailSizes = new Float32Array(this.trailLength);
    for (let i = 0; i < this.trailLength; i++) {
      trailSizes[i] = (1.0 - i / this.trailLength) * 24.0 + 3.0;
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setAttribute('aSize', new THREE.BufferAttribute(trailSizes, 1));
    this.trailUniforms = {
      uColor: { value: new THREE.Color(0x8ad8ff) },
      uOpacity: { value: 0.0 },
      uPixelRatio: { value: this.pixelRatio },
    };
    const trailMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: this.trailUniforms,
      vertexShader: /* glsl */ `
        attribute float aSize;
        uniform float uPixelRatio;
        varying float vFade;
        void main() {
          vFade = aSize / 27.0;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (12.0 / max(1.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vFade;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float g = exp(-d * d * 18.0);
          gl_FragColor = vec4(uColor + vec3(0.32 * g), g * vFade * uOpacity);
        }
      `,
    });
    this.cometTrail = new THREE.Points(trailGeo, trailMat);
    this.cutsceneGroup.add(this.cometTrail);

    // Supernova Shockwave Rings
    const shockGeo = new THREE.RingGeometry(0.3, 0.5, 48);
    this.shockMat1 = new THREE.MeshBasicMaterial({
      color: 0xffd770,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockRing1 = new THREE.Mesh(shockGeo, this.shockMat1);
    this.shockRing1.position.set(0, 4.65, 0);
    this.cutsceneGroup.add(this.shockRing1);

    this.shockMat2 = this.shockMat1.clone();
    this.shockRing2 = new THREE.Mesh(shockGeo, this.shockMat2);
    this.shockRing2.position.set(0, 4.65, 0);
    this.shockRing2.rotation.x = Math.PI / 2;
    this.cutsceneGroup.add(this.shockRing2);

    // Supernova Spark Burst
    const burstCount = 540;
    const bPos = new Float32Array(burstCount * 3);
    this.burstVelocities = new Float32Array(burstCount * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    this.burstMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: 0xffdf80,
      size: 0.34,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstParticles = new THREE.Points(burstGeo, this.burstMat);
    this.cutsceneGroup.add(this.burstParticles);
  }

  _initPostProcessing() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Half-res subtle optical bloom for crisp JWST highlights at 60fps
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(w * 0.5), Math.floor(h * 0.5)),
      this.theme.three.bloomStrength,
      this.theme.three.bloomRadius,
      this.theme.three.bloomThreshold
    );
    this.composer.addPass(this.bloomPass);

    this.chromaticPass = new ShaderPass(ChromaticVignetteShader);
    this.composer.addPass(this.chromaticPass);
  }

  _bindResize() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
      this.bloomPass.setSize(Math.floor(w * 0.5), Math.floor(h * 0.5));
      this.controls.handleResize();
    });
  }

  /**
   * Embeds 42 classmate stars organically along the ascending galaxy spiral arms.
   * Unlit = dormant sapphire star; Lit = radiant golden JWST 6-point diffraction star!
   */
  rebuildStarNodes(roster, litIdSet = new Set()) {
    while (this.ornamentsGroup.children.length > 0) {
      this.ornamentsGroup.remove(this.ornamentsGroup.children[0]);
    }
    this.starNodes.clear();

    const total = Math.max(1, roster.length);
    const turns = 4.35;

    roster.forEach((member, idx) => {
      const u = total === 1 ? 0.5 : idx / (total - 1);
      const adjustedU = 0.04 + u * 0.88;
      const arm = idx % 3;
      const y = -3.15 + adjustedU * 7.25;
      const radius = Math.pow(1.0 - adjustedU, 0.92) * 3.6 + 0.16;
      const theta = (arm * Math.PI * 2) / 3 + adjustedU * Math.PI * 2 * turns;

      const pos = new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      const isLit = litIdSet.has(member.id);
      const colorHex = isLit ? this.theme.three.litNodeColor : this.theme.three.unlitNodeColor;

      const spriteMat = new THREE.SpriteMaterial({
        map: isLit ? this.jwstSpikeTex : this.glowTex,
        color: colorHex,
        transparent: true,
        opacity: isLit ? 0.98 : 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(pos);
      const baseScale = isLit ? 1.18 : 0.34;
      sprite.scale.set(baseScale, baseScale, 1);
      this.ornamentsGroup.add(sprite);

      this.starNodes.set(member.id, {
        member,
        sprite,
        basePos: pos.clone(),
        lit: isLit,
        baseScale,
        speed: 0.058 + adjustedU * 0.068,
        phase: Math.random() * Math.PI * 2,
      });
    });
  }

  illuminateMember(memberId, withBurst = true) {
    const node = this.starNodes.get(memberId);
    if (!node) return;
    node.lit = true;
    const litHex = this.theme.three.litNodeColor;
    const c = new THREE.Color(litHex);

    node.sprite.material.map = this.jwstSpikeTex;
    node.sprite.material.needsUpdate = true;
    gsap.to(node.sprite.material.color, { r: c.r, g: c.g, b: c.b, duration: 0.7 });
    gsap.to(node.sprite.material, { opacity: 0.98, duration: 0.7 });

    const targetScale = 1.24;
    node.baseScale = targetScale;
    gsap.fromTo(
      node.sprite.scale,
      { x: targetScale * 2.2, y: targetScale * 2.2 },
      { x: targetScale, y: targetScale, duration: 1.0, ease: 'elastic.out(1, 0.55)' }
    );

    if (withBurst) {
      const worldPos = node.sprite.position.clone().applyMatrix4(this.galaxyGroup.matrixWorld);
      this._triggerBurst(worldPos, litHex, 0.55);
    }
  }

  getProjectedLitNodes() {
    const results = [];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const temp = new THREE.Vector3();

    this.starNodes.forEach((node) => {
      if (!node.lit) return;
      temp.copy(node.sprite.position).applyMatrix4(this.galaxyGroup.matrixWorld);
      temp.project(this.camera);
      if (temp.z > 1) return;
      results.push({
        id: node.member.id,
        name: node.member.name,
        x: (temp.x * 0.5 + 0.5) * w,
        y: (-temp.y * 0.5 + 0.5) * h,
        depth: temp.z,
      });
    });
    return results;
  }

  _triggerBurst(origin, colorHex, power = 1.0) {
    const posAttr = this.burstParticles.geometry.attributes.position;
    const count = posAttr.count;
    for (let i = 0; i < count; i++) {
      posAttr.setXYZ(i, origin.x, origin.y, origin.z);
      const speed = (2.8 + Math.random() * 8.2) * power;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      this.burstVelocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      this.burstVelocities[i * 3 + 1] = Math.cos(phi) * speed * 0.95;
      this.burstVelocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    posAttr.needsUpdate = true;
    this.burstMat.color.setHex(colorHex);
    this.burstMat.opacity = 1.0;
    this.burstLife = 1.0;
  }

  playPersonWarpCutscene(tier = 'wealth', hooks = {}) {
    this.cancelCutscene();
    this.isCutscene = true;
    this.controls.enabled = false;

    const palette = {
      wisdom: { tell: 0x7ce4ff, peak: 0xdff7ff, aberr: 0.017 },
      wealth: { tell: 0xffd566, peak: 0xffe89e, aberr: 0.019 },
      romance: { tell: 0xff9ec7, peak: 0xffe0ef, aberr: 0.019 },
      elation: { tell: 0xffa066, peak: 0xffd59e, aberr: 0.021 },
    }[tier] || { tell: 0xffd566, peak: 0xffe89e, aberr: 0.019 };

    const blue = new THREE.Color(0x8ad8ff);
    const tellColor = new THREE.Color(palette.tell);
    const peakColor = new THREE.Color(palette.peak);

    this.cometFlareMat.color.copy(blue);
    this.trailUniforms.uColor.value.copy(blue);
    this.trailUniforms.uOpacity.value = 0;
    this.cometGroup.visible = true;
    this.cometFlare.scale.set(2.8, 2.8, 1);

    const cometCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-18, 12.5, -14),
      new THREE.Vector3(-7.5, 11.2, -5.5),
      new THREE.Vector3(5.2, 9.6, -2.0),
      new THREE.Vector3(2.4, 6.8, 1.5),
      new THREE.Vector3(0, 4.65, 0),
    ]);

    const startPt = cometCurve.getPoint(0);
    this.trailHistory.forEach((v) => v.copy(startPt));
    const progressObj = { t: 0 };

    const updateCometPos = () => {
      const pt = cometCurve.getPoint(Math.min(1, Math.max(0, progressObj.t)));
      this.cometGroup.position.copy(pt);
      for (let i = this.trailLength - 1; i > 0; i--) {
        this.trailHistory[i].copy(this.trailHistory[i - 1]);
      }
      this.trailHistory[0].copy(pt);
      const attr = this.cometTrail.geometry.attributes.position;
      for (let i = 0; i < this.trailLength; i++) {
        attr.setXYZ(i, this.trailHistory[i].x, this.trailHistory[i].y, this.trailHistory[i].z);
      }
      attr.needsUpdate = true;
    };

    const tl = gsap.timeline({
      onComplete: () => {
        this._finishCutsceneState();
        if (hooks.onComplete) hooks.onComplete();
      },
    });
    this.activeTimeline = tl;

    this.cutsceneSkipCallback = () => tl.progress(1);

    tl.to(this.camera.position, { x: 0, y: 5.4, z: 16.5, duration: 0.95, ease: 'power3.inOut' }, 0);
    tl.to(
      this.camera.up,
      { x: 0, y: 1, z: 0, duration: 0.85, ease: 'power3.out', onUpdate: () => this.camera.up.normalize() },
      0
    );
    tl.to(this.controls.target, { x: 0, y: 6.2, z: 0, duration: 0.95, ease: 'power3.inOut' }, 0);
    tl.to(
      this.camera,
      { fov: 66, duration: 0.95, ease: 'power2.in', onUpdate: () => this.camera.updateProjectionMatrix() },
      0
    );
    tl.to(this.warpStreakMat, { opacity: 0.72, duration: 0.7, ease: 'power2.in' }, 0.12);
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 1.38, duration: 0.85 }, 0);
    tl.to(this.nebulaUniforms.uEnergy, { value: 1.45, duration: 0.85 }, 0);

    tl.to(this.trailUniforms.uOpacity, { value: 0.95, duration: 0.35 }, 0.65);
    tl.to(progressObj, { t: 1, duration: 1.72, ease: 'power2.in', onUpdate: updateCometPos }, 0.65);

    tl.call(() => hooks.onTell && hooks.onTell(tier), null, 1.42);
    tl.to(this.cometFlareMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.trailUniforms.uColor.value, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.warpStreakMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.cometFlare.scale, { x: 6.0, y: 6.0, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: palette.aberr, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.bloomPass, { strength: 1.15, threshold: 0.5, duration: 0.45 }, 1.42);
    tl.to(this.camera.position, { x: 0.25, y: 4.9, z: 12.2, duration: 0.9, ease: 'power2.in' }, 1.42);
    tl.to(this.controls.target, { x: 0, y: 4.65, z: 0, duration: 0.9, ease: 'power2.in' }, 1.42);

    tl.call(
      () => {
        this.cometGroup.visible = false;
        this.trailUniforms.uOpacity.value = 0;
        this.chromaticPass.uniforms.uGlowColor.value.copy(peakColor);
        this._triggerBurst(new THREE.Vector3(0, 4.65, 0), palette.peak, 1.25);
        if (hooks.onImpact) hooks.onImpact(tier);
      },
      null,
      2.36
    );

    tl.set(this.shockRing1.scale, { x: 0.5, y: 0.5, z: 0.5 }, 2.36);
    tl.set(this.shockRing2.scale, { x: 0.5, y: 0.5, z: 0.5 }, 2.36);
    tl.set(this.shockMat1.color, { r: peakColor.r, g: peakColor.g, b: peakColor.b }, 2.36);
    tl.set(this.shockMat2.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b }, 2.36);
    tl.fromTo(this.shockMat1, { opacity: 0.9 }, { opacity: 0, duration: 0.95, ease: 'power2.out' }, 2.36);
    tl.fromTo(this.shockMat2, { opacity: 0.8 }, { opacity: 0, duration: 1.05, ease: 'power2.out' }, 2.36);
    tl.to(this.shockRing1.scale, { x: 22, y: 22, z: 22, duration: 0.95, ease: 'power3.out' }, 2.36);
    tl.to(this.shockRing2.scale, { x: 18, y: 18, z: 18, duration: 1.05, ease: 'power3.out' }, 2.36);

    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 0.85 }, { value: 0.0, duration: 0.85, ease: 'power2.out' }, 2.36);
    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.45 }, 2.36);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0004, duration: 0.9, ease: 'power2.out' }, 2.48);
    tl.to(
      this.bloomPass,
      { strength: this.theme.three.bloomStrength, threshold: this.theme.three.bloomThreshold, duration: 0.9 },
      2.48
    );
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);
    tl.to(this.nebulaUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);

    tl.to(this.camera.position, { x: 0, y: 1.65, z: 15.8, duration: 1.05, ease: 'power3.out' }, 2.42);
    tl.to(this.controls.target, { x: 0, y: 0.1, z: 0, duration: 1.05, ease: 'power3.out' }, 2.42);
    tl.to(
      this.camera,
      { fov: 44, duration: 1.05, ease: 'power3.out', onUpdate: () => this.camera.updateProjectionMatrix() },
      2.42
    );
  }

  playCardBurstCutscene(tier = 'wealth', hooks = {}) {
    this.cancelCutscene();
    this.isCutscene = true;
    this.controls.enabled = false;

    const palette = {
      wisdom: { color: 0x7ce4ff, aberr: 0.018 },
      wealth: { color: 0xffd766, aberr: 0.022 },
      romance: { color: 0xff9ec7, aberr: 0.021 },
      elation: { color: 0xff9660, aberr: 0.023 },
    }[tier] || { color: 0xffd766, aberr: 0.022 };

    const c = new THREE.Color(palette.color);
    this.warpStreakMat.color.copy(c);
    this.chromaticPass.uniforms.uGlowColor.value.copy(c);

    const tl = gsap.timeline({
      onComplete: () => {
        this._finishCutsceneState();
        if (hooks.onComplete) hooks.onComplete();
      },
    });
    this.activeTimeline = tl;

    tl.to(
      this.camera,
      { fov: 58, duration: 0.56, ease: 'power2.in', onUpdate: () => this.camera.updateProjectionMatrix() },
      0
    );
    tl.to(this.warpStreakMat, { opacity: 0.62, duration: 0.48 }, 0);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: palette.aberr, duration: 0.54, ease: 'power2.in' }, 0);
    tl.to(this.bloomPass, { strength: 1.05, threshold: 0.52, duration: 0.54 }, 0);

    tl.call(
      () => {
        this._triggerBurst(new THREE.Vector3(0, 1.2, 2.0), palette.color, 1.15);
        if (hooks.onImpact) hooks.onImpact(tier);
      },
      null,
      0.58
    );

    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 0.85 }, { value: 0, duration: 0.78, ease: 'power2.out' }, 0.58);
    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.48 }, 0.6);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0004, duration: 0.8, ease: 'power2.out' }, 0.62);
    tl.to(
      this.bloomPass,
      { strength: this.theme.three.bloomStrength, threshold: this.theme.three.bloomThreshold, duration: 0.8 },
      0.62
    );
    tl.to(
      this.camera,
      { fov: 44, duration: 0.8, ease: 'power3.out', onUpdate: () => this.camera.updateProjectionMatrix() },
      0.6
    );
  }

  playFinaleCelebration(unlitIds = [], onEachLit) {
    const ordered = [...unlitIds];
    ordered.forEach((id, index) => {
      setTimeout(() => {
        this.illuminateMember(id, index % 5 === 0);
        if (onEachLit) onEachLit(id);
      }, index * 52);
    });

    setTimeout(() => {
      this._triggerBurst(new THREE.Vector3(0, 4.65, 0), 0xffe494, 1.6);
      gsap.fromTo(this.bloomPass, { strength: 1.05 }, { strength: this.theme.three.bloomStrength, duration: 1.5 });
    }, ordered.length * 52 + 200);
  }

  resetCameraToIdle() {
    this.controls.enabled = true;
    gsap.to(this.camera.position, {
      x: this.defaultCamPos.x,
      y: this.defaultCamPos.y,
      z: this.defaultCamPos.z,
      duration: 1.0,
      ease: 'power3.out',
    });
    gsap.to(this.camera.up, {
      x: 0,
      y: 1,
      z: 0,
      duration: 0.95,
      ease: 'power3.out',
      onUpdate: () => this.camera.up.normalize(),
    });
    gsap.to(this.controls.target, {
      x: this.defaultTarget.x,
      y: this.defaultTarget.y,
      z: this.defaultTarget.z,
      duration: 1.0,
      ease: 'power3.out',
    });
  }

  skipCutscene() {
    if (this.cutsceneSkipCallback) {
      const cb = this.cutsceneSkipCallback;
      this.cutsceneSkipCallback = null;
      cb();
    }
  }

  cancelCutscene() {
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }
    this.cutsceneSkipCallback = null;
    this._finishCutsceneState();
  }

  _finishCutsceneState() {
    this.isCutscene = false;
    this.cometGroup.visible = false;
    this.trailUniforms.uOpacity.value = 0;
    this.warpStreakMat.opacity = 0;
    this.chromaticPass.uniforms.uAberration.value = 0.0004;
    this.chromaticPass.uniforms.uRadialGlow.value = 0;
    this.bloomPass.strength = this.theme.three.bloomStrength;
    this.bloomPass.threshold = this.theme.three.bloomThreshold;
    this.galaxyStarUniforms.uEnergy.value = 1.0;
    this.nebulaUniforms.uEnergy.value = 1.0;
    this.controls.enabled = true;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.galaxyStarUniforms.uTime.value = this.elapsed;
    this.nebulaUniforms.uTime.value = this.elapsed;

    // Gentle JWST summit star scintillation
    const summitPulse = 3.2 + Math.sin(this.elapsed * 2.1) * 0.16;
    this.summitSpikeSprite.scale.set(summitPulse, summitPulse, 1);
    const coronaPulse = 1.85 + Math.sin(this.elapsed * 1.6 + 1.0) * 0.14;
    this.summitCorona.scale.set(coronaPulse, coronaPulse, 1);

    // Orbit classmate stars seamlessly at the exact Keplerian speed of their spiral arm!
    this.starNodes.forEach((node) => {
      const ang = this.elapsed * node.speed;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      node.sprite.position.set(
        node.basePos.x * c - node.basePos.z * s,
        node.basePos.y,
        node.basePos.x * s + node.basePos.z * c
      );
      if (node.lit) {
        const pulse = 1.0 + Math.sin(this.elapsed * 2.4 + node.phase) * 0.09;
        node.sprite.scale.set(node.baseScale * pulse, node.baseScale * pulse, 1);
      }
    });

    if (this.warpStreakMat.opacity > 0.01) {
      const sAttr = this.warpStreaks.geometry.attributes.position;
      const speed = 42 * dt;
      for (let i = 0; i < sAttr.count; i += 2) {
        let z1 = sAttr.getZ(i) + speed;
        let z2 = sAttr.getZ(i + 1) + speed;
        if (z1 > 22) {
          z1 -= 44;
          z2 -= 44;
        }
        sAttr.setZ(i, z1);
        sAttr.setZ(i + 1, z2);
      }
      sAttr.needsUpdate = true;
    }

    if (this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt * 0.55);
      const bAttr = this.burstParticles.geometry.attributes.position;
      const drag = Math.pow(0.955, dt * 60);
      for (let i = 0; i < bAttr.count; i++) {
        this.burstVelocities[i * 3] *= drag;
        this.burstVelocities[i * 3 + 1] = this.burstVelocities[i * 3 + 1] * drag - 1.35 * dt;
        this.burstVelocities[i * 3 + 2] *= drag;
        bAttr.setXYZ(
          i,
          bAttr.getX(i) + this.burstVelocities[i * 3] * dt,
          bAttr.getY(i) + this.burstVelocities[i * 3 + 1] * dt,
          bAttr.getZ(i) + this.burstVelocities[i * 3 + 2] * dt
        );
      }
      bAttr.needsUpdate = true;
      this.burstMat.opacity = Math.pow(this.burstLife, 1.35);
    }

    // Subtle real Milky Way drift
    this.skyDome.rotation.y = 2.65 + this.elapsed * 0.004;

    if (this.isCutscene) {
      this.camera.lookAt(this.controls.target);
    } else {
      this.controls.update();
    }
    this.composer.render();
  }
}

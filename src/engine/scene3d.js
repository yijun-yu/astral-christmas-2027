import * as THREE from 'three';
import { TrackballControls } from 'three/examples/jsm/controls/TrackballControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import gsap from 'gsap';
import { MASTER_THEME } from '../data/themes.js';
import { JupiterSystem } from './celestial/jupiter.js';
import { SaturnSystem } from './celestial/saturn.js';
import { UranusSystem } from './celestial/uranus.js';
import { NeptuneSystem } from './celestial/neptune.js';
import { BlackHoleSystem } from './celestial/blackHole.js';
import { PulsarSystem } from './celestial/pulsar.js';
import { NebulaWonderSystem } from './celestial/nebulaWonder.js';
import { BinaryHypergiantSystem } from './celestial/hypergiant.js';
import { WormholeGateSystem } from './celestial/wormholeGate.js';
import {
  SupernovaRemnantSystem,
  HelixEyeSystem,
  DysonSphereSystem,
  RogueCryoWorldSystem,
} from './celestial/extraWonders.js';
import {
  EarthHomeworldSystem,
  MarsOutpostSystem,
  VoyagerMonumentSystem,
} from './celestial/homeWorlds.js';
import { GalacticNebulaField } from './celestial/nebulaField.js';
import { SpaceEnvironment, ArkPropulsionRig } from './celestial/spaceEnvironment.js';
import { DynamicEncounterDirector } from './encounters/encounterDirector.js';
import { FlightController } from './flightController.js';
import { ShinkaiFinaleRig } from './finale/shinkaiFinaleRig.js';

/**
 * Custom Post-Processing Shader: Cinema Chromatic Aberration + Optical Vignette + Danger Pulse + Cryogenic Frost + Solar Flare EM + Hypergiant Thermal Heat!
 */
const ChromaticVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAberration: { value: 0.0005 },
    uRadialGlow: { value: 0.0 },
    uGlowColor: { value: new THREE.Color(0xffd770) },
    uVignette: { value: 0.24 },
    uDangerPulse: { value: 0.0 },
    uFrostIntensity: { value: 0.0 },
    uHeatIntensity: { value: 0.0 },
    uSolarFlare: { value: 0.0 },
    uGammaGlitch: { value: 0.0 },
    uVoidFold: { value: 0.0 },
    uTime: { value: 0.0 },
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
    uniform float uDangerPulse;
    uniform float uFrostIntensity;
    uniform float uHeatIntensity;
    uniform float uSolarFlare;
    uniform float uGammaGlitch;
    uniform float uVoidFold;
    uniform float uTime;
    varying vec2 vUv;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float frostNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    void main() {
      vec2 uv = vUv;

      // Solar Flare CME & Gamma/EMP Magnetar electromagnetic scanline jitter!
      float emNoise = max(uSolarFlare, uGammaGlitch);
      if (emNoise > 0.05) {
        float band = floor(uv.y * (120.0 + uGammaGlitch * 45.0));
        float glitch = step(0.92 - emNoise * 0.22, hash21(vec2(band, floor(uTime * 22.0))));
        uv.x += (hash21(vec2(band, uTime)) - 0.5) * (0.018 + uGammaGlitch * 0.016) * glitch * emNoise;
      }

      vec2 centered = uv - 0.5;
      float dist = length(centered);

      vec3 col;
      float effAberr = uAberration + uSolarFlare * 0.008 + uGammaGlitch * 0.012;
      if (effAberr > 0.0008) {
        vec2 dir = dist > 0.0001 ? centered / dist : vec2(0.0);
        float shift = effAberr * (0.35 + dist * 1.45);
        col = vec3(
          texture2D(tDiffuse, uv + dir * shift).r,
          texture2D(tDiffuse, uv).g,
          texture2D(tDiffuse, uv - dir * shift).b
        );
      } else {
        col = texture2D(tDiffuse, uv).rgb;
      }

      if (uRadialGlow > 0.001) {
        col += uGlowColor * exp(-dist * 2.4) * uRadialGlow;
      }

      // Solar Flare warm blinding amber-gold radiation wash + fine EM static grain
      if (uSolarFlare > 0.01) {
        float grain = (hash21(uv * 320.0 + vec2(uTime * 37.0)) - 0.5) * 0.14 * uSolarFlare;
        float flareWash = (0.16 + smoothstep(0.2, 0.9, dist) * 0.34) * uSolarFlare;
        col += vec3(1.0, 0.68, 0.22) * flareWash + vec3(grain);
      }

      // Extreme Gamma-Ray Burst & Magnetar EMP violet-cyan ionizing interference!
      if (uGammaGlitch > 0.01) {
        float gGrain = (hash21(uv * 410.0 + vec2(uTime * 53.0)) - 0.5) * 0.20 * uGammaGlitch;
        float edgePulse = smoothstep(0.22, 0.86, dist) * (0.65 + 0.35 * sin(uTime * 26.0 + uv.y * 40.0));
        vec3 emTint = mix(vec3(0.68, 0.26, 1.0), vec3(0.32, 0.92, 1.0), sin(uTime * 12.0) * 0.5 + 0.5);
        col += emTint * (0.10 + edgePulse * 0.42) * uGammaGlitch + vec3(gGrain);
      }

      // Uranus -224°C Cryogenic Screen Frost creeping organically inward from viewport edges!
      if (uFrostIntensity > 0.01) {
        float n1 = frostNoise(vUv * 18.0);
        float n2 = frostNoise(vUv * 42.0 + vec2(n1 * 2.5));
        float crystal = smoothstep(0.32, 0.85, n1 * 0.55 + n2 * 0.45);
        float rim = smoothstep(0.66 - uFrostIntensity * 0.34, 0.78, dist + (crystal - 0.5) * 0.24);
        vec3 frostCol = mix(vec3(0.45, 0.86, 0.98), vec3(0.88, 0.98, 1.0), crystal);
        col = mix(col, col * 0.72 + frostCol * 0.52, rim * uFrostIntensity * 0.82);
      }

      // Binary Hypergiant +1200°C Fiery Coronal Thermal Shimmer Rim!
      if (uHeatIntensity > 0.01) {
        float edge = smoothstep(0.28, 0.82, dist);
        float shimmer = 0.75 + 0.25 * sin(vUv.y * 55.0 - uTime * 14.0);
        col += vec3(1.0, 0.42, 0.08) * edge * shimmer * uHeatIntensity * 0.62;
      }

      // Sci-fi crimson edge warning vignette when taking damage or breaching critical zone
      if (uDangerPulse > 0.005) {
        float edge = smoothstep(0.24, 0.78, dist);
        col += vec3(0.95, 0.12, 0.22) * edge * uDangerPulse * 0.65;
      }

      // Einstein Closed-Universe Outer Rim Dark-Forest spacetime curvature distortion!
      if (uVoidFold > 0.01) {
        float rim = smoothstep(0.26, 0.85, dist);
        float wave = 0.5 + 0.5 * sin(dist * 28.0 - uTime * 7.5);
        vec3 foldTint = mix(vec3(0.24, 0.14, 0.68), vec3(0.42, 0.86, 1.0), wave * 0.45);
        col = mix(col, col * 0.8 + foldTint * 0.55, rim * uVoidFold * 0.68);
      }

      float vig = smoothstep(0.98, 0.28, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

function createJWSTSpikeTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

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

  drawRay(90, size * 0.49, 2.3, 0.96, '255, 232, 185');
  drawRay(30, size * 0.45, 2.0, 0.88, '185, 222, 255');
  drawRay(150, size * 0.45, 2.0, 0.88, '255, 226, 178');
  drawRay(0, size * 0.26, 1.2, 0.48, '185, 224, 255');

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

function createNebulaCloudTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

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

function gaussianRand() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function pickAstrophysicalStarColor(warmBias = 0.0, allowHAlpha = true) {
  const r = Math.random();
  if (r < 0.24 + warmBias * 0.45) {
    const t = Math.random();
    if (t < 0.45) return new THREE.Color(0xfff1d6);
    if (t < 0.8) return new THREE.Color(0xffd28f);
    return new THREE.Color(0xf5a96b);
  }
  if (allowHAlpha && r < 0.31 + warmBias * 0.25) {
    return new THREE.Color(0xe67da0);
  }
  const t = Math.random();
  if (t < 0.42) return new THREE.Color(0xf4f8ff);
  if (t < 0.78) return new THREE.Color(0xa6ceff);
  return new THREE.Color(0x74b0ff);
}

function sampleShannonWordGeometry() {
  const letters = ['S', 'H', 'A', 'N', 'N', 'O', 'N'];
  const weights = [0.84, 1.04, 1.02, 1.06, 1.06, 1.09, 1.06];
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const W = 1800;
  const H = 420;
  const marginX = 56;
  const usableW = W - marginX * 2;
  const worldSpanX = 15.6;
  const scale = worldSpanX / W;

  const edgePts = [];
  const fillPts = [];
  const letterBuckets = letters.map(() => []);
  const letterMasks = letters.map(() => null);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const fontSpec = '700 264px "Cinzel", "Times New Roman", Georgia, serif';

  let cursorX = marginX;
  letters.forEach((ch, lIdx) => {
    const slotW = (weights[lIdx] / totalWeight) * usableW;
    const centerX = cursorX + slotW * 0.5;
    cursorX += slotW;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, centerX, H * 0.52);

    const imgData = ctx.getImageData(0, 0, W, H).data;
    letterMasks[lIdx] = imgData;
    const step = 2;

    for (let y = step; y < H - step; y += step) {
      for (let x = step; x < W - step; x += step) {
        const a = imgData[(y * W + x) * 4 + 3];
        if (a < 110) continue;

        const aL = imgData[(y * W + (x - step)) * 4 + 3];
        const aR = imgData[(y * W + (x + step)) * 4 + 3];
        const aU = imgData[((y - step) * W + x) * 4 + 3];
        const aD = imgData[((y + step) * W + x) * 4 + 3];
        const isEdge = aL < 95 || aR < 95 || aU < 95 || aD < 95;

        const wx = (x - W * 0.5) * scale;
        const wy = (H * 0.5 - y) * scale + 0.25;
        const pt = { x: wx, y: wy, lIdx };

        if (isEdge) {
          edgePts.push(pt);
          letterBuckets[lIdx].push(pt);
        } else {
          fillPts.push(pt);
        }
      }
    }
  });

  const isSegmentOnStroke = (lIdx, p1, p2) => {
    const mask = letterMasks[lIdx];
    if (!mask) return true;
    const samples = 5;
    for (let s = 1; s < samples; s++) {
      const t = s / samples;
      const wx = p1.x + (p2.x - p1.x) * t;
      const wy = p1.y + (p2.y - p1.y) * t;
      const px = Math.round(wx / scale + W * 0.5);
      const py = Math.round(H * 0.5 - (wy - 0.25) / scale);
      let hit = false;
      for (let dy = -10; dy <= 10 && !hit; dy += 5) {
        for (let dx = -10; dx <= 10 && !hit; dx += 5) {
          const sx = px + dx;
          const sy = py + dy;
          if (sx >= 0 && sx < W && sy >= 0 && sy < H && mask[(sy * W + sx) * 4 + 3] > 60) {
            hit = true;
          }
        }
      }
      if (!hit) return false;
    }
    return true;
  };

  return { edgePts, fillPts, letterBuckets, isSegmentOnStroke };
}

function pickConstellationNodes(pts, k) {
  if (!pts || pts.length === 0) return [];
  const chosen = [pts[0]];
  while (chosen.length < k && chosen.length < pts.length) {
    let bestPt = pts[0];
    let bestMinDist = -1;
    const stride = Math.max(1, Math.floor(pts.length / 240));
    for (let i = 0; i < pts.length; i += stride) {
      const p = pts[i];
      let minD = Infinity;
      for (let j = 0; j < chosen.length; j++) {
        const dx = p.x - chosen[j].x;
        const dy = p.y - chosen[j].y;
        const d = dx * dx + dy * dy;
        if (d < minD) minD = d;
      }
      if (minD > bestMinDist) {
        bestMinDist = minD;
        bestPt = p;
      }
    }
    chosen.push(bestPt);
  }
  const ordered = [chosen.shift()];
  while (chosen.length > 0) {
    const last = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < chosen.length; i++) {
      const dx = chosen[i].x - last.x;
      const dy = chosen[i].y - last.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    ordered.push(chosen.splice(bestIdx, 1)[0]);
  }
  return ordered;
}

/**
 * Open-Universe Wandering Christmas Tree Ark Engine (Batch 1)
 * - Seamless 3D starship flight through deep space (Option A attitude + Scheme B keyboard)
 * - Cinema-grade procedural Jupiter with Newtonian gravity, Roche Limit & orbital debris
 * - Preserves all 42 classmate star ornaments, Captain Warp summon anywhere in space, & SHANNON Finale!
 */
export class AstralTreeScene {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.theme = MASTER_THEME;
    this.quality = options.quality === 'performance' ? 'performance' : 'cinematic';
    this.onTelemetryTick = options.onTelemetryTick || null;

    this.clock = new THREE.Clock();
    this.elapsed = 0;

    // Camera / interaction modes: 'flight' | 'cutscene' | 'shannon' | 'gameover'
    this.cameraMode = 'flight';
    this.isCutscene = false;
    this.isShannonMode = false;
    this.flightPaused = false;
    this.activeTimeline = null;
    this.cutsceneSkipCallback = null;

    this.starNodes = new Map();
    this.rosterCache = [];
    this.burstLife = 0;
    this.dangerPulse = 0;
    this.constellationLines = null;
    this.constellationMat = null;

    // Sun direction chosen so Jupiter spawns dramatically half-lit (Interstellar crescent angle!)
    this.sunDir = new THREE.Vector3(0.76, 0.24, 0.6).normalize();

    this._initRenderer();
    this._initScene();
    this._initRealMilkyWaySkybox();
    this._initSpaceWorld();
    this._initNebulaDustClouds();
    this._initGalacticStars();
    this._initJWSTSummitStar();
    this._initArkPropulsion();
    this._initCutsceneRig();
    this._initPostProcessing();
    this._bindResize();

    // Sample 3D SHANNON constellation targets
    this._assignShannonTargets();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!this.isShannonMode && !this.isCutscene) {
          this._assignShannonTargets();
        }
      });
    }

    requestAnimationFrame(() => this._animate());
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: this.quality === 'cinematic',
      powerPreference: 'high-performance',
      alpha: false,
    });
    const cap = this.quality === 'performance' ? 0.9 : 1.22;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, cap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
  }

  setQuality(quality) {
    this.quality = quality === 'performance' ? 'performance' : 'cinematic';
    const cap = this.quality === 'performance' ? 0.88 : 1.22;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, cap);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    const bloomScale = this.quality === 'performance' ? 0.35 : 0.5;
    this.bloomPass.setSize(Math.floor(window.innerWidth * bloomScale), Math.floor(window.innerHeight * bloomScale));
    this.bloomPass.strength = this.quality === 'performance' ? 0.32 : this.theme.three.bloomStrength;
    if (this.galaxyStarUniforms) this.galaxyStarUniforms.uPixelRatio.value = this.pixelRatio;
    if (this.nebulaUniforms) this.nebulaUniforms.uPixelRatio.value = this.pixelRatio;
    if (this.spaceEnv?.dustUniforms) this.spaceEnv.dustUniforms.uPixelRatio.value = this.pixelRatio;
    if (this.propulsion?.exhaustUniforms) this.propulsion.exhaustUniforms.uPixelRatio.value = this.pixelRatio;
    if (this.galacticNebulaField) this.galacticNebulaField.setPixelRatio(this.pixelRatio);
    if (this.shinkaiFinale) this.shinkaiFinale.setPixelRatio(this.pixelRatio);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.theme.three.bgColor);

    // Huge far plane (28000) so the entire 16,000-unit 360° nebula cosmos & distant wonders render cleanly!
    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.25, 28000);

    // TrackballControls kept solely for free 360° spinning in the SHANNON Grand Finale!
    this.controls = new TrackballControls(this.camera, this.canvas);
    this.controls.rotateSpeed = 2.6;
    this.controls.zoomSpeed = 1.15;
    this.controls.noPan = true;
    this.controls.staticMoving = false;
    this.controls.dynamicDampingFactor = 0.085;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 32.0;
    this.controls.enabled = false;

    // Flight Controller + Hierarchical Wandering Ark Rig:
    // arkGroup (world pos & yaw/pitch heading) -> arkAttitudeGroup (Option A upright/warp pitch + bank roll) -> galaxyGroup (Christmas tree)
    this.flight = new FlightController();

    this.arkGroup = new THREE.Group();
    this.arkGroup.position.copy(this.flight.position);
    this.arkGroup.quaternion.copy(this.flight.headingQuat);
    this.scene.add(this.arkGroup);

    this.arkAttitudeGroup = new THREE.Group();
    this.arkGroup.add(this.arkAttitudeGroup);

    this.galaxyGroup = new THREE.Group();
    this.arkAttitudeGroup.add(this.galaxyGroup);

    this.ornamentsGroup = new THREE.Group();
    this.galaxyGroup.add(this.ornamentsGroup);

    this.jwstSpikeTex = createJWSTSpikeTexture();
    this.nebulaCloudTex = createNebulaCloudTexture();
    this.glowTex = createSoftGlowTexture();
  }

  _initRealMilkyWaySkybox() {
    const loader = new THREE.TextureLoader();
    const skyTex = loader.load('./art/eso-milkyway.jpg');
    skyTex.colorSpace = THREE.SRGBColorSpace;
    skyTex.minFilter = THREE.LinearMipmapLinearFilter;
    skyTex.magFilter = THREE.LinearFilter;
    skyTex.anisotropy = 4;

    // Enlarged infinite skybox sphere that follows camera.position every frame
    const skyGeo = new THREE.SphereGeometry(13500, 48, 32);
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
          vec3 contrasted = pow(max(tex, vec3(0.0)), vec3(1.26)) * 0.85;
          vec3 graded = contrasted * vec3(0.80, 0.88, 1.14) + vec3(0.003, 0.005, 0.014);
          gl_FragColor = vec4(graded, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.rotation.z = 0.42;
    this.skyDome.rotation.y = 2.65;
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);
  }

  _initSpaceWorld() {
    this.spaceEnv = new SpaceEnvironment(this.scene, this.sunDir, this.pixelRatio, this.quality);
    // 20 colossal GPU-wrapped infinite streaming 3D volumetric nebulae spanning ALL 360° quadrants!
    this.galacticNebulaField = new GalacticNebulaField(this.scene, this.pixelRatio, this.quality);

    // 16 Monumental Celestial Landmarks across true 360° astronomical scale (including Earth homeport, Mars & Voyager Easter egg!)
    this.earthHome = new EarthHomeworldSystem(this.sunDir, this.quality);
    this.marsOutpost = new MarsOutpostSystem(this.sunDir, this.quality);
    this.jupiter = new JupiterSystem(this.sunDir, this.quality);
    this.saturn = new SaturnSystem(this.sunDir, this.quality);
    this.uranus = new UranusSystem(this.sunDir, this.quality);
    this.neptune = new NeptuneSystem(this.sunDir, this.quality);
    this.blackHole = new BlackHoleSystem(this.quality);
    this.pulsar = new PulsarSystem(this.quality);
    this.pillarsNebula = new NebulaWonderSystem(this.quality);
    this.binaryHypergiant = new BinaryHypergiantSystem(this.quality);
    this.supernovaRemnant = new SupernovaRemnantSystem(this.quality);
    this.helixEye = new HelixEyeSystem(this.quality);
    this.dysonSphere = new DysonSphereSystem(this.quality);
    this.rogueCryoWorld = new RogueCryoWorldSystem(this.sunDir, this.quality);
    this.voyagerMonument = new VoyagerMonumentSystem(this.quality);
    this.omegaGate = new WormholeGateSystem(this.quality);

    this.celestialSystems = [
      this.earthHome,
      this.marsOutpost,
      this.jupiter,
      this.saturn,
      this.uranus,
      this.neptune,
      this.pillarsNebula,
      this.binaryHypergiant,
      this.blackHole,
      this.pulsar,
      this.supernovaRemnant,
      this.helixEye,
      this.dysonSphere,
      this.rogueCryoWorld,
      this.voyagerMonument,
      this.omegaGate,
    ];
    this.celestialSystems.forEach((sys) => this.scene.add(sys.group));

    // Einstein Finite-Unbounded Closed Universe Constants (prevents flying lost into empty infinity!)
    this.cosmosCenter = new THREE.Vector3(0, 0, -1400);
    this.cosmosWarnRadius = 6100;
    this.cosmosFoldRadius = 7500;

    // Conditional Planetary Landing state machine
    this.landingLockProgress = 0;
    this.landingTargetSys = null;
    this.landingTargetSite = null;
    this.landingCooldown = 0;
    this.landedSys = null;
    this.landedSite = null;
    this.landedOrbitAngle = 0;
    this._landedFrame = null;

    // 3A Non-scripted Deep-Space Dynamic Encounter Director
    this.encounters = new DynamicEncounterDirector(this.scene, this.sunDir, this.celestialSystems, this.quality);

    // Stage 4 Scheme B Quest State (controls hidden Wormhole seal & Helix Eye Calibration)
    this.questState = {
      hasAres: false,
      hasNova: false,
      keyCount: 0,
      helixCalibrated: false,
      wormholeUnlocked: false,
    };
    this.omegaGate?.setUnlocked(false);
    this.helixEye?.setCalibrationState(false, false);
  }

  setQuestState(gameState) {
    if (!gameState) return;
    const hasAres = !!gameState.hasSingularityKey?.('ares');
    const hasNova = !!gameState.hasSingularityKey?.('nova');
    const keyCount = gameState.singularityKeyCount || 0;
    const helixCalibrated = !!gameState.helixCalibrated;
    const wormholeUnlocked = !!gameState.wormholeUnlocked;

    this.questState = { hasAres, hasNova, keyCount, helixCalibrated, wormholeUnlocked };
    this.helixEye?.setCalibrationState(keyCount >= 2 && !helixCalibrated, helixCalibrated);
    this.omegaGate?.setUnlocked(wormholeUnlocked);
  }

  setThermalFX(frostVal = 0, heatVal = 0) {
    if (this.chromaticPass?.uniforms?.uFrostIntensity) {
      this.chromaticPass.uniforms.uFrostIntensity.value = THREE.MathUtils.clamp(frostVal, 0, 1);
    }
    if (this.chromaticPass?.uniforms?.uHeatIntensity) {
      this.chromaticPass.uniforms.uHeatIntensity.value = THREE.MathUtils.clamp(heatVal, 0, 1);
    }
  }

  triggerManualEncounter(options = {}) {
    if (!this.encounters) return null;
    const opts = typeof options === 'string' ? { preferredType: options } : options || {};
    return this.encounters.triggerRandomEncounter(
      this.flight.position,
      this.flight.forwardDir,
      this.flight.rightDir,
      this.flight.upDir,
      opts
    );
  }

  setFrostIntensity(val) {
    if (this.chromaticPass?.uniforms?.uFrostIntensity) {
      this.chromaticPass.uniforms.uFrostIntensity.value = THREE.MathUtils.clamp(val, 0, 1);
    }
  }

  _initArkPropulsion() {
    this.propulsion = new ArkPropulsionRig(this.galaxyGroup, this.pixelRatio);
  }

  _initNebulaDustClouds() {
    const diskClouds = 140;
    const treeClouds = 260;
    const total = diskClouds + treeClouds;
    this.nebulaTotal = total;

    const positions = new Float32Array(total * 3);
    const targetPos = new Float32Array(total * 3);
    const explodeDirs = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const alphas = new Float32Array(total);
    const speeds = new Float32Array(total);
    const phases = new Float32Array(total);

    const colGoldDust = new THREE.Color(0xe09a4a);
    const colAmberCore = new THREE.Color(0xffc872);
    const colO3Blue = new THREE.Color(0x2884c8);
    const colDeepCyan = new THREE.Color(0x42b6e6);
    const colHAlpha = new THREE.Color(0xd1527c);

    let idx = 0;
    for (let i = 0; i < diskClouds; i++) {
      const arm = i % 4;
      const rNorm = Math.pow(Math.random(), 0.72);
      const r = 0.25 + rNorm * 5.8;
      const spiralAngle = (arm * Math.PI) / 2 + Math.log(r + 0.35) * 3.15 + gaussianRand() * 0.24;
      const y = -3.45 + gaussianRand() * (0.24 * (1.0 - rNorm * 0.55));
      const px = Math.cos(spiralAngle) * r;
      const pz = Math.sin(spiralAngle) * r;

      positions[idx * 3] = px;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = pz;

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

      const dir = new THREE.Vector3(px, y + 1.0, pz).normalize().multiplyScalar(5.5 + Math.random() * 7.5);
      explodeDirs[idx * 3] = dir.x;
      explodeDirs[idx * 3 + 1] = dir.y;
      explodeDirs[idx * 3 + 2] = dir.z;
      idx++;
    }

    for (let i = 0; i < treeClouds; i++) {
      const arm = i % 3;
      const u = Math.pow(Math.random(), 0.88);
      const y = -3.25 + u * 7.65;
      const baseR = Math.pow(1.0 - u, 0.9) * 3.55 + 0.08;
      const turns = 4.15;
      const angle = (arm * Math.PI * 2) / 3 + u * Math.PI * 2 * turns + gaussianRand() * 0.26;
      const r = Math.max(0.05, baseR + gaussianRand() * (0.3 * (1.0 - u * 0.65)));

      const px = Math.cos(angle) * r;
      const py = y + gaussianRand() * 0.16;
      const pz = Math.sin(angle) * r;
      positions[idx * 3] = px;
      positions[idx * 3 + 1] = py;
      positions[idx * 3 + 2] = pz;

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

      const dir = new THREE.Vector3(px, py * 0.7, pz).normalize().multiplyScalar(5.0 + Math.random() * 8.5);
      explodeDirs[idx * 3] = dir.x;
      explodeDirs[idx * 3 + 1] = dir.y;
      explodeDirs[idx * 3 + 2] = dir.z;
      idx++;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPos, 3));
    geo.setAttribute('aExplodeDir', new THREE.BufferAttribute(explodeDirs, 3));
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
      uImplode: { value: 0.0 },
      uExplode: { value: 0.0 },
      uMorph: { value: 0.0 },
      uSpinScale: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: this.nebulaUniforms,
      vertexShader: /* glsl */ `
        attribute vec3 aTargetPos;
        attribute vec3 aExplodeDir;
        attribute float aSize;
        attribute float aAlpha;
        attribute float aSpeed;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uEnergy;
        uniform float uImplode;
        uniform float uExplode;
        uniform float uMorph;
        uniform float uSpinScale;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRot;

        void main() {
          vColor = color;
          vAlpha = aAlpha * uEnergy * mix(1.0, 0.58, uMorph);
          vRot = aPhase + uTime * 0.06;

          vec3 treeP = position;
          float ang = uTime * aSpeed * uSpinScale;
          float c = cos(ang);
          float s = sin(ang);
          treeP.xz = mat2(c, -s, s, c) * treeP.xz;

          vec3 pinchAxis = vec3(0.0, treeP.y * 0.35 + 0.5, 0.0);
          treeP = mix(treeP, pinchAxis, uImplode * 0.72);

          vec3 p = mix(treeP, aTargetPos, uMorph);
          p += aExplodeDir * uExplode;
          float midSwirl = sin(uMorph * 3.14159265) * 1.65;
          float sc = cos(midSwirl);
          float ss = sin(midSwirl);
          p.xz = mat2(sc, -ss, ss, sc) * p.xz;

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * 310.0 * uPixelRatio / max(4.0, -mvPos.z);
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
    this.nebulaPoints.frustumCulled = false;
    this.galaxyGroup.add(this.nebulaPoints);
  }

  _initGalacticStars() {
    const diskCount = 7500;
    const treeCount = 13000;
    const total = diskCount + treeCount;
    this.starTotal = total;

    const positions = new Float32Array(total * 3);
    const targetPos = new Float32Array(total * 3);
    const explodeDirs = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const speeds = new Float32Array(total);
    const phases = new Float32Array(total);
    const brightFlags = new Float32Array(total);
    const delays = new Float32Array(total);

    let idx = 0;

    for (let i = 0; i < diskCount; i++) {
      const isBulge = i < 1300;
      let x, y, z, rNorm;

      if (isBulge) {
        const r = Math.abs(gaussianRand()) * 0.72;
        const a = Math.random() * Math.PI * 2;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = -3.45 + gaussianRand() * (0.28 * Math.exp(-r * 0.9));
        rNorm = Math.min(1, r / 6.5);
      } else {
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

      speeds[idx] = 0.042 + (1.0 - rNorm) * 0.095;
      phases[idx] = Math.random() * Math.PI * 2;
      delays[idx] = Math.random() * 0.28;

      const dir = new THREE.Vector3(x + gaussianRand() * 0.5, y + 1.8 + gaussianRand(), z + gaussianRand() * 0.5)
        .normalize()
        .multiplyScalar(4.8 + Math.random() * 9.5);
      explodeDirs[idx * 3] = dir.x;
      explodeDirs[idx * 3 + 1] = dir.y;
      explodeDirs[idx * 3 + 2] = dir.z;
      idx++;
    }

    for (let i = 0; i < treeCount; i++) {
      const u = Math.pow(Math.random(), 0.86);
      const yBase = -3.3 + u * 7.82;
      const arm = i % 3;
      const turns = 4.35;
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

      const px = Math.cos(angle) * r;
      const pz = Math.sin(angle) * r;
      positions[idx * 3] = px;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = pz;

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
      delays[idx] = Math.random() * 0.28;

      const dir = new THREE.Vector3(px + gaussianRand() * 0.5, y * 0.7 + gaussianRand(), pz + gaussianRand() * 0.5)
        .normalize()
        .multiplyScalar(4.5 + Math.random() * 10.5);
      explodeDirs[idx * 3] = dir.x;
      explodeDirs[idx * 3 + 1] = dir.y;
      explodeDirs[idx * 3 + 2] = dir.z;
      idx++;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPos, 3));
    geo.setAttribute('aExplodeDir', new THREE.BufferAttribute(explodeDirs, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aBright', new THREE.BufferAttribute(brightFlags, 1));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

    this.galaxyStarUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uEnergy: { value: 1.0 },
      uImplode: { value: 0.0 },
      uExplode: { value: 0.0 },
      uMorph: { value: 0.0 },
      uSpinScale: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: this.galaxyStarUniforms,
      vertexShader: /* glsl */ `
        attribute vec3 aTargetPos;
        attribute vec3 aExplodeDir;
        attribute float aSize;
        attribute float aSpeed;
        attribute float aPhase;
        attribute float aBright;
        attribute float aDelay;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uEnergy;
        uniform float uImplode;
        uniform float uExplode;
        uniform float uMorph;
        uniform float uSpinScale;

        varying vec3 vColor;
        varying float vTwinkle;
        varying float vBright;

        void main() {
          vColor = color;
          vBright = aBright;

          vec3 treeP = position;
          float ang = uTime * aSpeed * uSpinScale;
          float c = cos(ang);
          float s = sin(ang);
          treeP.xz = mat2(c, -s, s, c) * treeP.xz;

          vec3 pinchTarget = vec3(0.0, treeP.y * 0.25 + 0.65, 0.0);
          treeP = mix(treeP, pinchTarget, uImplode * 0.82);

          float localMorph = clamp((uMorph * (1.0 + 0.28) - aDelay), 0.0, 1.0);
          float smoothM = localMorph * localMorph * (3.0 - 2.0 * localMorph);

          vec3 shannonP = aTargetPos;
          shannonP.y += sin(uTime * 0.85 + aPhase * 3.0) * 0.025 * smoothM;
          shannonP.z += cos(uTime * 0.65 + aPhase * 2.0) * 0.02 * smoothM;

          vec3 p = mix(treeP, shannonP, smoothM);

          float swirl = sin(smoothM * 3.14159265) * 2.35;
          float sc = cos(swirl);
          float ss = sin(swirl);
          p.xz = mat2(sc, -ss, ss, sc) * p.xz;
          p += aExplodeDir * uExplode;

          float scin = sin(uTime * (1.8 + aBright * 2.2) + aPhase * 5.0) * 0.5 + 0.5;
          vTwinkle = mix(0.68, 1.08, scin);

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          float perspectiveScale = 15.5 / max(2.8, -mvPos.z);
          float morphCrisp = mix(1.0, 0.92, smoothM);
          gl_PointSize = max(1.15, aSize * uPixelRatio * perspectiveScale * uEnergy * morphCrisp);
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

          float core = exp(-d * d * 42.0);
          float halo = exp(-d * 6.5) * 0.45;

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
    this.galaxyStarPoints.frustumCulled = false;
    this.galaxyGroup.add(this.galaxyStarPoints);
  }

  _assignShannonTargets() {
    const { edgePts, fillPts, letterBuckets, isSegmentOnStroke } = sampleShannonWordGeometry();
    if (edgePts.length === 0) return;

    const starTargetAttr = this.galaxyStarPoints.geometry.attributes.aTargetPos;
    const wordStarCount = Math.floor(this.starTotal * 0.77);

    for (let i = 0; i < this.starTotal; i++) {
      if (i < wordStarCount) {
        const useEdge = i % 9 < 5 || fillPts.length === 0;
        const pool = useEdge ? edgePts : fillPts;
        const pt = pool[Math.floor(Math.random() * pool.length)];
        const jitterXY = useEdge ? 0.03 : 0.052;
        const depthZ = useEdge ? gaussianRand() * 0.16 : gaussianRand() * 0.32;
        starTargetAttr.setXYZ(i, pt.x + gaussianRand() * jitterXY, pt.y + gaussianRand() * jitterXY, depthZ);
      } else {
        const a = Math.random() * Math.PI * 2;
        const rx = 8.8 + Math.pow(Math.random(), 0.7) * 5.2;
        const ry = 2.7 + Math.pow(Math.random(), 0.75) * 3.4;
        const z = gaussianRand() * 3.4;
        starTargetAttr.setXYZ(i, Math.cos(a) * rx, Math.sin(a) * ry + 0.25, z);
      }
    }
    starTargetAttr.needsUpdate = true;

    const nebTargetAttr = this.nebulaPoints.geometry.attributes.aTargetPos;
    for (let i = 0; i < this.nebulaTotal; i++) {
      if (i < Math.floor(this.nebulaTotal * 0.65)) {
        const pt = edgePts[Math.floor(Math.random() * edgePts.length)];
        nebTargetAttr.setXYZ(i, pt.x + gaussianRand() * 0.28, pt.y + gaussianRand() * 0.28, gaussianRand() * 0.55 - 0.3);
      } else {
        const a = Math.random() * Math.PI * 2;
        nebTargetAttr.setXYZ(i, Math.cos(a) * (8.8 + Math.random() * 4.5), Math.sin(a) * (2.8 + Math.random() * 2.6) + 0.25, gaussianRand() * 2.8 - 1.0);
      }
    }
    nebTargetAttr.needsUpdate = true;

    this.shannonLetterBuckets = letterBuckets;
    this.shannonStrokeCheck = isSegmentOnStroke;
    this._assignClassmateShannonAnchors();
  }

  _assignClassmateShannonAnchors() {
    if (!this.shannonLetterBuckets || this.starNodes.size === 0) return;

    const nodes = Array.from(this.starNodes.values());
    const total = nodes.length;
    const perLetterBase = Math.floor(total / 7);
    const remainder = total % 7;

    const linePositions = [];
    let nodeCursor = 0;

    for (let lIdx = 0; lIdx < 7; lIdx++) {
      const count = perLetterBase + (lIdx < remainder ? 1 : 0);
      const verts = pickConstellationNodes(this.shannonLetterBuckets[lIdx], count);
      const letterNodes = [];

      for (let k = 0; k < count && nodeCursor < total; k++) {
        const node = nodes[nodeCursor++];
        const v = verts[k % Math.max(1, verts.length)] || { x: (lIdx - 3) * 2.1, y: 0.25 };
        node.shannonPos = new THREE.Vector3(v.x, v.y, (k % 2 === 0 ? 0.14 : -0.1) + gaussianRand() * 0.05);
        letterNodes.push(node);
      }

      for (let a = 0; a < letterNodes.length; a++) {
        for (let b = a + 1; b < letterNodes.length; b++) {
          const pA = letterNodes[a].shannonPos;
          const pB = letterNodes[b].shannonPos;
          const dist = Math.hypot(pA.x - pB.x, pA.y - pB.y);
          if (dist < 2.2 && (!this.shannonStrokeCheck || this.shannonStrokeCheck(lIdx, pA, pB))) {
            linePositions.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
          }
        }
      }
    }

    if (this.constellationLines) {
      this.galaxyGroup.remove(this.constellationLines);
      this.constellationLines.geometry.dispose();
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    if (!this.constellationMat) {
      this.constellationMat = new THREE.LineBasicMaterial({
        color: 0xffe49e,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    }
    this.constellationLines = new THREE.LineSegments(lineGeo, this.constellationMat);
    this.galaxyGroup.add(this.constellationLines);
  }

  _initJWSTSummitStar() {
    this.summitGroup = new THREE.Group();
    this.summitGroup.position.set(0, 4.65, 0);
    this.galaxyGroup.add(this.summitGroup);

    this.summitSpikeMat = new THREE.SpriteMaterial({
      map: this.jwstSpikeTex,
      color: 0xfff6e0,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.summitSpikeSprite = new THREE.Sprite(this.summitSpikeMat);
    this.summitSpikeSprite.scale.set(3.25, 3.25, 1);
    this.summitGroup.add(this.summitSpikeSprite);

    this.summitCoronaMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xffd78a,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.summitCorona = new THREE.Sprite(this.summitCoronaMat);
    this.summitCorona.scale.set(1.9, 1.9, 1);
    this.summitGroup.add(this.summitCorona);
  }

  _initCutsceneRig() {
    // Anchor cutscene rig INSIDE arkGroup so comet summons, shockwaves, and bursts happen seamlessly wherever the ship is in the universe!
    this.cutsceneGroup = new THREE.Group();
    this.arkGroup.add(this.cutsceneGroup);

    const streakCount = 220;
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

    const burstCount = 640;
    const bPos = new Float32Array(burstCount * 3);
    this.burstVelocities = new Float32Array(burstCount * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    this.burstMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: 0xffdf80,
      size: 0.42,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstParticles = new THREE.Points(burstGeo, this.burstMat);
    this.burstParticles.frustumCulled = false;
    this.cutsceneGroup.add(this.burstParticles);

    // Makoto Shinkai Starlight Anime Finale Rig (Watercolor Aurora + Split Twin Comet + Shooting Stars + Wish Fireflies)
    this.shinkaiFinale = new ShinkaiFinaleRig(this.cutsceneGroup, this.pixelRatio, this.quality);
  }

  _initPostProcessing() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const bloomScale = this.quality === 'performance' ? 0.35 : 0.5;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(w * bloomScale), Math.floor(h * bloomScale)),
      this.quality === 'performance' ? 0.32 : this.theme.three.bloomStrength,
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
      const bloomScale = this.quality === 'performance' ? 0.35 : 0.5;
      this.bloomPass.setSize(Math.floor(w * bloomScale), Math.floor(h * bloomScale));
      this.controls.handleResize();
    });
  }

  setFlightPaused(paused) {
    this.flightPaused = paused;
    this.flight.enabled = !paused && this.cameraMode === 'flight';
    if (paused) this.flight.clearInputs();
  }

  setRenderPaused(paused) {
    this.renderPaused = !!paused;
  }

  /**
   * Positions the ship right on approach to Mars Outpost so the host can test/demo Mars EVA quickly.
   */
  warpNearMarsApproach() {
    if (!this.marsOutpost) return;
    this.resetShipForNewRun();
    const site = this.marsOutpost.getLandingSite();
    const approachPos = site.worldPos.clone().addScaledVector(site.surfaceNormal, 84);
    this.flight.position.copy(approachPos);
    const lookDir = new THREE.Vector3().subVectors(site.worldPos, approachPos).normalize();
    this.flight.headingQuat.setFromUnitVectors(new THREE.Vector3(0, 0, -1), lookDir);
    this.flight._syncBasis();
    this.flight.velocity.copy(lookDir).multiplyScalar(32);
    this.flight.cruiseThrottleMult = 0.75;
    this.flight.camPos
      .copy(approachPos)
      .addScaledVector(this.flight.forwardDir, -22)
      .addScaledVector(this.flight.upDir, 5.2);
    this.flight.camLookAt.copy(site.worldPos);
    this.arkGroup.position.copy(approachPos);
    this.arkGroup.quaternion.copy(this.flight.headingQuat);
  }

  /**
   * Positions the ship right in front of the Helix Eye ("Eye of God") Nebula for quick Stage 4 calibration testing.
   */
  warpNearHelixEyeApproach() {
    if (!this.helixEye) return;
    this.resetShipForNewRun();
    const eyePos = this.helixEye.position.clone();
    const dirToCenter = new THREE.Vector3(0, 0, -900).sub(eyePos).normalize();
    const startPos = eyePos.clone().addScaledVector(dirToCenter, 360);
    this.flight.position.copy(startPos);
    const lookDir = new THREE.Vector3().subVectors(eyePos, startPos).normalize();
    this.flight.headingQuat.setFromUnitVectors(new THREE.Vector3(0, 0, -1), lookDir);
    this.flight._syncBasis();
    this.flight.velocity.copy(lookDir).multiplyScalar(42);
    this.flight.cruiseThrottleMult = 1.0;
    this.flight.camPos
      .copy(startPos)
      .addScaledVector(this.flight.forwardDir, -24)
      .addScaledVector(this.flight.upDir, 5.4);
    this.flight.camLookAt.copy(eyePos);
    this.arkGroup.position.copy(startPos);
    this.arkGroup.quaternion.copy(this.flight.headingQuat);
  }

  /**
   * Positions the ship right on approach to Supernova Remnant SN-2027 Alien Citadel for instant testing/demo.
   */
  warpNearSupernovaApproach() {
    if (!this.supernovaRemnant?.getLandingSite) return;
    this.resetShipForNewRun();
    const site = this.supernovaRemnant.getLandingSite();
    const approachPos = site.worldPos.clone().addScaledVector(site.surfaceNormal, 108);
    this.flight.position.copy(approachPos);
    const lookDir = new THREE.Vector3().subVectors(site.worldPos, approachPos).normalize();
    this.flight.headingQuat.setFromUnitVectors(new THREE.Vector3(0, 0, -1), lookDir);
    this.flight._syncBasis();
    this.flight.velocity.copy(lookDir).multiplyScalar(34);
    this.flight.cruiseThrottleMult = 0.75;
    this.flight.camPos
      .copy(approachPos)
      .addScaledVector(this.flight.forwardDir, -24)
      .addScaledVector(this.flight.upDir, 5.6);
    this.flight.camLookAt.copy(site.worldPos);
    this.arkGroup.position.copy(approachPos);
    this.arkGroup.quaternion.copy(this.flight.headingQuat);
  }

  /**
   * Positions the ship right in front of the Helix Eye ("Eye of God") Nebula for quick Stage 4 calibration testing.
   */
  warpNearHelixEyeApproach() {
    if (!this.helixEye) return;
    this.resetShipForNewRun();
    const eyePos = this.helixEye.position.clone();
    const dirToCenter = new THREE.Vector3(0, 0, -900).sub(eyePos).normalize();
    const startPos = eyePos.clone().addScaledVector(dirToCenter, 360);
    this.flight.position.copy(startPos);
    const lookDir = new THREE.Vector3().subVectors(eyePos, startPos).normalize();
    this.flight.headingQuat.setFromUnitVectors(new THREE.Vector3(0, 0, -1), lookDir);
    this.flight._syncBasis();
    this.flight.velocity.copy(lookDir).multiplyScalar(42);
    this.flight.cruiseThrottleMult = 1.0;
    this.flight.camPos
      .copy(startPos)
      .addScaledVector(this.flight.forwardDir, -24)
      .addScaledVector(this.flight.upDir, 5.4);
    this.flight.camLookAt.copy(eyePos);
    this.arkGroup.position.copy(startPos);
    this.arkGroup.quaternion.copy(this.flight.headingQuat);
  }

  resetShipForNewRun() {
    this.cancelCutscene();
    this.isShannonMode = false;
    this.cameraMode = 'flight';
    this.flightPaused = false;
    this.flight.enabled = true;
    this.controls.enabled = false;

    // Restore Ark particle state cleanly after any hull breach or finale
    this.galaxyStarUniforms.uExplode.value = 0;
    this.galaxyStarUniforms.uImplode.value = 0;
    this.galaxyStarUniforms.uMorph.value = 0;
    this.galaxyStarUniforms.uSpinScale.value = 1.0;
    this.galaxyStarUniforms.uEnergy.value = 1.0;
    this.nebulaUniforms.uExplode.value = 0;
    this.nebulaUniforms.uImplode.value = 0;
    this.nebulaUniforms.uMorph.value = 0;
    this.nebulaUniforms.uSpinScale.value = 1.0;
    this.nebulaUniforms.uEnergy.value = 1.0;
    this.summitSpikeMat.opacity = 1.0;
    this.summitCoronaMat.opacity = 0.48;
    if (this.constellationMat) this.constellationMat.opacity = 0;
    this.propulsion.setVisible(true);
    this.dangerPulse = 0;
    this.chromaticPass.uniforms.uDangerPulse.value = 0;
    this.chromaticPass.uniforms.uFrostIntensity.value = 0;
    this.chromaticPass.uniforms.uHeatIntensity.value = 0;
    this.chromaticPass.uniforms.uSolarFlare.value = 0;
    this.chromaticPass.uniforms.uGammaGlitch.value = 0;
    this.chromaticPass.uniforms.uVoidFold.value = 0;
    this.landingLockProgress = 0;
    this.landingTargetSys = null;
    this.landingTargetSite = null;
    this.landingCooldown = 0;
    this.landedSys = null;
    this.landedSite = null;
    this._landedFrame = null;
    this.celestialSystems?.forEach((s) => s.resetLandingState?.());
    this.shinkaiFinale?.reset();
    this.encounters?.reset();
    this.omegaGate?.resetCooldown();
    this._setSanctuaryBackdropMode(false);

    this.flight.resetToSpawn();
    this.camera.up.set(0, 1, 0);
    this.arkGroup.position.copy(this.flight.position);
    this.arkGroup.quaternion.copy(this.flight.headingQuat);
    this.arkAttitudeGroup.rotation.set(-this.flight.treePitchTilt, 0, 0);
  }

  triggerShieldHitFX(isHeavy = false, knockback = null) {
    this.propulsion.triggerShieldImpact(isHeavy);
    this.flight.addCameraShake(isHeavy ? 1.85 : 0.95);
    if (knockback) this.flight.applyKnockback(knockback);
    this.dangerPulse = 1.0;
    this._triggerBurst(new THREE.Vector3(0, 0.5, 0), isHeavy ? 0xff4c66 : 0x7ce4ff, isHeavy ? 1.1 : 0.6);
  }

  /**
   * Dramatic Cinema Hull Breach & Structural Disintegration for Game Over!
   */
  playHullBreachSequence() {
    this.cancelCutscene();
    this.cameraMode = 'gameover';
    this.flight.enabled = false;
    this.flight.clearInputs();
    this.flight.addCameraShake(2.5);
    this.propulsion.triggerShieldImpact(true);
    this.propulsion.setVisible(false);

    this._triggerBurst(new THREE.Vector3(0, 0.5, 0), 0xff4f5e, 1.9);

    const tl = gsap.timeline();
    this.activeTimeline = tl;

    this.shockRing1.position.set(0, 0.5, 0);
    this.shockRing2.position.set(0, 0.5, 0);
    this.shockRing1.scale.set(0.4, 0.4, 0.4);
    this.shockRing2.scale.set(0.4, 0.4, 0.4);
    this.shockMat1.color.setHex(0xff4258);
    this.shockMat2.color.setHex(0xffb86c);

    tl.fromTo(this.shockMat1, { opacity: 0.95 }, { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0);
    tl.fromTo(this.shockMat2, { opacity: 0.85 }, { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0);
    tl.to(this.shockRing1.scale, { x: 28, y: 28, z: 28, duration: 1.4, ease: 'power3.out' }, 0);
    tl.to(this.shockRing2.scale, { x: 22, y: 22, z: 22, duration: 1.6, ease: 'power3.out' }, 0);

    // Scatter stars outward & dim power down
    tl.to(this.galaxyStarUniforms.uExplode, { value: 0.78, duration: 1.8, ease: 'power3.out' }, 0);
    tl.to(this.nebulaUniforms.uExplode, { value: 0.9, duration: 1.8, ease: 'power3.out' }, 0);
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 0.35, duration: 2.0, ease: 'power2.out' }, 0.25);
    tl.to(this.nebulaUniforms.uEnergy, { value: 0.25, duration: 2.0, ease: 'power2.out' }, 0.25);
    tl.to(this.summitSpikeMat, { opacity: 0.08, duration: 1.2 }, 0);
    tl.to(this.summitCoronaMat, { opacity: 0.05, duration: 1.2 }, 0);

    this.chromaticPass.uniforms.uGlowColor.value.setHex(0xff384c);
    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 0.95 }, { value: 0.0, duration: 1.15, ease: 'power2.out' }, 0);
    tl.fromTo(this.chromaticPass.uniforms.uAberration, { value: 0.032 }, { value: 0.005, duration: 1.8, ease: 'power2.out' }, 0);
    tl.to(this.chromaticPass.uniforms.uDangerPulse, { value: 0.72, duration: 0.45 }, 0);
    tl.to(this.bloomPass, { strength: 1.15, threshold: 0.48, duration: 0.25 }, 0);
    tl.to(this.bloomPass, { strength: this.theme.three.bloomStrength, threshold: this.theme.three.bloomThreshold, duration: 1.8 }, 0.4);
  }

  rebuildStarNodes(roster, litIdSet = new Set()) {
    this.rosterCache = roster;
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
        shannonPos: pos.clone(),
        explodeVec: new THREE.Vector3(pos.x, pos.y * 0.65, pos.z).normalize().multiplyScalar(5.5 + Math.random() * 5.0),
        lit: isLit,
        baseScale,
        speed: 0.058 + adjustedU * 0.068,
        phase: Math.random() * Math.PI * 2,
      });
    });

    this._assignClassmateShannonAnchors();
  }

  illuminateMember(memberId, withBurst = true) {
    const node = this.starNodes.get(memberId);
    if (!node) return;
    node.lit = true;
    const litHex = this.theme.three.litNodeColor;
    const c = new THREE.Color(litHex);

    node.sprite.material.map = this.jwstSpikeTex;
    node.sprite.material.needsUpdate = true;
    gsap.to(node.sprite.material.color, { r: c.r, g: c.g, b: c.b, duration: 0.55 });
    gsap.to(node.sprite.material, { opacity: 0.98, duration: 0.55 });

    const targetScale = this.isShannonMode ? 0.92 : 1.24;
    node.baseScale = targetScale;
    gsap.fromTo(
      node.sprite.scale,
      { x: targetScale * 2.2, y: targetScale * 2.2 },
      { x: targetScale, y: targetScale, duration: 0.85, ease: 'elastic.out(1, 0.55)' }
    );

    if (withBurst) {
      this._triggerBurst(node.sprite.position.clone(), litHex, 0.5);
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

  /**
   * Smart clutter-free 360° Celestial Waypoints:
   * - Shows ALL on-screen landmarks (dimming very distant ones cleanly for cinematic depth)
   * - For off-screen edge arrows, displays ONLY the 3 nearest landmarks + the golden OMEGA GATE!
   */
  getProjectedWaypoints() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const margin = 64;
    const shipPos = this.flight.position;
    const onScreen = [];
    const offScreen = [];

    const qs = this.questState || {};

    for (const sys of this.celestialSystems) {
      const distUnits = shipPos.distanceTo(sys.position);
      const isWormhole = sys.id === 'omega_gate';

      // SCHEME B: Hide Omega Wormhole from radar completely until unlocked, unless visually approached up close!
      if (isWormhole && !qs.wormholeUnlocked && distUnits > 2400) {
        continue;
      }

      const altKm = Math.max(0, (distUnits - sys.radius) * 420);
      const p = sys.position.clone().project(this.camera);
      const isBehind = p.z > 1;

      let sx = (p.x * 0.5 + 0.5) * w;
      let sy = (-p.y * 0.5 + 0.5) * h;

      if (isBehind) {
        sx = w - sx;
        sy = h - sy;
      }

      const offscreen = isBehind || sx < margin || sx > w - margin || sy < margin || sy > h - margin;

      // Never pin the still-secret sealed wormhole to off-screen edge arrows!
      if (isWormhole && !qs.wormholeUnlocked && offscreen) {
        continue;
      }

      if (offscreen) {
        const dx = sx - w * 0.5;
        const dy = sy - h * 0.5;
        const ang = Math.atan2(dy, dx);
        const rx = w * 0.5 - margin;
        const ry = h * 0.5 - margin;
        const scale = Math.min(Math.abs(rx / (Math.cos(ang) || 0.0001)), Math.abs(ry / (Math.sin(ang) || 0.0001)));
        sx = w * 0.5 + Math.cos(ang) * scale;
        sy = h * 0.5 + Math.sin(ang) * scale;
      }

      // Dynamic Quest Objective Waypoint Highlighting
      let displayName = sys.name;
      let wpColor = sys.waypointColor || '#f5d58a';
      let isGoal = false;

      if (isWormhole) {
        if (qs.wormholeUnlocked) {
          displayName = '✦ 最终关卡：香农虫洞星门 · OMEGA GATE';
          wpColor = '#ffe285';
          isGoal = true;
        } else {
          displayName = '❖ 未知封印巨构 · ???';
          wpColor = '#9b88cc';
          isGoal = false;
        }
      } else if (sys.id === 'helix_eye' && qs.keyCount >= 2 && !qs.helixCalibrated) {
        displayName = '👁 上帝之眼 · 时空校准目标';
        wpColor = '#6effd8';
        isGoal = true;
      } else if (sys.id === 'mars_outpost' && !qs.hasAres) {
        displayName = '🔑 火星前哨 · 夺取赤穹密钥';
        wpColor = '#ff9d62';
        isGoal = true;
      } else if (sys.id === 'supernova_remnant' && !qs.hasNova) {
        displayName = '🔑 超新星外星要塞 · 夺取原初密钥';
        wpColor = '#ff6ab4';
        isGoal = true;
      }

      const wp = {
        id: sys.id,
        name: displayName,
        color: wpColor,
        isGoal,
        isLandable: !!sys.isLandable,
        isFar: distUnits > 2600 && !isGoal,
        distUnits,
        altKm,
        x: sx,
        y: sy,
        offscreen,
        angleRad: Math.atan2(sy - h * 0.5, sx - w * 0.5),
      };

      if (offscreen) offScreen.push(wp);
      else onScreen.push(wp);
    }

    offScreen.sort((a, b) => a.distUnits - b.distUnits);
    const keptOff = [];
    for (const wp of offScreen) {
      if (wp.isGoal || keptOff.length < 3) {
        keptOff.push(wp);
      }
    }
    return [...onScreen, ...keptOff];
  }

  _triggerBurst(localOrigin, colorHex, power = 1.0) {
    const posAttr = this.burstParticles.geometry.attributes.position;
    const count = posAttr.count;
    for (let i = 0; i < count; i++) {
      posAttr.setXYZ(i, localOrigin.x, localOrigin.y, localOrigin.z);
      const speed = (2.8 + Math.random() * 8.6) * power;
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

  /**
   * Computes a world-space camera offset relative to the Ark's current location & heading.
   */
  _arkLocalToWorld(x, y, z) {
    return new THREE.Vector3(x, y, z).applyQuaternion(this.arkGroup.quaternion).add(this.arkGroup.position);
  }

  /**
   * Captain Summon Warp Cutscene — runs seamlessly AT THE SHIP'S CURRENT 3D SPACE COORDINATES!
   */
  playPersonWarpCutscene(tier = 'wealth', hooks = {}) {
    this.cancelCutscene();
    this.isCutscene = true;
    this.cameraMode = 'cutscene';
    this.flight.enabled = false;
    this.flight.clearInputs();
    this.controls.enabled = false;

    // Upright the tree gracefully for the heroic starlight summon!
    gsap.to(this.arkAttitudeGroup.rotation, { x: 0, z: 0, duration: 0.75, ease: 'power2.out' });

    const tellColor = new THREE.Color(0xffd566);
    const peakColor = new THREE.Color(0xffe89e);
    const blue = new THREE.Color(0x8ad8ff);

    this.cometFlareMat.color.copy(blue);
    this.trailUniforms.uColor.value.copy(blue);
    this.trailUniforms.uOpacity.value = 0;
    this.cometGroup.visible = true;
    this.cometFlare.scale.set(2.8, 2.8, 1);
    this.shockRing1.position.set(0, 4.65, 0);
    this.shockRing2.position.set(0, 4.65, 0);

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

    const camHigh = this._arkLocalToWorld(0, 5.4, 17.5);
    const camClose = this._arkLocalToWorld(0.4, 4.9, 13.0);
    const camReveal = this._arkLocalToWorld(0, 3.2, 20.5);
    const lookSummit = this._arkLocalToWorld(0, 5.2, 0);
    const lookCenter = this._arkLocalToWorld(0, 0.8, 0);
    this.cutsceneLookTarget = lookCenter.clone();

    const tl = gsap.timeline({
      onComplete: () => {
        this._finishCutsceneState(true);
        if (hooks.onComplete) hooks.onComplete();
      },
    });
    this.activeTimeline = tl;
    this.cutsceneSkipCallback = () => tl.progress(1);

    tl.to(this.camera.position, { x: camHigh.x, y: camHigh.y, z: camHigh.z, duration: 0.9, ease: 'power3.inOut' }, 0);
    tl.to(this.cutsceneLookTarget, { x: lookSummit.x, y: lookSummit.y, z: lookSummit.z, duration: 0.9, ease: 'power3.inOut' }, 0);
    tl.to(this.camera, { fov: 64, duration: 0.9, ease: 'power2.in', onUpdate: () => this.camera.updateProjectionMatrix() }, 0);
    tl.to(this.warpStreakMat, { opacity: 0.68, duration: 0.65 }, 0.12);
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 1.38, duration: 0.85 }, 0);
    tl.to(this.nebulaUniforms.uEnergy, { value: 1.45, duration: 0.85 }, 0);

    tl.to(this.trailUniforms.uOpacity, { value: 0.95, duration: 0.35 }, 0.62);
    tl.to(progressObj, { t: 1, duration: 1.65, ease: 'power2.in', onUpdate: updateCometPos }, 0.62);

    tl.call(() => hooks.onTell && hooks.onTell(tier), null, 1.38);
    tl.to(this.cometFlareMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.38);
    tl.to(this.trailUniforms.uColor.value, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.38);
    tl.to(this.warpStreakMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.38);
    tl.to(this.cometFlare.scale, { x: 6.0, y: 6.0, duration: 0.45, ease: 'power2.out' }, 1.38);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.019, duration: 0.45, ease: 'power2.out' }, 1.38);
    tl.to(this.bloomPass, { strength: 1.12, threshold: 0.5, duration: 0.45 }, 1.38);
    tl.to(this.camera.position, { x: camClose.x, y: camClose.y, z: camClose.z, duration: 0.88, ease: 'power2.in' }, 1.38);

    tl.call(
      () => {
        this.cometGroup.visible = false;
        this.trailUniforms.uOpacity.value = 0;
        this.chromaticPass.uniforms.uGlowColor.value.copy(peakColor);
        this._triggerBurst(new THREE.Vector3(0, 4.65, 0), 0xffe89e, 1.25);
        if (hooks.onImpact) hooks.onImpact(tier);
      },
      null,
      2.28
    );

    tl.set(this.shockRing1.scale, { x: 0.5, y: 0.5, z: 0.5 }, 2.28);
    tl.set(this.shockRing2.scale, { x: 0.5, y: 0.5, z: 0.5 }, 2.28);
    tl.set(this.shockMat1.color, { r: peakColor.r, g: peakColor.g, b: peakColor.b }, 2.28);
    tl.set(this.shockMat2.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b }, 2.28);
    tl.fromTo(this.shockMat1, { opacity: 0.9 }, { opacity: 0, duration: 0.95, ease: 'power2.out', immediateRender: false }, 2.28);
    tl.fromTo(this.shockMat2, { opacity: 0.8 }, { opacity: 0, duration: 1.05, ease: 'power2.out', immediateRender: false }, 2.28);
    tl.to(this.shockRing1.scale, { x: 22, y: 22, z: 22, duration: 0.95, ease: 'power3.out' }, 2.28);
    tl.to(this.shockRing2.scale, { x: 18, y: 18, z: 18, duration: 1.05, ease: 'power3.out' }, 2.28);

    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 0.85 }, { value: 0.0, duration: 0.85, ease: 'power2.out', immediateRender: false }, 2.28);
    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.45 }, 2.28);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0005, duration: 0.85, ease: 'power2.out' }, 2.4);
    tl.to(this.bloomPass, { strength: this.quality === 'performance' ? 0.32 : this.theme.three.bloomStrength, threshold: this.theme.three.bloomThreshold, duration: 0.85 }, 2.4);
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 1.0, duration: 0.85 }, 2.4);
    tl.to(this.nebulaUniforms.uEnergy, { value: 1.0, duration: 0.85 }, 2.4);

    tl.to(this.camera.position, { x: camReveal.x, y: camReveal.y, z: camReveal.z, duration: 0.95, ease: 'power3.out' }, 2.34);
    tl.to(this.cutsceneLookTarget, { x: lookCenter.x, y: lookCenter.y, z: lookCenter.z, duration: 0.95, ease: 'power3.out' }, 2.34);
    tl.to(this.camera, { fov: 46, duration: 0.95, ease: 'power3.out', onUpdate: () => this.camera.updateProjectionMatrix() }, 2.34);
  }

  resumeFlightFromCutscene() {
    this.isCutscene = false;
    this.cameraMode = 'flight';
    this.flightPaused = false;
    this.flight.enabled = true;
    this.controls.enabled = false;
    this.flight.camPos.copy(this.camera.position);
    this.flight.currentFov = this.camera.fov;
  }

  /**
   * Toggles Pure Deep-Space Sanctuary mode for the SHANNON Finale (Scheme A):
   * Hides all foreground planets/asteroids/bright clouds while placing the Omega Wormhole
   * far off in the upper-left deep-space horizon as a poetic narrative echo!
   */
  _setSanctuaryBackdropMode(active, sanctuaryOrigin = null) {
    for (const sys of this.celestialSystems) {
      if (sys === this.omegaGate) {
        sys.group.visible = true;
        if (active && sanctuaryOrigin) {
          // Place the dazzling wormhole we just emerged from far away in upper-left deep space (~1,460u away)
          // so it gleams poetically in the background without touching a single star of SHANNON!
          sys.group.position.set(
            sanctuaryOrigin.x - 460,
            sanctuaryOrigin.y + 175,
            sanctuaryOrigin.z - 1380
          );
        } else {
          sys.group.position.copy(sys.position);
        }
      } else {
        sys.group.visible = !active;
      }
    }

    if (this.galacticNebulaField?.group) {
      this.galacticNebulaField.group.visible = !active;
    }
    if (this.spaceEnv) {
      if (this.spaceEnv.sunSprite) this.spaceEnv.sunSprite.visible = !active;
      if (this.spaceEnv.beltMesh) this.spaceEnv.beltMesh.visible = !active;
      if (this.spaceEnv.nebulaVeils) {
        this.spaceEnv.nebulaVeils.forEach((v) => {
          v.visible = !active;
        });
      }
      if (this.spaceEnv.boostGates) {
        this.spaceEnv.boostGates.forEach((g) => {
          g.group.visible = !active;
        });
      }
    }
    if (active) {
      this.encounters?.reset();
    }
  }

  /**
   * MAKOTO SHINKAI STARLIGHT ANIME GRAND FINALE (方案 1 — Zero Blinding Rings, Crystal-Clear Tree & SHANNON!):
   * Prelude (0.0s - 1.15s): Soft starlight dimensional leap into Pure Deep-Space Sanctuary + Wish Fireflies awaken
   * Act I   (1.15s - 4.4s): Whisper-thin golden & cyan spiral starlight ribbons ascend around the sharp Christmas Tree
   *                         as all 42 classmate stars cascade-ignite cleanly (zero bloom washout!)
   * Act II  (4.4s - 7.8s) : Iconic Ice-Cyan & Sakura-Crimson Twin Split Comet sweeps behind the tree & splits into
   *                         a 36-star shooting star shower + flowing watercolor silk aurora curtains!
   * Act III (6.1s - 11.4s): 20,500 stars + 42 golden JWST stars weave gracefully into razor-sharp 3D "SHANNON"
   *                         surrounded by living aurora silk & drifting wish fireflies!
   */
  playShannonFinale(unlitIds = [], hooks = {}) {
    this.cancelCutscene();
    this.isCutscene = true;
    this.isShannonMode = true;
    this.cameraMode = 'cutscene';
    this.flight.enabled = false;
    this.flight.clearInputs();
    this.controls.enabled = false;
    this.propulsion.setVisible(false);

    // Save pre-finale flight coordinates so "重塑回流浪圣诞树" restores the cosmos seamlessly
    this._preFinalePos = this.flight.position.clone();
    this._preFinaleQuat = this.flight.headingQuat.clone();

    const sanctuaryOrigin = new THREE.Vector3(0, 8200, 0);
    this._assignShannonTargets();

    this.galaxyStarUniforms.uImplode.value = 0;
    this.galaxyStarUniforms.uExplode.value = 0;
    this.galaxyStarUniforms.uMorph.value = 0;
    this.galaxyStarUniforms.uSpinScale.value = 1;
    this.galaxyStarUniforms.uEnergy.value = 1.0;
    this.nebulaUniforms.uImplode.value = 0;
    this.nebulaUniforms.uExplode.value = 0;
    this.nebulaUniforms.uMorph.value = 0;
    this.nebulaUniforms.uSpinScale.value = 1;
    this.nebulaUniforms.uEnergy.value = 1.0;
    if (this.constellationMat) this.constellationMat.opacity = 0;
    this.summitGroup.visible = true;
    this.summitSpikeMat.opacity = 1.0;
    this.summitCoronaMat.opacity = 0.44;
    this.summitSpikeSprite.scale.set(3.2, 3.2, 1);

    // Explicitly keep geometric shockwave rings 100% OFF throughout the entire Makoto Shinkai finale!
    this.shockMat1.opacity = 0;
    this.shockMat2.opacity = 0;
    this.shockRing1.scale.set(0.4, 0.4, 0.4);
    this.shockRing2.scale.set(0.4, 0.4, 0.4);
    this.shinkaiFinale?.reset();

    // Clean world-space sanctuary camera coordinates around (0, 8200, 0)
    const pStart = new THREE.Vector3(0, 8200 + 2.0, 19.6);
    const pAct1 = new THREE.Vector3(0, 8200 + 1.4, 17.2);
    const pArc1 = new THREE.Vector3(-2.6, 8200 + 0.8, 17.6);
    const pArc2 = new THREE.Vector3(2.0, 8200 - 0.15, 16.9);
    const pFinal = new THREE.Vector3(0, 8200 + 0.25, 16.4);
    const lookC = new THREE.Vector3(0, 8200 + 0.35, 0);
    this.cutsceneLookTarget = this.arkGroup.position.clone();

    const tl = gsap.timeline({
      onComplete: () => {
        this.isCutscene = false;
        this.cameraMode = 'shannon';
        this.controls.target.copy(lookC);
        this.controls.enabled = true;
        if (hooks.onComplete) hooks.onComplete();
      },
    });
    this.activeTimeline = tl;

    // ========== PRELUDE (0.0s - 1.15s): Soft Starlight Leap into Pure Sanctuary ==========
    this.warpStreakMat.color.setHex(0x9ee8ff);
    this.chromaticPass.uniforms.uGlowColor.value.setHex(0xd8ecff);
    this.chromaticPass.uniforms.uDangerPulse.value = 0;
    this.chromaticPass.uniforms.uFrostIntensity.value = 0;
    this.chromaticPass.uniforms.uHeatIntensity.value = 0;
    this.chromaticPass.uniforms.uSolarFlare.value = 0;
    this.chromaticPass.uniforms.uGammaGlitch.value = 0;
    this.chromaticPass.uniforms.uVoidFold.value = 0;

    tl.to(this.warpStreakMat, { opacity: 0.72, duration: 0.42, ease: 'power2.in' }, 0);
    tl.to(this.camera, { fov: 72, duration: 0.56, ease: 'power3.in', onUpdate: () => this.camera.updateProjectionMatrix() }, 0);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.014, duration: 0.52, ease: 'power2.in' }, 0);
    tl.to(this.chromaticPass.uniforms.uRadialGlow, { value: 0.42, duration: 0.52, ease: 'power2.in' }, 0.08);

    // At 0.62s, emerge cleanly into the serene Makoto Shinkai Starlight Sanctuary!
    tl.call(
      () => {
        this.arkGroup.position.copy(sanctuaryOrigin);
        this.arkGroup.quaternion.identity();
        this.arkAttitudeGroup.rotation.set(0, 0, 0);
        this.flight.position.copy(sanctuaryOrigin);
        this.flight.headingQuat.identity();

        this._setSanctuaryBackdropMode(true, sanctuaryOrigin);
        if (this.shinkaiFinale) this.shinkaiFinale.group.visible = true;

        this.camera.position.copy(pStart);
        this.camera.up.set(0, 1, 0);
        this.cutsceneLookTarget.copy(lookC);
        this.camera.lookAt(lookC);
      },
      null,
      0.62
    );

    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0.64);
    tl.to(this.chromaticPass.uniforms.uRadialGlow, { value: 0, duration: 0.62, ease: 'power2.out' }, 0.64);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0005, duration: 0.62, ease: 'power2.out' }, 0.64);
    tl.to(this.camera, { fov: 44, duration: 0.85, ease: 'power3.out', onUpdate: () => this.camera.updateProjectionMatrix() }, 0.64);

    // Gently awaken drifting wish fireflies & subtle twilight watercolor aurora!
    if (this.shinkaiFinale) {
      tl.to(this.shinkaiFinale.state, { fireflyAlpha: 0.88, auroraAlpha: 0.48, duration: 1.6, ease: 'power2.out' }, 0.72);
    }

    // ========== ACT I (1.15s - 4.4s): 42 Classmate Stars + Delicate Spiral Starlight Ribbons ==========
    const act1 = 1.15;
    tl.call(
      () => {
        hooks.onAwakenStart?.();
        hooks.onActSubtitle?.(1);
      },
      null,
      act1
    );
    tl.to(this.camera.position, { x: pAct1.x, y: pAct1.y, z: pAct1.z, duration: 1.8, ease: 'power2.out' }, act1);

    if (this.shinkaiFinale) {
      tl.to(this.shinkaiFinale.state, { ribbonAlpha: 0.86, duration: 0.65, ease: 'power2.out' }, act1 + 0.05);
      tl.to(this.shinkaiFinale.state, { ribbonProgress: 1.0, duration: 3.1, ease: 'power1.inOut' }, act1 + 0.1);
      tl.to(this.shinkaiFinale.state, { ribbonAlpha: 0.0, duration: 0.9, ease: 'power2.in' }, act1 + 3.05);
    }

    const orderedUnlit = [...unlitIds];
    if (orderedUnlit.length > 0) {
      const spreadSpan = Math.min(2.9, Math.max(1.2, orderedUnlit.length * 0.07));
      orderedUnlit.forEach((id, idx) => {
        const tAt = act1 + 0.16 + (orderedUnlit.length > 1 ? (idx / (orderedUnlit.length - 1)) * spreadSpan : 0);
        tl.call(
          () => {
            this.illuminateMember(id, idx % 8 === 0);
            if (hooks.onStarLit) hooks.onStarLit(id);
          },
          null,
          tAt
        );
      });
    } else {
      const allIds = Array.from(this.starNodes.keys());
      allIds.forEach((id, idx) => {
        const tAt = act1 + 0.16 + (allIds.length > 1 ? (idx / (allIds.length - 1)) * 2.4 : 0);
        tl.call(() => this.illuminateMember(id, idx % 10 === 0), null, tAt);
      });
    }

    // Keep Bloom strictly disciplined so the Christmas tree stays RAZOR-SHARP & sparkling!
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 1.12, duration: 2.8, ease: 'sine.inOut' }, act1 + 0.2);
    tl.to(this.bloomPass, { strength: 0.42, threshold: 0.78, duration: 2.8 }, act1 + 0.2);

    // ========== ACT II (4.45s - 7.8s): Twin Split Comet ("Your Name") + Shooting Star Shower + Aurora Bloom! ==========
    const cometStart = act1 + 3.3; // 4.45s
    const splitPeak = cometStart + 1.38; // 5.83s (exact moment the Sakura fragment splits from the Ice-Cyan comet!)

    tl.call(
      () => {
        hooks.onCometSplit?.();
        hooks.onActSubtitle?.(2);
      },
      null,
      cometStart
    );

    if (this.shinkaiFinale) {
      tl.to(this.shinkaiFinale.state, { auroraAlpha: 0.94, cometAlpha: 1.0, duration: 0.7, ease: 'power2.out' }, cometStart);
      tl.to(this.shinkaiFinale.state, { cometProgress: 1.0, duration: 3.6, ease: 'none' }, cometStart);
      tl.to(this.shinkaiFinale.state, { meteorAlpha: 0.92, duration: 1.1, ease: 'power2.out' }, splitPeak - 0.15);
      tl.to(this.shinkaiFinale.state, { cometAlpha: 0.0, duration: 0.7, ease: 'power2.in' }, cometStart + 3.1);
    }

    // Graceful poetic breathing swell (ZERO nuclear explosion, ZERO shockwave rings!)
    tl.to(this.galaxyStarUniforms.uImplode, { value: 0.34, duration: 1.15, ease: 'sine.inOut' }, cometStart + 0.2);
    tl.to(this.nebulaUniforms.uImplode, { value: 0.34, duration: 1.15, ease: 'sine.inOut' }, cometStart + 0.2);
    tl.to(this.camera, { fov: 41.5, duration: 1.15, ease: 'sine.inOut', onUpdate: () => this.camera.updateProjectionMatrix() }, cometStart + 0.2);

    // At the exact Twin Comet Split peak, release delicate wish-star embers (gentle pastel glow, zero whiteout!)
    tl.call(
      () => {
        this._triggerBurst(new THREE.Vector3(0, 1.2, 0), 0xffc8e0, 1.05);
        hooks.onDetonate?.();
      },
      null,
      splitPeak
    );

    tl.to(this.galaxyStarUniforms.uImplode, { value: 0.0, duration: 0.55, ease: 'power2.out' }, splitPeak);
    tl.to(this.nebulaUniforms.uImplode, { value: 0.0, duration: 0.55, ease: 'power2.out' }, splitPeak);
    tl.to(this.galaxyStarUniforms.uExplode, { value: 0.44, duration: 0.95, ease: 'power2.out' }, splitPeak);
    tl.to(this.nebulaUniforms.uExplode, { value: 0.38, duration: 0.95, ease: 'power2.out' }, splitPeak);
    tl.to(this.summitSpikeMat, { opacity: 0, duration: 0.75, ease: 'power2.out' }, splitPeak);
    tl.to(this.summitCoronaMat, { opacity: 0, duration: 0.75, ease: 'power2.out' }, splitPeak);
    tl.to(this.bloomPass, { strength: 0.52, threshold: 0.74, duration: 0.45, ease: 'power2.out' }, splitPeak);
    tl.to(this.camera, { fov: 46, duration: 1.1, ease: 'power2.out', onUpdate: () => this.camera.updateProjectionMatrix() }, splitPeak);

    // ========== ACT III (6.35s - 11.4s): 20,500 Stars & 42 Classmates Weave into Crystal-Clear 3D "SHANNON"! ==========
    const morphStart = splitPeak + 0.55;
    tl.to(this.galaxyStarUniforms.uMorph, { value: 1.0, duration: 4.3, ease: 'power3.inOut' }, morphStart);
    tl.to(this.nebulaUniforms.uMorph, { value: 1.0, duration: 4.3, ease: 'power3.inOut' }, morphStart);
    tl.to(this.galaxyStarUniforms.uExplode, { value: 0.0, duration: 3.4, ease: 'power2.inOut' }, morphStart + 0.15);
    tl.to(this.nebulaUniforms.uExplode, { value: 0.0, duration: 3.4, ease: 'power2.inOut' }, morphStart + 0.15);
    tl.to(this.galaxyStarUniforms.uSpinScale, { value: 0.0, duration: 3.0, ease: 'power2.out' }, morphStart);
    tl.to(this.nebulaUniforms.uSpinScale, { value: 0.0, duration: 3.0, ease: 'power2.out' }, morphStart);
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 1.16, duration: 2.8 }, morphStart + 0.8);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0005, duration: 1.8, ease: 'power2.out' }, morphStart);
    tl.to(this.bloomPass, { strength: 0.4, threshold: 0.76, duration: 2.2, ease: 'power2.out' }, morphStart + 0.4);

    // Keep serene living aurora silk, gentle background shooting stars & drifting wish fireflies around SHANNON!
    if (this.shinkaiFinale) {
      tl.to(this.shinkaiFinale.state, { auroraAlpha: 0.62, meteorAlpha: 0.38, fireflyAlpha: 0.92, duration: 2.4, ease: 'power2.out' }, morphStart + 1.8);
    }

    tl.to(this.camera.position, { x: pArc1.x, y: pArc1.y, z: pArc1.z, duration: 2.6, ease: 'power2.inOut' }, morphStart);
    tl.to(this.camera.position, { x: pArc2.x, y: pArc2.y, z: pArc2.z, duration: 2.3, ease: 'sine.inOut' }, morphStart + 2.6);
    tl.to(this.camera.position, { x: pFinal.x, y: pFinal.y, z: pFinal.z, duration: 1.6, ease: 'power3.out' }, morphStart + 4.9);
    tl.to(this.camera, { fov: 44, duration: 2.8, ease: 'power2.out', onUpdate: () => this.camera.updateProjectionMatrix() }, morphStart + 1.4);

    tl.call(
      () => {
        hooks.onShannonFormed?.();
        hooks.onActSubtitle?.(3);
      },
      null,
      morphStart + 3.2
    );
    if (this.constellationMat) {
      tl.to(this.constellationMat, { opacity: 0.26, duration: 1.6, ease: 'power2.out' }, morphStart + 3.5);
    }
    tl.call(
      () => {
        this.starNodes.forEach((node) => {
          node.baseScale = 0.86;
          gsap.to(node.sprite.scale, { x: 0.86, y: 0.86, duration: 1.2, ease: 'power2.out' });
        });
      },
      null,
      morphStart + 2.4
    );
  }

  morphBackToTree(onDone) {
    if (!this.isShannonMode) {
      if (onDone) onDone();
      return;
    }
    this.cancelCutscene();
    this.isCutscene = true;
    this.cameraMode = 'cutscene';
    this.controls.enabled = false;

    const tl = gsap.timeline({
      onComplete: () => {
        this.isShannonMode = false;
        this.isCutscene = false;
        this._setSanctuaryBackdropMode(false);
        this.resetShipForNewRun();
        if (onDone) onDone();
      },
    });
    this.activeTimeline = tl;

    if (this.constellationMat) tl.to(this.constellationMat, { opacity: 0, duration: 0.5 }, 0);
    if (this.shinkaiFinale) {
      tl.to(
        this.shinkaiFinale.state,
        { auroraAlpha: 0, meteorAlpha: 0, fireflyAlpha: 0, cometAlpha: 0, ribbonAlpha: 0, duration: 0.8 },
        0
      );
    }
    tl.to(this.galaxyStarUniforms.uMorph, { value: 0.0, duration: 2.0, ease: 'power3.inOut' }, 0);
    tl.to(this.nebulaUniforms.uMorph, { value: 0.0, duration: 2.0, ease: 'power3.inOut' }, 0);
    tl.to(this.galaxyStarUniforms.uSpinScale, { value: 1.0, duration: 1.8, ease: 'power2.in' }, 0.3);
    tl.to(this.nebulaUniforms.uSpinScale, { value: 1.0, duration: 1.8, ease: 'power2.in' }, 0.3);
    tl.to(this.galaxyStarUniforms.uEnergy, { value: 1.0, duration: 1.6 }, 0.3);
    tl.to(this.summitSpikeMat, { opacity: 1.0, duration: 1.1, ease: 'power2.out' }, 0.9);
    tl.to(this.summitCoronaMat, { opacity: 0.48, duration: 1.1, ease: 'power2.out' }, 0.9);
    tl.set(this.summitSpikeSprite.scale, { x: 3.25, y: 3.25 }, 0);

    const pBack = this._arkLocalToWorld(0, 4.8, 22.0);
    tl.to(this.camera.position, { x: pBack.x, y: pBack.y, z: pBack.z, duration: 1.8, ease: 'power3.inOut' }, 0.2);
    tl.to(this.camera, { fov: 46, duration: 1.6, ease: 'power2.out', onUpdate: () => this.camera.updateProjectionMatrix() }, 0.2);

    this.starNodes.forEach((node) => {
      node.baseScale = node.lit ? 1.24 : 0.34;
    });
  }

  /**
   * Synchronously renders & captures a pure zero-UI WebGL snapshot PNG DataURL!
   */
  captureSnapshotDataURL() {
    this.composer.render();
    return this.renderer.domElement.toDataURL('image/png');
  }

  /**
   * Cinema Conditional Orbital Touchdown Sequence:
   * Settles the Christmas Tree Ark gracefully onto the planet's landing pad, unfurls the Captain's golden flag,
   * hides the approach corridor beam to prevent glare, and pulls smoothly back into a majestic HIGH-ORBIT PANORAMA
   * overlooking the ENTIRE planet, its rings/atmosphere/moons, and the glowing docked Ark!
   */
  playLandingSequence(sys, site, captainName = '', onTouchdown = null) {
    if (!sys || !site) return;
    this.cancelCutscene();
    this.isCutscene = true;
    this.cameraMode = 'landing';
    this.flight.enabled = false;
    this.flight.clearInputs();
    this.controls.enabled = false;
    this.encounters?.reset();
    this.landingLockProgress = 0;
    this.landedSys = sys;
    this.landedSite = site;

    // Hide the tall approach corridor beam & guide rings so the planet vista is 100% glare-free!
    sys.setDockedMode?.(true);
    this.propulsion.setVisible(false);

    const planetCenter = sys.position.clone();
    const upN = site.surfaceNormal.clone().normalize();
    const landPos = site.worldPos.clone().addScaledVector(upN, 4.2);
    const startPos = this.arkGroup.position.clone();
    const startQuat = this.arkGroup.quaternion.clone();
    const targetQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), upN);

    const refVec = Math.abs(upN.y) < 0.92 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const tangA = new THREE.Vector3().crossVectors(refVec, upN).normalize();
    const tangB = new THREE.Vector3().crossVectors(upN, tangA).normalize();

    // Start orbiting on the dramatic 3/4 Hollywood sunlit side so oceans, continents, clouds & night-side lights ALL shine!
    const sunProjA = this.sunDir.dot(tangA);
    const sunProjB = this.sunDir.dot(tangB);
    const startAngle = Math.atan2(sunProjB, sunProjA) + 0.58;

    const overviewDist = site.overviewDist || Math.max(140, site.surfaceRadius * 3.6);
    const horizR = overviewDist * 0.84;
    const vertH = overviewDist * 0.56;

    // Shift lookTarget slightly below planet center so the entire majestic globe floats cleanly ABOVE the bottom docked bar!
    const lookTarget = planetCenter.clone().addScaledVector(upN, -site.surfaceRadius * 0.16);
    const camEndPos = planetCenter
      .clone()
      .addScaledVector(tangA, Math.cos(startAngle) * horizR)
      .addScaledVector(tangB, Math.sin(startAngle) * horizR)
      .addScaledVector(upN, vertH);

    this._landedFrame = { planetCenter, landPos, upN, tangA, tangB, lookTarget, horizR, vertH };
    this.cutsceneLookTarget = lookTarget.clone();

    const startCamUp = this.camera.up.clone().normalize();
    const blend = { t: 0 };

    const tl = gsap.timeline({
      onComplete: () => {
        this.isCutscene = false;
        this.cameraMode = 'landed';
        this.landedOrbitAngle = startAngle;
        if (onTouchdown) onTouchdown(site);
      },
    });
    this.activeTimeline = tl;

    tl.to(this.arkAttitudeGroup.rotation, { x: 0, z: 0, duration: 1.4, ease: 'power2.out' }, 0);
    tl.to(
      blend,
      {
        t: 1,
        duration: 2.15,
        ease: 'power3.inOut',
        onUpdate: () => {
          this.arkGroup.position.lerpVectors(startPos, landPos, Math.min(1, blend.t * 1.18));
          this.arkGroup.quaternion.copy(startQuat).slerp(targetQuat, Math.min(1, blend.t * 1.18));
          this.camera.up.copy(startCamUp).lerp(upN, blend.t).normalize();
        },
      },
      0
    );
    tl.to(
      this.camera.position,
      { x: camEndPos.x, y: camEndPos.y, z: camEndPos.z, duration: 2.25, ease: 'power3.inOut' },
      0
    );
    tl.to(
      this.camera,
      { fov: 44, duration: 2.0, ease: 'power2.out', onUpdate: () => this.camera.updateProjectionMatrix() },
      0
    );
    tl.call(
      () => {
        sys.plantCaptainFlag?.(captainName);
        this._triggerBurst(new THREE.Vector3(0, -1.5, 0), 0xffe49c, 0.8);
      },
      null,
      1.35
    );
  }

  /**
   * Ignites upward thrusters to launch smoothly off a landed planet back into 360° open-universe flight!
   */
  launchFromLandedPlanet(onLaunched = null) {
    if (this.cameraMode !== 'landed' || !this._landedFrame) return false;
    const { landPos, upN } = this._landedFrame;

    // Re-enable the orbital landing corridor beacon for future approaches!
    this.landedSys?.setDockedMode?.(false);

    const launchPos = landPos.clone().addScaledVector(upN, 30);
    const launchQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), upN);

    this.flight.position.copy(launchPos);
    this.flight.headingQuat.copy(launchQuat);
    this.flight._syncBasis();
    this.flight.velocity.copy(upN).multiplyScalar(68);
    this.flight.triggerSlingshotBoost();
    this.flight.camPos
      .copy(launchPos)
      .addScaledVector(this.flight.forwardDir, -24)
      .addScaledVector(this.flight.upDir, 5.5);
    this.flight.camLookAt.copy(launchPos).addScaledVector(this.flight.forwardDir, 28);
    this.flight.camUp.copy(this.flight.upDir);
    this.camera.up.copy(this.flight.upDir);

    this.arkGroup.position.copy(launchPos);
    this.arkGroup.quaternion.copy(launchQuat);
    this.propulsion.setVisible(true);
    this._triggerBurst(new THREE.Vector3(0, -3.0, 0), 0x62dcff, 1.0);

    this.landingCooldown = 6.0;
    this.landingLockProgress = 0;
    this.landingTargetSys = null;
    this.landingTargetSite = null;
    this.landedSys = null;
    this.landedSite = null;
    this._landedFrame = null;
    this.cameraMode = 'flight';
    this.flightPaused = false;
    this.flight.enabled = true;

    if (onLaunched) onLaunched();
    return true;
  }

  getNearestLandmarkName() {
    if (this.isShannonMode) return '星海彼岸圣域 · 3D SHANNON';
    if (this.cameraMode === 'landed' && this.landedSite) return `已着陆 · ${this.landedSite.siteName}`;
    let best = null;
    let bestDist = Infinity;
    for (const sys of this.celestialSystems) {
      const d = this.flight.position.distanceTo(sys.position);
      if (d < bestDist) {
        bestDist = d;
        best = sys;
      }
    }
    return best ? best.name : '深空星海 · DEEP SPACE';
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
    this._finishCutsceneState(false);
  }

  _finishCutsceneState(keepCutsceneHold = false) {
    this.isCutscene = false;
    this.cometGroup.visible = false;
    this.trailUniforms.uOpacity.value = 0;
    this.warpStreakMat.opacity = 0;
    this.shockMat1.opacity = 0;
    this.shockMat2.opacity = 0;
    this.shockRing1.scale.set(0.4, 0.4, 0.4);
    this.shockRing2.scale.set(0.4, 0.4, 0.4);
    this.chromaticPass.uniforms.uAberration.value = 0.0005;
    this.chromaticPass.uniforms.uRadialGlow.value = 0;
    if (this.cameraMode !== 'gameover') {
      this.chromaticPass.uniforms.uDangerPulse.value = 0;
    }
    this.bloomPass.strength = this.quality === 'performance' ? 0.32 : this.theme.three.bloomStrength;
    this.bloomPass.threshold = this.theme.three.bloomThreshold;
    this.galaxyStarUniforms.uEnergy.value = 1.0;
    this.nebulaUniforms.uEnergy.value = 1.0;
    if (!keepCutsceneHold && !this.isShannonMode && this.cameraMode !== 'gameover') {
      this.cameraMode = 'flight';
      this.flight.enabled = !this.flightPaused;
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (this.renderPaused) {
      this.clock.getDelta();
      return;
    }
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.galaxyStarUniforms.uTime.value = this.elapsed;
    this.nebulaUniforms.uTime.value = this.elapsed;
    this.chromaticPass.uniforms.uTime.value = this.elapsed;

    // 1) Update all 16 celestial systems + infinite GPU-wrapped 360° galactic nebula field + Shinkai Finale FX!
    this.galacticNebulaField?.update(dt, this.elapsed, this.flight.position);
    this.shinkaiFinale?.update(dt, this.elapsed);
    for (const sys of this.celestialSystems) {
      sys.update(dt, this.elapsed, this.flight.position, this.camera);
    }

    // 2) Active 360° Starship Flight + Real Multi-Planet Physics, Conditional Landing & Einstein Closed Cosmos Fold
    let flightStats = {
      speed: 0,
      stepDistance: 0,
      warpFactor: 0,
      throttle: 0.2,
      isWarping: false,
      isBraking: false,
      isSlingshot: false,
    };
    let primaryHazard = null;
    let corridorBoostLabel = null;
    let encounterReport = null;
    let landingStatus = null;
    let spaceTimeFolded = false;
    let solarFlareVisual = 0;
    let gammaGlitchVisual = 0;
    let voidDepthVisual = 0;

    if (this.cameraMode === 'flight' && !this.flightPaused) {
      if (this.landingCooldown > 0) this.landingCooldown = Math.max(0, this.landingCooldown - dt);

      // Direct Arrival Auto-Landing: flying near ANY side of a landable world docks cleanly with zero speed wall!
      let safeLandingSysId = null;
      const curSpeedKmS = this.flight.velocity.length() * 18.5;
      if (this.landingCooldown <= 0) {
        let bestLandSys = null;
        let bestLandSite = null;
        let bestAlt = Infinity;
        let bestTriggerAlt = 48;
        let bestPadDist = Infinity;

        for (const sys of this.celestialSystems) {
          if (!sys.isLandable || !sys.getLandingSite) continue;
          const site = sys.getLandingSite();
          const altFromSurface = this.flight.position.distanceTo(sys.position) - sys.radius;
          const dPad = this.flight.position.distanceTo(site.worldPos);
          const triggerAlt = Math.max(48, sys.radius * 0.24);
          const guideAlt = triggerAlt + 65;

          if ((altFromSurface < guideAlt || dPad < site.approachRadius) && altFromSurface < bestAlt) {
            bestAlt = altFromSurface;
            bestTriggerAlt = triggerAlt;
            bestPadDist = dPad;
            bestLandSys = sys;
            bestLandSite = site;
          }
        }

        if (bestLandSys && bestLandSite) {
          safeLandingSysId = bestLandSys.id;
          const arrived = bestAlt <= bestTriggerAlt || bestPadDist <= bestLandSite.approachRadius * 0.65;
          const proximityProg = THREE.MathUtils.clamp(
            1 - (bestAlt - bestTriggerAlt) / 65,
            0.12,
            1.0
          );
          this.landingLockProgress = arrived ? 1.0 : proximityProg;
          this.landingTargetSys = bestLandSys;
          this.landingTargetSite = bestLandSite;
          landingStatus = {
            active: true,
            sys: bestLandSys,
            site: bestLandSite,
            distToPad: bestPadDist,
            speedKmS: curSpeedKmS,
            safeSpeedKmS: bestLandSite.safeSpeedKmS,
            speedSafe: true,
            progress: this.landingLockProgress,
            triggeredTouchdown: arrived,
          };
        } else {
          this.landingLockProgress = 0;
          this.landingTargetSys = null;
          this.landingTargetSite = null;
        }
      }

      // Einstein Finite-Unbounded Closed Universe Boundary (Dark Forest Rim -> Space-Time Curvature Fold!)
      const relCosmos = new THREE.Vector3().subVectors(this.flight.position, this.cosmosCenter);
      const distCosmos = relCosmos.length();
      if (distCosmos > this.cosmosWarnRadius) {
        voidDepthVisual = THREE.MathUtils.clamp(
          (distCosmos - this.cosmosWarnRadius) / (this.cosmosFoldRadius - this.cosmosWarnRadius),
          0,
          1
        );
      }
      if (distCosmos >= this.cosmosFoldRadius) {
        const oldPos = this.flight.position.clone();
        const newPos = this.cosmosCenter
          .clone()
          .addScaledVector(relCosmos.normalize(), -(this.cosmosWarnRadius - 680));
        const shiftDelta = new THREE.Vector3().subVectors(newPos, oldPos);
        this.flight.position.copy(newPos);
        this.flight.camPos.add(shiftDelta);
        this.flight.camLookAt.add(shiftDelta);
        this.encounters?.reset();
        this.chromaticPass.uniforms.uGlowColor.value.setHex(0x88e6ff);
        this.chromaticPass.uniforms.uRadialGlow.value = 0.85;
        gsap.to(this.chromaticPass.uniforms.uRadialGlow, { value: 0, duration: 0.95, ease: 'power2.out' });
        spaceTimeFolded = true;
        voidDepthVisual = 0;
      }

      // Sum real forces (gravity wells + Neptune supersonic crosswinds) & pick highest-priority / closest world
      const totalForce = new THREE.Vector3();
      let maxHazardShake = 0;
      let maxCryo = 0;
      let maxWind = 0;
      let nearestAltitude = Infinity;
      let interdictHyperCruise = false;
      let empTorque = 0;

      for (const sys of this.celestialSystems) {
        const rep = sys.evaluatePhysics(
          this.flight.position,
          this.flight.velocity,
          3.6,
          safeLandingSysId === sys.id,
          this.questState
        );
        if (rep.forceVector) totalForce.add(rep.forceVector);
        if (rep.altitude < nearestAltitude) nearestAltitude = rep.altitude;
        maxHazardShake = Math.max(maxHazardShake, rep.hazardDepth || 0, (rep.windIntensity || 0) * 0.65);
        maxCryo = Math.max(maxCryo, rep.cryoIntensity || 0);
        maxWind = Math.max(maxWind, rep.windIntensity || 0);

        const isMoreUrgent =
          !primaryHazard ||
          rep.victoryTriggered ||
          rep.helixCalibrationTriggered ||
          rep.sealedBlocked ||
          rep.collisionHit ||
          rep.instantFatalCause ||
          (!primaryHazard.victoryTriggered &&
            !primaryHazard.helixCalibrationTriggered &&
            !primaryHazard.sealedBlocked &&
            !primaryHazard.collisionHit &&
            !primaryHazard.instantFatalCause &&
            (rep.warningLevel > primaryHazard.warningLevel ||
              (rep.warningLevel === primaryHazard.warningLevel && rep.dist < primaryHazard.dist)));
        if (isMoreUrgent) {
          primaryHazard = rep;
        }
      }

      // Evaluate 3A Dynamic Deep-Space Encounters (10 dynamic events + Dark Forest Outer Rim escalation!)
      if (this.encounters) {
        encounterReport = this.encounters.update(
          dt,
          this.elapsed,
          this.flight.position,
          this.flight.forwardDir,
          this.flight.rightDir,
          this.flight.upDir,
          this.flight.warpFactor > 0.35,
          3.6,
          voidDepthVisual
        );
        if (encounterReport.forceVector) totalForce.add(encounterReport.forceVector);
        solarFlareVisual = encounterReport.solarFlareVisual || 0;
        gammaGlitchVisual = encounterReport.gammaGlitchVisual || 0;
        maxHazardShake = Math.max(maxHazardShake, encounterReport.hazardDepth || 0);
        maxCryo = Math.max(maxCryo, encounterReport.cryoImpulse || 0);
        if (encounterReport.interdictHyperCruise) interdictHyperCruise = true;
        empTorque = Math.max(empTorque, encounterReport.empTorque || 0);
        if (encounterReport.triggerBoost) {
          this.flight.triggerSlingshotBoost();
        }
        // Merge dynamic encounter crisis/warnings & thermal surges seamlessly into primaryHazard
        if (primaryHazard) {
          if (encounterReport.cryoImpulse > 0) {
            primaryHazard = {
              ...primaryHazard,
              cryoIntensity: Math.max(primaryHazard.cryoIntensity || 0, encounterReport.cryoImpulse),
            };
          }
          if (encounterReport.heatImpulse > 0) {
            primaryHazard = {
              ...primaryHazard,
              heatIntensity: Math.max(primaryHazard.heatIntensity || 0, encounterReport.heatImpulse),
            };
          }
          if (encounterReport.instantFatalCause && !primaryHazard.instantFatalCause) {
            primaryHazard = { ...primaryHazard, instantFatalCause: encounterReport.instantFatalCause };
          }
          if (encounterReport.collisionHit && !primaryHazard.collisionHit) {
            primaryHazard = { ...primaryHazard, collisionHit: encounterReport.collisionHit };
          }
          if (encounterReport.inCriticalZone) {
            const tighterLimit = primaryHazard.inCriticalZone
              ? Math.min(primaryHazard.criticalLimitSec || 9, encounterReport.criticalLimitSec || 9)
              : encounterReport.criticalLimitSec;
            const useEncounterCrit =
              !primaryHazard.inCriticalZone ||
              (encounterReport.criticalLimitSec || 9) <= (primaryHazard.criticalLimitSec || 9);
            primaryHazard = {
              ...primaryHazard,
              inCriticalZone: true,
              criticalLimitSec: tighterLimit,
              criticalFatalCause: useEncounterCrit
                ? encounterReport.criticalFatalCause
                : primaryHazard.criticalFatalCause,
              criticalLabel: useEncounterCrit ? encounterReport.criticalLabel : primaryHazard.criticalLabel,
              continuousDps: (primaryHazard.continuousDps || 0) + (encounterReport.continuousDps || 0),
              hazardDepth: Math.max(primaryHazard.hazardDepth || 0, encounterReport.hazardDepth || 0),
            };
          } else if (encounterReport.continuousDps > 0) {
            primaryHazard = {
              ...primaryHazard,
              continuousDps: (primaryHazard.continuousDps || 0) + encounterReport.continuousDps,
            };
          }
          if (encounterReport.warningLevel >= primaryHazard.warningLevel && encounterReport.warningText) {
            primaryHazard = {
              ...primaryHazard,
              warningLevel: encounterReport.warningLevel,
              warningText: encounterReport.warningText,
              warningSub: encounterReport.warningSub,
            };
          }
        }
      }

      // Evaluate interplanetary asteroid belt & starlight boost rings between planets!
      const corridor = this.spaceEnv.evaluateCorridor(dt, this.flight.position, 3.6);
      if (corridor.boostGateLabel) {
        corridorBoostLabel = corridor.boostGateLabel;
        this.flight.triggerSlingshotBoost();
      }
      if (corridor.collisionHit && primaryHazard && !primaryHazard.collisionHit && !primaryHazard.instantFatalCause) {
        primaryHazard = { ...primaryHazard, collisionHit: corridor.collisionHit };
      }

      if (primaryHazard?.inSlingshotZone) {
        this.flight.triggerSlingshotBoost();
      }

      flightStats = this.flight.update(
        dt,
        totalForce,
        {
          hazardShake: maxHazardShake,
          cryoSlow: maxCryo,
          nearestAltitude,
          interdictHyperCruise,
          empTorque,
        },
        this.camera
      );

      // Sync Ark 360° world transform & Option A upright-to-spearhead warp attitude!
      this.arkGroup.position.copy(this.flight.position);
      this.arkGroup.quaternion.copy(this.flight.headingQuat);
      this.arkAttitudeGroup.rotation.set(-this.flight.treePitchTilt, 0, this.flight.visualBank);

      // Dynamic post-processing for warp speed, slingshot, solar flare, gamma/EMP & critical hazard stress
      const warpAberr =
        0.0005 +
        flightStats.warpFactor * 0.0095 +
        (flightStats.isSlingshot ? 0.004 : 0) +
        maxHazardShake * 0.011;
      this.chromaticPass.uniforms.uAberration.value = THREE.MathUtils.lerp(
        this.chromaticPass.uniforms.uAberration.value,
        warpAberr,
        Math.min(1, dt * 6)
      );

      const critPulse = primaryHazard?.inCriticalZone ? Math.max(0.42, primaryHazard.hazardDepth || 0.5) : 0;
      this.dangerPulse = Math.max(critPulse, Math.max(0, this.dangerPulse - dt * 2.2));
      this.chromaticPass.uniforms.uDangerPulse.value = this.dangerPulse;
      this.chromaticPass.uniforms.uSolarFlare.value = solarFlareVisual;
      this.chromaticPass.uniforms.uGammaGlitch.value = gammaGlitchVisual;
      this.chromaticPass.uniforms.uVoidFold.value = THREE.MathUtils.lerp(
        this.chromaticPass.uniforms.uVoidFold.value,
        voidDepthVisual,
        Math.min(1, dt * 4)
      );

      if (voidDepthVisual > 0.04 && primaryHazard && primaryHazard.warningLevel < 2) {
        primaryHazard = {
          ...primaryHazard,
          warningLevel: 1,
          warningText: '🌌 黑暗森林边界 · OUTER RIM SPACE-TIME CURVATURE',
          warningSub: '已驶出核心星域，极危天灾频率激增！继续深入将触发爱因斯坦时空曲率折跃！',
        };
      }

      this.propulsion.update(dt, this.elapsed, flightStats.throttle, flightStats.warpFactor, critPulse);
      if (primaryHazard) primaryHazard.windIntensity = Math.max(primaryHazard.windIntensity || 0, maxWind);
    } else if (this.cameraMode === 'landed' && this._landedFrame) {
      this.chromaticPass.uniforms.uSolarFlare.value = 0;
      this.chromaticPass.uniforms.uGammaGlitch.value = 0;
      this.chromaticPass.uniforms.uVoidFold.value = 0;
      this.chromaticPass.uniforms.uDangerPulse.value = 0;
      this.landedOrbitAngle += dt * 0.11;
      const { planetCenter, upN, tangA, tangB, lookTarget, horizR, vertH } = this._landedFrame;
      this.camera.position
        .copy(planetCenter)
        .addScaledVector(tangA, Math.cos(this.landedOrbitAngle) * horizR)
        .addScaledVector(tangB, Math.sin(this.landedOrbitAngle) * horizR)
        .addScaledVector(upN, vertH);
      this.camera.up.copy(upN);
      this.camera.lookAt(lookTarget);
    } else if (this.cameraMode === 'landing') {
      this.chromaticPass.uniforms.uSolarFlare.value = 0;
      this.chromaticPass.uniforms.uGammaGlitch.value = 0;
      this.chromaticPass.uniforms.uVoidFold.value = 0;
      if (this.cutsceneLookTarget) this.camera.lookAt(this.cutsceneLookTarget);
      this.propulsion.update(dt, this.elapsed, 0.35, 0.0, 0.0);
    } else if (this.cameraMode === 'gameover') {
      this.chromaticPass.uniforms.uSolarFlare.value = 0;
      this.chromaticPass.uniforms.uGammaGlitch.value = 0;
      this.chromaticPass.uniforms.uVoidFold.value = 0;
      this.camera.position.addScaledVector(this.flight.forwardDir, -3.5 * dt);
      this.camera.lookAt(this.arkGroup.position);
    } else {
      this.chromaticPass.uniforms.uSolarFlare.value = 0;
      this.chromaticPass.uniforms.uGammaGlitch.value = 0;
      this.chromaticPass.uniforms.uVoidFold.value = 0;
      this.propulsion.update(dt, this.elapsed, 0.25, 0.0, 0.0);
    }

    // 3) Keep Milky Way skybox & infinite parallax space dust centered on camera
    this.skyDome.position.copy(this.camera.position);
    this.skyDome.rotation.y = 2.65 + this.elapsed * 0.0015;
    this.spaceEnv.update(
      dt,
      this.elapsed,
      this.camera,
      this.arkGroup.quaternion,
      flightStats.speed,
      flightStats.warpFactor,
      flightStats.isSlingshot,
      solarFlareVisual
    );

    // 4) JWST summit star scintillation
    if (!this.isShannonMode && this.cameraMode !== 'gameover') {
      const summitPulse = (3.2 + Math.sin(this.elapsed * 2.1) * 0.16) * (1 + flightStats.warpFactor * 0.35);
      this.summitSpikeSprite.scale.set(summitPulse, summitPulse, 1);
      const coronaPulse = 1.85 + Math.sin(this.elapsed * 1.6 + 1.0) * 0.14;
      this.summitCorona.scale.set(coronaPulse, coronaPulse, 1);
    }

    // 5) Synchronize 42 classmate stars with exact tree/SHANNON GPU shader morph
    const uImplode = this.galaxyStarUniforms.uImplode.value;
    const uExplode = this.galaxyStarUniforms.uExplode.value;
    const uMorph = this.galaxyStarUniforms.uMorph.value;
    const uSpin = this.galaxyStarUniforms.uSpinScale.value;
    const smoothM = uMorph * uMorph * (3.0 - 2.0 * uMorph);
    const swirl = Math.sin(smoothM * Math.PI) * 2.35;
    const swC = Math.cos(swirl);
    const swS = Math.sin(swirl);

    this.starNodes.forEach((node) => {
      const ang = this.elapsed * node.speed * uSpin;
      const c = Math.cos(ang);
      const s = Math.sin(ang);

      let tx = node.basePos.x * c - node.basePos.z * s;
      let ty = node.basePos.y;
      let tz = node.basePos.x * s + node.basePos.z * c;

      if (uImplode > 0.001) {
        tx *= 1.0 - uImplode * 0.82;
        ty = ty * (1.0 - uImplode * 0.6) + 0.65 * uImplode * 0.6;
        tz *= 1.0 - uImplode * 0.82;
      }

      let px = tx + (node.shannonPos.x - tx) * smoothM;
      let py = ty + (node.shannonPos.y - ty) * smoothM;
      let pz = tz + (node.shannonPos.z - tz) * smoothM;

      if (Math.abs(swirl) > 0.001) {
        const rx = px * swC - pz * swS;
        const rz = px * swS + pz * swC;
        px = rx;
        pz = rz;
      }

      if (uExplode > 0.001) {
        px += node.explodeVec.x * uExplode;
        py += node.explodeVec.y * uExplode;
        pz += node.explodeVec.z * uExplode;
      }

      if (smoothM > 0.5) {
        py += Math.sin(this.elapsed * 0.85 + node.phase * 3.0) * 0.025 * smoothM;
      }

      node.sprite.position.set(px, py, pz);

      if (node.lit) {
        const pulse = 1.0 + Math.sin(this.elapsed * 2.4 + node.phase) * 0.09;
        node.sprite.scale.set(node.baseScale * pulse, node.baseScale * pulse, 1);
      }
    });

    // 6) Cutscene warp streaks & particle bursts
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
      this.burstLife = Math.max(0, this.burstLife - dt * 0.52);
      const bAttr = this.burstParticles.geometry.attributes.position;
      const drag = Math.pow(0.955, dt * 60);
      for (let i = 0; i < bAttr.count; i++) {
        this.burstVelocities[i * 3] *= drag;
        this.burstVelocities[i * 3 + 1] *= drag;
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

    // 7) Camera control handoff
    if (this.cameraMode === 'cutscene' && this.cutsceneLookTarget) {
      this.camera.lookAt(this.cutsceneLookTarget);
    } else if (this.cameraMode === 'shannon') {
      this.controls.update();
    }

    // 8) Notify App Orchestrator for Game State, HUD Telemetry, and Spatial Audio
    if (this.onTelemetryTick) {
      const planetWps = this.cameraMode === 'flight' ? this.getProjectedWaypoints() : [];
      const encWps =
        this.cameraMode === 'flight' && this.encounters
          ? this.encounters.getProjectedWaypoints(this.camera, this.flight.position)
          : [];
      this.onTelemetryTick({
        dt,
        flightStats,
        hazardReport: primaryHazard,
        corridorBoostLabel,
        encounterReport,
        landingStatus,
        spaceTimeFolded,
        encounterLogs: this.encounters ? this.encounters.consumeNotifications() : [],
        waypoints: [...planetWps, ...encWps],
        activeFlight: this.cameraMode === 'flight' && !this.flightPaused,
      });
    }

    this.composer.render();
  }
}

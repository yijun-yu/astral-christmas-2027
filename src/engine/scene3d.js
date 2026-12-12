import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import gsap from 'gsap';
import { MASTER_THEME } from '../data/themes.js';

/**
 * Custom Post-Processing Shader: HoYoverse Chromatic Aberration Tell + Subtle Cinema Vignette
 */
const ChromaticVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAberration: { value: 0.0005 },
    uRadialGlow: { value: 0.0 },
    uGlowColor: { value: new THREE.Color(0xffd770) },
    uVignette: { value: 0.22 },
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

      float vig = smoothstep(0.96, 0.28, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

function createStarFlareTexture() {
  const size = 192;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.42);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.16, 'rgba(255, 236, 185, 0.65)');
  grad.addColorStop(0.42, 'rgba(255, 210, 128, 0.12)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);
  const drawSpike = (length, thickness, alpha) => {
    const g = ctx.createLinearGradient(-length, 0, length, 0);
    g.addColorStop(0, 'rgba(255, 240, 200, 0)');
    g.addColorStop(0.5, `rgba(255, 250, 232, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, length, thickness, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawSpike(size * 0.47, 1.8, 0.88);
  ctx.rotate(Math.PI / 2);
  drawSpike(size * 0.47, 1.8, 0.88);
  ctx.rotate(Math.PI / 4);
  drawSpike(size * 0.22, 1.1, 0.4);
  ctx.rotate(Math.PI / 2);
  drawSpike(size * 0.22, 1.1, 0.4);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createGlowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.28, 'rgba(255,232,170,0.45)');
  grad.addColorStop(0.6, 'rgba(255,215,140,0.08)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createAstrolabeDiscTexture() {
  const size = 768;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const sc = size / 1024;

  ctx.clearRect(0, 0, size, size);

  const wash = ctx.createRadialGradient(cx, cy, 8, cx, cy, 460 * sc);
  wash.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  wash.addColorStop(0.4, 'rgba(255, 255, 255, 0.06)');
  wash.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(cx, cy, 460 * sc, 0, Math.PI * 2);
  ctx.fill();

  const strokeCircle = (r, width, alpha, dash = []) => {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = width * sc;
    ctx.setLineDash(dash.map((d) => d * sc));
    ctx.beginPath();
    ctx.arc(cx, cy, r * sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  strokeCircle(468, 2.8, 0.72);
  strokeCircle(454, 1.3, 0.36);
  strokeCircle(412, 2.0, 0.58, [12, 10]);
  strokeCircle(358, 2.4, 0.65);
  strokeCircle(256, 1.8, 0.5);
  strokeCircle(176, 1.6, 0.44, [6, 8]);
  strokeCircle(104, 2.0, 0.65);

  ctx.save();
  ctx.translate(cx, cy);
  for (let rot = 0; rot < 2; rot++) {
    ctx.save();
    ctx.rotate((rot * Math.PI) / 4);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1.4 * sc;
    const s = (358 / Math.SQRT2) * sc;
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.restore();
  }

  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const isMajor = i % 4 === 0;
    const isHalf = i % 2 === 0;
    ctx.save();
    ctx.rotate(a);

    ctx.strokeStyle = `rgba(255, 255, 255, ${isMajor ? 0.78 : isHalf ? 0.4 : 0.22})`;
    ctx.lineWidth = (isMajor ? 2.2 : 1.1) * sc;
    ctx.beginPath();
    ctx.moveTo((isMajor ? 412 : 430) * sc, 0);
    ctx.lineTo(454 * sc, 0);
    ctx.stroke();

    if (isMajor) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.1 * sc;
      ctx.beginPath();
      ctx.moveTo(104 * sc, 0);
      ctx.lineTo(358 * sc, 0);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.moveTo((468 - 9) * sc, 0);
      ctx.lineTo(468 * sc, -5.5 * sc);
      ctx.lineTo((468 + 9) * sc, 0);
      ctx.lineTo(468 * sc, 5.5 * sc);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createSpiralRibbonGeometry({
  turns = 4.5,
  phaseOffset = 0,
  bottomY = -3.4,
  topY = 4.25,
  bottomRadius = 3.55,
  topRadius = 0.28,
  bottomWidth = 0.17,
  topWidth = 0.045,
  segments = 132,
}) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * Math.PI * 2 * turns + phaseOffset;
    const y = bottomY + t * (topY - bottomY);
    const radius = THREE.MathUtils.lerp(bottomRadius, topRadius, Math.pow(t, 0.88));
    const halfW = THREE.MathUtils.lerp(bottomWidth, topWidth, t) * 0.5;

    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;

    const nx = Math.cos(angle) * 0.28;
    const nz = Math.sin(angle) * 0.28;

    positions.push(cx - nx * halfW, y - halfW, cz - nz * halfW);
    positions.push(cx + nx * halfW, y + halfW, cz + nz * halfW);
    uvs.push(t, 0, t, 1);

    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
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
    this.haloTiers = [];
    this.burstLife = 0;

    this._initRenderer();
    this._initScene();
    this._initSkyAndAurora();
    this._initHaloSculptureTree();
    this._initSilkRibbons();
    this._initStardustVeil();
    this._initAstrolabeSanctuary();
    this._initSummitCrown();
    this._initSnowAndStarfield();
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
    // Cap pixel ratio at 1.25 so classroom & Retina laptops run effortlessly at silky 60fps!
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
  }

  _initScene() {
    const t = this.theme.three;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(t.bgTop);
    this.scene.fog = new THREE.FogExp2(t.fogColor, t.fogDensity);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 200);
    this.defaultCamPos = new THREE.Vector3(0, 1.4, 15.6);
    this.defaultTarget = new THREE.Vector3(0, 0.05, 0);
    this.camera.position.copy(this.defaultCamPos);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 7.4;
    this.controls.maxDistance = 21.5;
    this.controls.minPolarAngle = Math.PI * 0.2;
    this.controls.maxPolarAngle = Math.PI * 0.58;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.36;

    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    this.ornamentsGroup = new THREE.Group();
    this.treeGroup.add(this.ornamentsGroup);

    this.ambientLight = new THREE.AmbientLight(0xdcebff, 0.72);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.PointLight(0xffe099, 2.4, 28);
    this.keyLight.position.set(0, 5.2, 5.5);
    this.scene.add(this.keyLight);

    this.glowTex = createGlowTexture();
    this.starFlareTex = createStarFlareTexture();
    this.astrolabeTex = createAstrolabeDiscTexture();
  }

  _initSkyAndAurora() {
    const t = this.theme.three;

    // 3-stop luminous HoYoverse sky dome with atmospheric backlight baked right in (ZERO extra overdraw!)
    const skyGeo = new THREE.SphereGeometry(90, 24, 18);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(t.bgTop) },
        uMidColor: { value: new THREE.Color(t.bgMid) },
        uHorizonColor: { value: new THREE.Color(t.bgHorizon) },
        uAuraColor: { value: new THREE.Color(t.bgCenterAura) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uAuraColor;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.22, 0.16, h));
          col = mix(col, uTopColor, smoothstep(0.14, 0.65, h));

          // Soft atmospheric backlight glow centered gently behind the sculpture
          float centerBand = exp(-pow(h - 0.04, 2.0) * 9.0);
          col += uAuraColor * centerBand * 0.22;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Lightweight sweeping Aurora Veil (24x8 mesh instead of 64x16 — silky & fast!)
    const auroraGeo = new THREE.PlaneGeometry(52, 18, 24, 6);
    const pos = auroraGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setZ(i, Math.cos(x * 0.05) * -6.5 - 15.0);
    }

    this.auroraUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(t.auroraA) },
      uColorB: { value: new THREE.Color(t.auroraB) },
      uColorC: { value: new THREE.Color(t.auroraC) },
    };

    const auroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: this.auroraUniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.14 + uTime * 0.4) * 1.2;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        varying vec2 vUv;
        void main() {
          float w1 = sin(vUv.x * 8.0 + uTime * 0.45) * 0.5 + 0.5;
          float w2 = sin(vUv.x * 13.0 - uTime * 0.35 + vUv.y * 2.0) * 0.5 + 0.5;
          float curtains = pow(w1 * 0.6 + w2 * 0.4, 1.8);
          float vFade = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float hFade = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
          vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.65, vUv.y + w1 * 0.2));
          col = mix(col, uColorC, smoothstep(0.55, 0.92, w2) * 0.45);
          gl_FragColor = vec4(col, curtains * vFade * hFade * 0.36);
        }
      `,
    });

    const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    auroraMesh.position.set(0, 6.0, -5.0);
    this.scene.add(auroraMesh);
  }

  /**
   * 9-Tier Sculpted Metallic-Gold & Starlight-Cyan Halovian Halo Tree.
   * Uses restrained NormalBlending Fresnel metallic glow (ZERO fluorescent white blowout!)
   * and a single InstancedMesh for all diamond star-notches (minimal draw calls -> silky 60fps!).
   */
  _initHaloSculptureTree() {
    const t = this.theme.three;
    this.haloSculptureGroup = new THREE.Group();
    this.treeGroup.add(this.haloSculptureGroup);

    this.haloSharedUniforms = {
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color(t.haloPrimary) },
      uSecondary: { value: new THREE.Color(t.haloSecondary) },
      uAccent: { value: new THREE.Color(t.haloAccent) },
      uEnergy: { value: 1.0 },
    };

    const tierCount = 9;
    const diamondGeo = new THREE.OctahedronGeometry(0.062, 0);
    diamondGeo.scale(0.58, 1.55, 0.58);
    const diamondMat = new THREE.MeshBasicMaterial({
      color: t.haloAccent,
      transparent: true,
      opacity: 0.88,
    });

    const dummy = new THREE.Object3D();

    for (let i = 0; i < tierCount; i++) {
      const frac = i / (tierCount - 1);
      const y = -3.15 + frac * 6.85;
      const radius = THREE.MathUtils.lerp(3.45, 0.56, Math.pow(frac, 0.86));
      const tubeR = THREE.MathUtils.lerp(0.028, 0.017, frac);

      const tierGroup = new THREE.Group();
      tierGroup.position.y = y;

      const tiltMag = 0.055 + (i % 2 === 0 ? 0.025 : -0.02);
      tierGroup.rotation.x = Math.sin(i * 1.7) * tiltMag;
      tierGroup.rotation.z = Math.cos(i * 1.3) * tiltMag;

      // 1) Primary Sculpted Metallic-Fresnel Halo Ring (NormalBlending -> keeps rich gold & sapphire saturation!)
      const primaryGeo = new THREE.TorusGeometry(radius, tubeR, 10, 72);
      const primaryMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: true,
        uniforms: {
          uTime: this.haloSharedUniforms.uTime,
          uPrimary: this.haloSharedUniforms.uPrimary,
          uSecondary: this.haloSharedUniforms.uSecondary,
          uAccent: this.haloSharedUniforms.uAccent,
          uEnergy: this.haloSharedUniforms.uEnergy,
          uIsGold: { value: i % 2 === 0 ? 1.0 : 0.0 },
          uPhase: { value: i * 1.15 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uPrimary;
          uniform vec3 uSecondary;
          uniform vec3 uAccent;
          uniform float uEnergy;
          uniform float uIsGold;
          uniform float uPhase;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;

          void main() {
            float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 1.9);

            // Subtle traveling shimmer glint around each metallic halo
            float wave = sin(vUv.x * 12.56637 - uTime * 1.65 + uPhase) * 0.5 + 0.5;
            float glint = pow(wave, 4.0);

            // Alternate champagne gold rings & crystalline sapphire-cyan rings for crisp visual layering
            vec3 ringCol = mix(uSecondary, uPrimary, uIsGold);
            vec3 shaded = ringCol * (0.58 + fresnel * 0.36);
            vec3 col = mix(shaded, uAccent, glint * 0.52 + fresnel * 0.18);

            // Keep luminance firmly below whiteout except tiny glint peaks & cutscene boost
            col *= (0.78 + glint * 0.38) * uEnergy;
            gl_FragColor = vec4(col, 0.88);
          }
        `,
      });
      const primaryMesh = new THREE.Mesh(primaryGeo, primaryMat);
      primaryMesh.rotation.x = Math.PI / 2;
      tierGroup.add(primaryMesh);

      // 2) Delicate Outer Hairline Filigree Halo
      const filigreeGeo = new THREE.TorusGeometry(radius + 0.15, 0.007, 6, 64);
      const filigreeMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? t.haloSecondary : t.haloPrimary,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      const filigreeMesh = new THREE.Mesh(filigreeGeo, filigreeMat);
      filigreeMesh.rotation.x = Math.PI / 2;
      filigreeMesh.position.y = -0.055;
      tierGroup.add(filigreeMesh);

      // 3) All Diamond Star-Notches for this ring batched into ONE single InstancedMesh!
      const notchCount = Math.max(6, Math.round(12 - frac * 6));
      const instancedNotches = new THREE.InstancedMesh(diamondGeo, diamondMat, notchCount);
      const notchScale = THREE.MathUtils.lerp(0.95, 0.65, frac);
      for (let n = 0; n < notchCount; n++) {
        const a = (n / notchCount) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
        dummy.scale.setScalar(notchScale);
        dummy.updateMatrix();
        instancedNotches.setMatrixAt(n, dummy.matrix);
      }
      instancedNotches.instanceMatrix.needsUpdate = true;
      tierGroup.add(instancedNotches);

      this.haloSculptureGroup.add(tierGroup);
      this.haloTiers.push({
        group: tierGroup,
        speed: (i % 2 === 0 ? 1 : -1) * (0.12 + frac * 0.18),
        baseY: y,
        phase: i * 0.7,
      });
    }
  }

  /**
   * Dual Gossamer Translucent 3D Silk Light Ribbons (delicate flowing sheer silk, zero glare!)
   */
  _initSilkRibbons() {
    const t = this.theme.three;
    this.ribbonUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(t.ribbonA) },
      uColorB: { value: new THREE.Color(t.ribbonB) },
      uEnergy: { value: 1.0 },
    };

    const makeRibbonMat = (strandIndex) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: this.ribbonUniforms.uTime,
          uColorA: this.ribbonUniforms.uColorA,
          uColorB: this.ribbonUniforms.uColorB,
          uEnergy: this.ribbonUniforms.uEnergy,
          uStrand: { value: strandIndex },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uStrand;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.y += sin(uv.x * 20.0 - uTime * 2.0 + uStrand * 3.14) * 0.04;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          uniform float uEnergy;
          uniform float uStrand;
          varying vec2 vUv;

          void main() {
            float across = sin(vUv.y * 3.14159265);
            float silk = pow(across, 1.6);
            float thread = exp(-pow((vUv.y - 0.5) * 8.0, 2.0));

            float flow = sin(vUv.x * 22.0 - uTime * 2.5 + uStrand * 2.0) * 0.5 + 0.5;
            float shimmer = 0.45 + pow(flow, 2.4) * 0.55;
            float endFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);

            vec3 baseCol = mix(uColorA, uColorB, uStrand);
            vec3 col = baseCol * (0.72 + thread * 0.35) * uEnergy;
            float alpha = (silk * 0.22 + thread * 0.36) * shimmer * endFade;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });

    this.ribbonMeshA = new THREE.Mesh(
      createSpiralRibbonGeometry({ turns: 4.5, phaseOffset: 0, bottomWidth: 0.18, topWidth: 0.045 }),
      makeRibbonMat(0.0)
    );
    this.ribbonMeshB = new THREE.Mesh(
      createSpiralRibbonGeometry({ turns: 4.5, phaseOffset: Math.PI, bottomRadius: 3.35, bottomWidth: 0.14, topWidth: 0.04 }),
      makeRibbonMat(1.0)
    );
    this.treeGroup.add(this.ribbonMeshA);
    this.treeGroup.add(this.ribbonMeshB);
  }

  /**
   * Fine Sparkling Stardust Veil (1,150 crisp pinpoints — clean, atmospheric, lightweight!)
   */
  _initStardustVeil() {
    const t = this.theme.three;
    const count = 1150;
    const pos = new Float32Array(count * 3);
    const mixAttr = new Float32Array(count);
    const sizeAttr = new Float32Array(count);
    const phaseAttr = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = Math.pow(Math.random(), 0.85);
      const y = -3.3 + u * 7.65;
      const coneR = Math.pow(1.0 - u, 0.86) * 3.5;
      const angle = Math.random() * Math.PI * 2;
      const shell = 0.38 + Math.pow(Math.random(), 0.55) * 0.68;
      const r = coneR * shell;

      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(angle) * r;

      mixAttr[i] = Math.min(1.0, u * 0.72 + (shell > 0.88 ? 0.24 : 0));
      sizeAttr[i] = 2.8 + Math.random() * 4.0;
      phaseAttr[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aMix', new THREE.BufferAttribute(mixAttr, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizeAttr, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phaseAttr, 1));

    this.foliageUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uCoreLow: { value: new THREE.Color(t.mistLow) },
      uCoreHigh: { value: new THREE.Color(t.mistHigh) },
      uTip: { value: new THREE.Color(t.mistTip) },
      uEnergy: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: this.foliageUniforms,
      vertexShader: /* glsl */ `
        attribute float aMix;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uEnergy;
        varying float vMix;
        varying float vTwinkle;

        void main() {
          vMix = aMix;
          vec3 p = position;
          float drift = uTime * 0.12;
          float c = cos(drift);
          float s = sin(drift);
          p.xz = mat2(c, -s, s, c) * p.xz;

          vTwinkle = 0.45 + 0.55 * sin(uTime * 2.5 + aPhase * 3.0);
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio * (11.0 / -mvPos.z) * (0.75 + 0.3 * vTwinkle) * uEnergy;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCoreLow;
        uniform vec3 uCoreHigh;
        uniform vec3 uTip;
        varying float vMix;
        varying float vTwinkle;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * d * 36.0);
          vec3 col = mix(uCoreLow, uCoreHigh, smoothstep(0.0, 0.7, vMix));
          col = mix(col, uTip, smoothstep(0.7, 1.0, vMix));
          gl_FragColor = vec4(col, core * vTwinkle * 0.52);
        }
      `,
    });

    this.treeGroup.add(new THREE.Points(geo, mat));
  }

  _initAstrolabeSanctuary() {
    const t = this.theme.three;
    this.astrolabeGroup = new THREE.Group();
    this.astrolabeGroup.position.y = -3.82;
    this.treeGroup.add(this.astrolabeGroup);

    const discGeo = new THREE.PlaneGeometry(11.2, 11.2);
    this.astrolabeDisc = new THREE.Mesh(
      discGeo,
      new THREE.MeshBasicMaterial({
        map: this.astrolabeTex,
        color: t.astrolabeColor,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.astrolabeDisc.rotation.x = -Math.PI / 2;
    this.astrolabeGroup.add(this.astrolabeDisc);

    const innerDiscGeo = new THREE.PlaneGeometry(6.6, 6.6);
    this.astrolabeInner = new THREE.Mesh(
      innerDiscGeo,
      new THREE.MeshBasicMaterial({
        map: this.astrolabeTex,
        color: t.astrolabeAccent,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.astrolabeInner.rotation.x = -Math.PI / 2;
    this.astrolabeInner.position.y = 0.03;
    this.astrolabeGroup.add(this.astrolabeInner);

    // Metallic rim rings
    for (const cfg of [
      { radius: 4.5, tube: 0.018, opacity: 0.68 },
      { radius: 5.3, tube: 0.012, opacity: 0.36 },
    ]) {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.radius, cfg.tube, 8, 84),
        new THREE.MeshBasicMaterial({
          color: t.astrolabeAccent,
          transparent: true,
          opacity: cfg.opacity,
          depthWrite: false,
        })
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.05;
      this.astrolabeGroup.add(mesh);
    }

    // Whisper-soft translucent central starlight spire (very subtle so it never washes out rings)
    const beamGeo = new THREE.CylinderGeometry(0.025, 0.14, 8.2, 16, 1, true);
    this.coreBeamUniforms = {
      uColor: { value: new THREE.Color(t.coreBeamColor) },
      uTime: { value: 0 },
    };
    const beamMesh = new THREE.Mesh(
      beamGeo,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: this.coreBeamUniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
            float pulse = 0.7 + 0.3 * sin(vUv.y * 14.0 - uTime * 2.0);
            gl_FragColor = vec4(uColor, vFade * pulse * 0.14);
          }
        `,
      })
    );
    beamMesh.position.y = 0.45;
    this.treeGroup.add(beamMesh);
  }

  _initSummitCrown() {
    const t = this.theme.three;
    this.summitGroup = new THREE.Group();
    this.summitGroup.position.set(0, 4.65, 0);
    this.treeGroup.add(this.summitGroup);

    this.summitMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e2,
      emissive: new THREE.Color(t.starTopColor),
      emissiveIntensity: 1.25,
      roughness: 0.14,
      metalness: 0.85,
    });

    const verticalSpike = new THREE.OctahedronGeometry(0.28, 0);
    verticalSpike.scale(0.4, 2.25, 0.4);
    const horizontalSpike = new THREE.OctahedronGeometry(0.28, 0);
    horizontalSpike.scale(1.95, 0.38, 0.38);
    const depthSpike = new THREE.OctahedronGeometry(0.28, 0);
    depthSpike.scale(0.38, 0.38, 1.95);

    this.summitStarCore = new THREE.Group();
    this.summitStarCore.add(new THREE.Mesh(verticalSpike, this.summitMat));
    this.summitStarCore.add(new THREE.Mesh(horizontalSpike, this.summitMat));
    this.summitStarCore.add(new THREE.Mesh(depthSpike, this.summitMat));
    this.summitGroup.add(this.summitStarCore);

    // Crisp Penacony Halovian Vertical Sacred Crown (loved by the user!)
    this.crownGroup = new THREE.Group();
    this.summitGroup.add(this.crownGroup);

    const crownMat = new THREE.MeshBasicMaterial({
      color: t.crownColor,
      transparent: true,
      opacity: 0.85,
    });
    this.crownGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.02, 10, 56), crownMat));
    this.crownGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.011, 8, 48), crownMat));

    const spikeGeo = new THREE.OctahedronGeometry(0.075, 0);
    spikeGeo.scale(0.42, 2.0, 0.42);
    const crownSpikes = new THREE.InstancedMesh(spikeGeo, crownMat, 8);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.scale.setScalar(i % 2 === 0 ? 1.1 : 0.7);
      dummy.updateMatrix();
      crownSpikes.setMatrixAt(i, dummy.matrix);
    }
    crownSpikes.instanceMatrix.needsUpdate = true;
    this.crownGroup.add(crownSpikes);

    this.summitHaloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.012, 8, 56),
      new THREE.MeshBasicMaterial({ color: t.starTopColor, transparent: true, opacity: 0.62 })
    );
    this.summitHaloRing.rotation.x = Math.PI * 0.36;
    this.summitGroup.add(this.summitHaloRing);

    this.summitFlare = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.starFlareTex,
        color: t.starTopColor,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.summitFlare.scale.set(1.9, 1.9, 1);
    this.summitGroup.add(this.summitFlare);
  }

  /**
   * 100% GPU-Shader Animated Snowfall + Starfield (ZERO per-frame CPU array updates!)
   */
  _initSnowAndStarfield() {
    const t = this.theme.three;

    const starCount = 1100;
    const sPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 34 + Math.random() * 50;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      sPos[i * 3 + 1] = r * Math.cos(phi);
      sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this.starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xe6f0ff,
        size: 0.16,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    this.scene.add(this.starField);

    // GPU-driven Snowfall (460 smooth snowflakes — 0 CPU work per frame!)
    const snowCount = 460;
    const snPos = new Float32Array(snowCount * 3);
    const snSpeed = new Float32Array(snowCount);
    const snPhase = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snPos[i * 3] = (Math.random() - 0.5) * 30;
      snPos[i * 3 + 1] = Math.random() * 20;
      snPos[i * 3 + 2] = (Math.random() - 0.5) * 30;
      snSpeed[i] = 0.35 + Math.random() * 0.55;
      snPhase[i] = Math.random() * Math.PI * 2;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snPos, 3));
    snowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(snSpeed, 1));
    snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(snPhase, 1));

    this.snowUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
      uColor: { value: new THREE.Color(t.snowColor) },
    };

    const snowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: this.snowUniforms,
      vertexShader: /* glsl */ `
        attribute float aSpeed;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vec3 p = position;
          p.y = mod(p.y - uTime * aSpeed, 20.0) - 5.5;
          p.x += sin(uTime * 0.55 + aPhase) * 0.45;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (4.2 * uPixelRatio) * (10.0 / max(2.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float g = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(uColor, g * g * 0.48);
        }
      `,
    });
    this.scene.add(new THREE.Points(snowGeo, snowMat));
  }

  _initCutsceneRig() {
    this.cutsceneGroup = new THREE.Group();
    this.scene.add(this.cutsceneGroup);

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

    this.cometGroup = new THREE.Group();
    this.cometGroup.visible = false;
    this.cutsceneGroup.add(this.cometGroup);

    this.cometCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.cometGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), this.cometCoreMat));

    this.cometFlareMat = new THREE.SpriteMaterial({
      map: this.starFlareTex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometFlare = new THREE.Sprite(this.cometFlareMat);
    this.cometFlare.scale.set(3.4, 3.4, 1);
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
      uColor: { value: new THREE.Color(0x67e8f9) },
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
          gl_FragColor = vec4(uColor + vec3(0.3 * g), g * vFade * uOpacity);
        }
      `,
    });
    this.cometTrail = new THREE.Points(trailGeo, trailMat);
    this.cutsceneGroup.add(this.cometTrail);

    const shockGeo = new THREE.RingGeometry(0.3, 0.52, 48);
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

    const burstCount = 520;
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

    // Half-resolution Bloom -> 4x faster GPU fillrate while keeping silky dreamy highlight bloom!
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
    });
  }

  rebuildStarNodes(roster, litIdSet = new Set()) {
    while (this.ornamentsGroup.children.length > 0) {
      this.ornamentsGroup.remove(this.ornamentsGroup.children[0]);
    }
    this.starNodes.clear();

    const total = Math.max(1, roster.length);
    const goldenAngle = 2.399963229728653;
    const treeBottom = -3.15;
    const treeSpan = 6.75;
    const maxRadius = 3.45;

    const crystalGeo = new THREE.OctahedronGeometry(0.11, 0);
    crystalGeo.scale(0.8, 1.48, 0.8);

    roster.forEach((member, idx) => {
      const u = total === 1 ? 0.5 : idx / (total - 1);
      const adjustedU = 0.04 + u * 0.88;
      const y = treeBottom + adjustedU * treeSpan;
      const radius = THREE.MathUtils.lerp(maxRadius, 0.58, Math.pow(adjustedU, 0.86)) + 0.16;
      const theta = idx * goldenAngle;

      const pos = new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      const isLit = litIdSet.has(member.id);
      const colorHex = isLit ? this.theme.three.litNodeColor : this.theme.three.unlitNodeColor;

      const mat = new THREE.MeshStandardMaterial({
        color: isLit ? 0xfff8dc : 0xb8d4f0,
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: isLit ? 1.7 : 0.35,
        roughness: 0.18,
        metalness: 0.72,
      });

      const mesh = new THREE.Mesh(crystalGeo, mat);
      mesh.position.copy(pos);
      const baseScale = isLit ? 1.28 : 0.7;
      mesh.scale.setScalar(baseScale);
      this.ornamentsGroup.add(mesh);

      const haloMat = new THREE.SpriteMaterial({
        map: this.starFlareTex,
        color: colorHex,
        transparent: true,
        opacity: isLit ? 0.82 : 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.copy(pos);
      const haloScale = isLit ? 0.78 : 0.28;
      halo.scale.set(haloScale, haloScale, 1);
      this.ornamentsGroup.add(halo);

      this.starNodes.set(member.id, {
        member,
        mesh,
        halo,
        pos,
        lit: isLit,
        baseScale,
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

    node.mesh.material.color.setHex(0xfff8dc);
    gsap.to(node.mesh.material.emissive, { r: c.r, g: c.g, b: c.b, duration: 0.7 });
    gsap.to(node.mesh.material, { emissiveIntensity: 1.85, duration: 0.7 });
    gsap.to(node.halo.material.color, { r: c.r, g: c.g, b: c.b, duration: 0.7 });
    gsap.to(node.halo.material, { opacity: 0.86, duration: 0.7 });

    const targetScale = 1.3;
    node.baseScale = targetScale;
    gsap.fromTo(
      node.mesh.scale,
      { x: targetScale * 2.1, y: targetScale * 2.1, z: targetScale * 2.1 },
      { x: targetScale, y: targetScale, z: targetScale, duration: 1.0, ease: 'elastic.out(1, 0.5)' }
    );
    gsap.to(node.halo.scale, { x: 0.82, y: 0.82, duration: 0.9, ease: 'power2.out' });

    if (withBurst) {
      this._triggerBurst(node.pos.clone().applyMatrix4(this.treeGroup.matrixWorld), litHex, 0.55);
    }
  }

  getProjectedLitNodes() {
    const results = [];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const temp = new THREE.Vector3();

    this.starNodes.forEach((node) => {
      if (!node.lit) return;
      temp.copy(node.pos).applyMatrix4(this.treeGroup.matrixWorld);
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
    this.controls.autoRotate = false;

    const palette = {
      wisdom: { tell: 0x7ce4ff, peak: 0xdff7ff, aberr: 0.017 },
      wealth: { tell: 0xffd566, peak: 0xffe89e, aberr: 0.019 },
      romance: { tell: 0xff9ec7, peak: 0xffe0ef, aberr: 0.019 },
      elation: { tell: 0xffa066, peak: 0xffd59e, aberr: 0.021 },
    }[tier] || { tell: 0xffd566, peak: 0xffe89e, aberr: 0.019 };

    const blue = new THREE.Color(0x67e8f9);
    const tellColor = new THREE.Color(palette.tell);
    const peakColor = new THREE.Color(palette.peak);

    this.cometCoreMat.color.setHex(0xffffff);
    this.cometFlareMat.color.copy(blue);
    this.trailUniforms.uColor.value.copy(blue);
    this.trailUniforms.uOpacity.value = 0;
    this.cometGroup.visible = true;
    this.cometFlare.scale.set(2.6, 2.6, 1);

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
    tl.to(this.controls.target, { x: 0, y: 6.2, z: 0, duration: 0.95, ease: 'power3.inOut' }, 0);
    tl.to(
      this.camera,
      { fov: 66, duration: 0.95, ease: 'power2.in', onUpdate: () => this.camera.updateProjectionMatrix() },
      0
    );
    tl.to(this.warpStreakMat, { opacity: 0.72, duration: 0.7, ease: 'power2.in' }, 0.12);
    tl.to(this.haloSharedUniforms.uEnergy, { value: 1.45, duration: 0.85 }, 0);
    tl.to(this.ribbonUniforms.uEnergy, { value: 1.6, duration: 0.85 }, 0);

    tl.to(this.trailUniforms.uOpacity, { value: 0.95, duration: 0.35 }, 0.65);
    tl.to(progressObj, { t: 1, duration: 1.72, ease: 'power2.in', onUpdate: updateCometPos }, 0.65);

    tl.call(() => hooks.onTell && hooks.onTell(tier), null, 1.42);
    tl.to(this.cometFlareMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.trailUniforms.uColor.value, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.warpStreakMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.cometFlare.scale, { x: 5.8, y: 5.8, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: palette.aberr, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.bloomPass, { strength: 1.15, threshold: 0.55, duration: 0.45 }, 1.42);
    tl.to(this.camera.position, { x: 0.25, y: 4.9, z: 12.2, duration: 0.9, ease: 'power2.in' }, 1.42);
    tl.to(this.controls.target, { x: 0, y: 4.65, z: 0, duration: 0.9, ease: 'power2.in' }, 1.42);

    tl.call(
      () => {
        this.cometGroup.visible = false;
        this.trailUniforms.uOpacity.value = 0;
        this.chromaticPass.uniforms.uGlowColor.value.copy(peakColor);
        this._triggerBurst(new THREE.Vector3(0, 4.65, 0), palette.peak, 1.2);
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
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0005, duration: 0.9, ease: 'power2.out' }, 2.48);
    tl.to(
      this.bloomPass,
      { strength: this.theme.three.bloomStrength, threshold: this.theme.three.bloomThreshold, duration: 0.9 },
      2.48
    );
    tl.to(this.haloSharedUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);
    tl.to(this.ribbonUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);

    tl.to(this.camera.position, { x: 0, y: 1.4, z: 15.6, duration: 1.05, ease: 'power3.out' }, 2.42);
    tl.to(this.controls.target, { x: 0, y: 0.05, z: 0, duration: 1.05, ease: 'power3.out' }, 2.42);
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
    tl.to(this.bloomPass, { strength: 1.05, threshold: 0.58, duration: 0.54 }, 0);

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
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0005, duration: 0.8, ease: 'power2.out' }, 0.62);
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
      gsap.fromTo(this.bloomPass, { strength: 1.0 }, { strength: this.theme.three.bloomStrength, duration: 1.5 });
    }, ordered.length * 52 + 200);
  }

  resetCameraToIdle() {
    this.controls.enabled = true;
    this.controls.autoRotate = true;
    gsap.to(this.camera.position, {
      x: this.defaultCamPos.x,
      y: this.defaultCamPos.y,
      z: this.defaultCamPos.z,
      duration: 1.0,
      ease: 'power3.out',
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
    this.chromaticPass.uniforms.uAberration.value = 0.0005;
    this.chromaticPass.uniforms.uRadialGlow.value = 0;
    this.bloomPass.strength = this.theme.three.bloomStrength;
    this.bloomPass.threshold = this.theme.three.bloomThreshold;
    this.haloSharedUniforms.uEnergy.value = 1.0;
    this.ribbonUniforms.uEnergy.value = 1.0;
    this.controls.enabled = true;
    this.controls.autoRotate = true;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.haloSharedUniforms.uTime.value = this.elapsed;
    this.foliageUniforms.uTime.value = this.elapsed;
    this.ribbonUniforms.uTime.value = this.elapsed;
    this.auroraUniforms.uTime.value = this.elapsed;
    this.coreBeamUniforms.uTime.value = this.elapsed;
    this.snowUniforms.uTime.value = this.elapsed;

    // Kinetic counter-rotating Halovian halo tiers
    for (let i = 0; i < this.haloTiers.length; i++) {
      const tier = this.haloTiers[i];
      tier.group.rotation.y = this.elapsed * tier.speed;
      tier.group.position.y = tier.baseY + Math.sin(this.elapsed * 1.1 + tier.phase) * 0.04;
    }

    this.ribbonMeshA.rotation.y = this.elapsed * 0.085;
    this.ribbonMeshB.rotation.y = -this.elapsed * 0.07;

    this.summitStarCore.rotation.y = this.elapsed * 0.65;
    this.crownGroup.rotation.z = -this.elapsed * 0.3;
    this.crownGroup.rotation.y = Math.atan2(this.camera.position.x, this.camera.position.z);
    this.summitHaloRing.rotation.z = this.elapsed * 0.85;
    const summitPulse = 1.85 + Math.sin(this.elapsed * 2.2) * 0.16;
    this.summitFlare.scale.set(summitPulse, summitPulse, 1);

    this.astrolabeDisc.rotation.z = this.elapsed * 0.06;
    this.astrolabeInner.rotation.z = -this.elapsed * 0.11;

    this.starNodes.forEach((node) => {
      node.mesh.rotation.y = this.elapsed * (node.lit ? 1.1 : 0.4) + node.phase;
      if (node.lit) {
        const pulse = 1.0 + Math.sin(this.elapsed * 2.6 + node.phase) * 0.08;
        node.mesh.scale.setScalar(node.baseScale * pulse);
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

    this.starField.rotation.y = this.elapsed * 0.01;

    this.controls.update();
    this.composer.render();
  }
}

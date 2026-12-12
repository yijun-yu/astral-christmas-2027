import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import gsap from 'gsap';
import { MASTER_THEME } from '../data/themes.js';

/**
 * Custom Post-Processing Shader: HoYoverse Chromatic Aberration Tell + Cinema Vignette + Impact Glow
 */
const ChromaticVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAberration: { value: 0.0007 },
    uRadialGlow: { value: 0.0 },
    uGlowColor: { value: new THREE.Color(0xffd770) },
    uVignette: { value: 0.24 },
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
      vec2 dir = dist > 0.0001 ? centered / dist : vec2(0.0);

      float shift = uAberration * (0.35 + dist * 1.45);
      float r = texture2D(tDiffuse, vUv + dir * shift).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir * shift).b;

      vec3 col = vec3(r, g, b);

      float centerBurst = exp(-dist * 2.3) * uRadialGlow;
      col += uGlowColor * centerBurst;

      float vig = smoothstep(0.95, 0.28, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/**
 * Sharp 4-point celestial diffraction flare texture (signature Genshin / HSR starlight sparkle)
 */
function createStarFlareTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.42);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.15, 'rgba(255, 244, 208, 0.85)');
  grad.addColorStop(0.4, 'rgba(255, 218, 145, 0.18)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);
  const drawSpike = (length, thickness, alpha) => {
    const g = ctx.createLinearGradient(-length, 0, length, 0);
    g.addColorStop(0, 'rgba(255, 245, 215, 0)');
    g.addColorStop(0.5, `rgba(255, 253, 242, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 245, 215, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, length, thickness, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawSpike(size * 0.48, 2.4, 0.96);
  ctx.rotate(Math.PI / 2);
  drawSpike(size * 0.48, 2.4, 0.96);
  ctx.rotate(Math.PI / 4);
  drawSpike(size * 0.25, 1.4, 0.5);
  ctx.rotate(Math.PI / 2);
  drawSpike(size * 0.25, 1.4, 0.5);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createGlowTexture(innerHex = '#ffffff', midHex = '#ffe299') {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, innerHex);
  grad.addColorStop(0.22, midHex);
  grad.addColorStop(0.55, 'rgba(255, 224, 160, 0.14)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural 1024x1024 HoYoverse Sacred Astrolabe Floor Magic Circle Texture
 * (inspired by Mona's Water-Astrology Dial & Penacony Theater Sanctuary Stage)
 */
function createAstrolabeDiscTexture() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft center ambient radial wash
  const wash = ctx.createRadialGradient(cx, cy, 10, cx, cy, 480);
  wash.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
  wash.addColorStop(0.35, 'rgba(255, 255, 255, 0.1)');
  wash.addColorStop(0.75, 'rgba(255, 255, 255, 0.04)');
  wash.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.arc(cx, cy, 480, 0, Math.PI * 2);
  ctx.fill();

  const strokeCircle = (r, width, alpha, dash = []) => {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  // Concentric astrolabe orbits
  strokeCircle(468, 3.0, 0.78);
  strokeCircle(454, 1.4, 0.42);
  strokeCircle(412, 2.2, 0.65, [12, 10]);
  strokeCircle(358, 2.6, 0.72);
  strokeCircle(342, 1.2, 0.35);
  strokeCircle(256, 2.0, 0.58);
  strokeCircle(176, 1.8, 0.52, [6, 8]);
  strokeCircle(104, 2.4, 0.75);

  // Inscribed 8-point celestial star geometry
  ctx.save();
  ctx.translate(cx, cy);
  for (let rot = 0; rot < 2; rot++) {
    ctx.save();
    ctx.rotate((rot * Math.PI) / 4);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.6;
    const s = 358 / Math.SQRT2;
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.restore();
  }

  // 12 zodiac radial spokes + outer compass ticks + diamond star pips
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const isMajor = i % 4 === 0;
    const isHalf = i % 2 === 0;
    ctx.save();
    ctx.rotate(a);

    // Outer ruler ticks between r=412 and r=454
    ctx.strokeStyle = `rgba(255, 255, 255, ${isMajor ? 0.85 : isHalf ? 0.45 : 0.25})`;
    ctx.lineWidth = isMajor ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(isMajor ? 412 : 430, 0);
    ctx.lineTo(454, 0);
    ctx.stroke();

    if (isMajor) {
      // Fine radial ray from inner core to middle ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(104, 0);
      ctx.lineTo(358, 0);
      ctx.stroke();

      // Glowing 4-point diamond pip on outer ring
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.moveTo(468 - 10, 0);
      ctx.lineTo(468, -6);
      ctx.lineTo(468 + 10, 0);
      ctx.lineTo(468, 6);
      ctx.closePath();
      ctx.fill();

      // Delicate arc petals inside r=256
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(176, 0, 52, -0.75, 0.75);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a smooth 3D flowing silk ribbon strip geometry spiraling around a conical tree path.
 */
function createSpiralRibbonGeometry({
  turns = 4.6,
  phaseOffset = 0,
  bottomY = -3.45,
  topY = 4.3,
  bottomRadius = 3.55,
  topRadius = 0.28,
  bottomWidth = 0.32,
  topWidth = 0.08,
  segments = 240,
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

    // Tilt ribbon slightly outward like floating silk catching a breeze
    const tiltOut = 0.32;
    const nx = Math.cos(angle) * tiltOut;
    const nz = Math.sin(angle) * tiltOut;

    positions.push(cx - nx * halfW, y - halfW, cz - nz * halfW);
    positions.push(cx + nx * halfW, y + halfW, cz + nz * halfW);

    uvs.push(t, 0);
    uvs.push(t, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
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
    this.burstParticles = null;
    this.burstVelocities = null;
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

    this.applyTheme(false);
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.theme.three.bgTop);
    this.scene.fog = new THREE.FogExp2(this.theme.three.fogColor, this.theme.three.fogDensity);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 220);
    this.defaultCamPos = new THREE.Vector3(0, 1.4, 15.6);
    this.defaultTarget = new THREE.Vector3(0, 0.05, 0);
    this.camera.position.copy(this.defaultCamPos);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 7.4;
    this.controls.maxDistance = 21.5;
    this.controls.minPolarAngle = Math.PI * 0.2;
    this.controls.maxPolarAngle = Math.PI * 0.58;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.4;

    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    this.ornamentsGroup = new THREE.Group();
    this.treeGroup.add(this.ornamentsGroup);

    this.ambientLight = new THREE.AmbientLight(0xeef6ff, 0.85);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.PointLight(0xffe6a3, 3.6, 30);
    this.keyLight.position.set(0, 5.2, 5.5);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0x7dd3fc, 2.4, 30);
    this.rimLight.position.set(-7, 2.5, -6);
    this.scene.add(this.rimLight);

    this.glowTex = createGlowTexture('#ffffff', '#ffe5a3');
    this.starFlareTex = createStarFlareTexture();
    this.astrolabeTex = createAstrolabeDiscTexture();
  }

  _initSkyAndAurora() {
    // Rich 3-stop luminous HoYoverse sky dome (NEVER dead pitch black!)
    const skyGeo = new THREE.SphereGeometry(95, 32, 24);
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(this.theme.three.bgTop) },
      uMidColor: { value: new THREE.Color(this.theme.three.bgMid) },
      uHorizonColor: { value: new THREE.Color(this.theme.three.bgHorizon) },
    };
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.22, 0.16, h));
          col = mix(col, uTopColor, smoothstep(0.14, 0.65, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Cathedral atmospheric radial backlight directly behind the halo tree
    this.backdropGlowMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: this.theme.three.backdropGlow,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.backdropGlow = new THREE.Sprite(this.backdropGlowMat);
    this.backdropGlow.position.set(0, 0.6, -6.5);
    this.backdropGlow.scale.set(22, 22, 1);
    this.scene.add(this.backdropGlow);

    // Sweeping Luminous Aurora / Cathedral Nebula Curtain
    const auroraGeo = new THREE.PlaneGeometry(58, 22, 64, 16);
    const pos = auroraGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = Math.cos(x * 0.05) * -7.0 - 15.0;
      pos.setZ(i, z);
    }
    auroraGeo.computeVertexNormals();

    this.auroraUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(this.theme.three.auroraA) },
      uColorB: { value: new THREE.Color(this.theme.three.auroraB) },
      uColorC: { value: new THREE.Color(this.theme.three.auroraC) },
      uOpacity: { value: 0.62 },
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
          p.z += sin(p.x * 0.15 + uTime * 0.45) * 1.5;
          p.y += cos(p.x * 0.11 - uTime * 0.34) * 0.75;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        uniform float uOpacity;
        varying vec2 vUv;

        void main() {
          float w1 = sin(vUv.x * 8.5 + uTime * 0.5) * 0.5 + 0.5;
          float w2 = sin(vUv.x * 15.0 - uTime * 0.38 + vUv.y * 2.2) * 0.5 + 0.5;
          float curtains = pow(w1 * 0.6 + w2 * 0.4, 1.55);

          float vFade = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
          float hFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);

          vec3 col = mix(uColorA, uColorB, smoothstep(0.12, 0.65, vUv.y + w1 * 0.25));
          col = mix(col, uColorC, smoothstep(0.5, 0.92, w2) * 0.58);

          float alpha = curtains * vFade * hFade * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    this.auroraMesh.position.set(0, 6.2, -5.0);
    this.scene.add(this.auroraMesh);
  }

  /**
   * CORE MASTERPIECE: 9-Tier Kinetic HoYoverse Celestial Halo Sculpture forming an iconic Christmas Tree!
   * Inspired by Honkai: Star Rail Sunday/Robin Halovian Halos & Genshin Astrolabe Rings.
   */
  _initHaloSculptureTree() {
    this.haloSculptureGroup = new THREE.Group();
    this.treeGroup.add(this.haloSculptureGroup);

    this.haloSharedUniforms = {
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color(this.theme.three.haloPrimary) },
      uSecondary: { value: new THREE.Color(this.theme.three.haloSecondary) },
      uAccent: { value: new THREE.Color(this.theme.three.haloAccent) },
      uEnergy: { value: 1.0 },
    };

    const tierCount = 9;
    const diamondGeo = new THREE.OctahedronGeometry(0.068, 0);
    diamondGeo.scale(0.62, 1.65, 0.62);

    this.haloNotchMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(this.theme.three.haloAccent),
      emissiveIntensity: 1.55,
      roughness: 0.12,
      metalness: 0.85,
    });

    for (let i = 0; i < tierCount; i++) {
      const t = i / (tierCount - 1); // 0 = base, 1 = summit tier
      const y = -3.15 + t * 6.85;
      // Graceful sculptural Christmas tree curve (slightly bell-flared at base, crisp taper near apex)
      const radius = THREE.MathUtils.lerp(3.45, 0.56, Math.pow(t, 0.86));
      const tubeR = THREE.MathUtils.lerp(0.036, 0.022, t);

      const tierGroup = new THREE.Group();
      tierGroup.position.y = y;

      // Subtle artistic celestial tilt (kinetic Halovian astrolabe feel)
      const tiltMag = 0.055 + (i % 2 === 0 ? 0.03 : -0.02);
      tierGroup.rotation.x = Math.sin(i * 1.7) * tiltMag;
      tierGroup.rotation.z = Math.cos(i * 1.3) * tiltMag;

      // 1) Primary Glowing Fresnel Halo Ring (Custom GLSL traveling shimmer + bright rim!)
      const primaryGeo = new THREE.TorusGeometry(radius, tubeR, 16, 128);
      const primaryMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: this.haloSharedUniforms.uTime,
          uPrimary: this.haloSharedUniforms.uPrimary,
          uSecondary: this.haloSharedUniforms.uSecondary,
          uAccent: this.haloSharedUniforms.uAccent,
          uEnergy: this.haloSharedUniforms.uEnergy,
          uTier: { value: t },
          uPhase: { value: i * 1.1 },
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
          uniform float uTier;
          uniform float uPhase;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;

          void main() {
            // Fresnel metallic rim highlight (signature Penacony gold-leaf sheen)
            float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 1.65);

            // Traveling celestial light waves gliding around each ring
            float wave1 = sin(vUv.x * 12.56637 - uTime * 1.9 + uPhase) * 0.5 + 0.5;
            float wave2 = sin(vUv.x * 25.13274 + uTime * 1.15 - uPhase) * 0.5 + 0.5;
            float pulse = pow(wave1, 2.2) * 0.72 + pow(wave2, 3.0) * 0.35;

            // Alternate primary & secondary harmonies smoothly across tiers
            vec3 baseCol = mix(uPrimary, uSecondary, smoothstep(0.15, 0.85, sin(uTier * 4.2 + vUv.x * 6.283) * 0.5 + 0.5));
            vec3 col = mix(baseCol, uAccent, fresnel * 0.55 + pulse * 0.45);

            float intensity = (0.62 + fresnel * 0.55 + pulse * 0.65) * uEnergy;
            gl_FragColor = vec4(col * intensity, 0.88);
          }
        `,
      });
      const primaryMesh = new THREE.Mesh(primaryGeo, primaryMat);
      primaryMesh.rotation.x = Math.PI / 2;
      tierGroup.add(primaryMesh);

      // 2) Secondary Delicate Outer Filigree Halo (slightly wider & ultra-fine)
      const filigreeGeo = new THREE.TorusGeometry(radius + 0.16, 0.0085, 8, 96);
      const filigreeMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? this.theme.three.haloSecondary : this.theme.three.haloPrimary,
        transparent: true,
        opacity: 0.46,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const filigreeMesh = new THREE.Mesh(filigreeGeo, filigreeMat);
      filigreeMesh.rotation.x = Math.PI / 2;
      filigreeMesh.position.y = -0.06;
      tierGroup.add(filigreeMesh);

      // 3) Faceted Diamond Star-Notches mounted around the halo circumference (Halovian architectural spikes!)
      const notchCount = Math.max(6, Math.round(14 - t * 8));
      for (let n = 0; n < notchCount; n++) {
        const a = (n / notchCount) * Math.PI * 2;
        const notch = new THREE.Mesh(diamondGeo, this.haloNotchMat);
        notch.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
        notch.scale.setScalar(THREE.MathUtils.lerp(1.05, 0.68, t));
        tierGroup.add(notch);
      }

      this.haloSculptureGroup.add(tierGroup);
      this.haloTiers.push({
        group: tierGroup,
        filigreeMat,
        isEven: i % 2 === 0,
        speed: (i % 2 === 0 ? 1 : -1) * (0.14 + t * 0.22),
        baseY: y,
        phase: i * 0.7,
      });
    }
  }

  /**
   * Dual Continuous 3D Flowing Silk Light Ribbons wrapping the halo sculpture
   * (inspired by Robin's Harmony Ribbons & Penacony liquid-light fabric shaders)
   */
  _initSilkRibbons() {
    this.ribbonUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(this.theme.three.ribbonA) },
      uColorB: { value: new THREE.Color(this.theme.three.ribbonB) },
      uEnergy: { value: 1.0 },
    };

    const makeRibbonMat = (strandIndex) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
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
            // Gentle floating silk wave along the ribbon
            float flutter = sin(uv.x * 22.0 - uTime * 2.2 + uStrand * 3.14) * 0.055;
            p.y += flutter;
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
            // Soft feathered silk edges + luminous core thread
            float across = sin(vUv.y * 3.14159265);
            float silkBody = pow(across, 1.35);
            float centerThread = exp(-pow((vUv.y - 0.5) * 6.5, 2.0));

            // Flowing liquid-light pulses racing steadily upward toward the summit star
            float flow1 = sin(vUv.x * 26.0 - uTime * 2.8 + uStrand * 2.0) * 0.5 + 0.5;
            float flow2 = sin(vUv.x * 54.0 - uTime * 4.2 - uStrand * 1.4) * 0.5 + 0.5;
            float shimmer = 0.42 + pow(flow1, 2.0) * 0.55 + pow(flow2, 3.0) * 0.3;

            // Smooth tip fades at very bottom and apex
            float endFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);

            vec3 primary = mix(uColorA, uColorB, uStrand);
            vec3 secondary = mix(uColorB, uColorA, uStrand);
            vec3 col = mix(primary, secondary, flow1 * 0.35);
            col += vec3(0.42, 0.4, 0.35) * centerThread * shimmer;

            float alpha = (silkBody * 0.46 + centerThread * 0.58) * shimmer * endFade * uEnergy;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });

    const geoA = createSpiralRibbonGeometry({
      turns: 4.5,
      phaseOffset: 0,
      bottomWidth: 0.34,
      topWidth: 0.08,
    });
    const geoB = createSpiralRibbonGeometry({
      turns: 4.5,
      phaseOffset: Math.PI,
      bottomRadius: 3.35,
      bottomWidth: 0.26,
      topWidth: 0.07,
    });

    this.ribbonMeshA = new THREE.Mesh(geoA, makeRibbonMat(0.0));
    this.ribbonMeshB = new THREE.Mesh(geoB, makeRibbonMat(1.0));
    this.treeGroup.add(this.ribbonMeshA);
    this.treeGroup.add(this.ribbonMeshB);
  }

  /**
   * Fine Sparkling Stardust Veil hovering softly inside & around the halo tree silhouette
   */
  _initStardustVeil() {
    const count = 2400;
    const pos = new Float32Array(count * 3);
    const mixAttr = new Float32Array(count);
    const sizeAttr = new Float32Array(count);
    const phaseAttr = new Float32Array(count);

    const treeBottom = -3.3;
    const treeHeight = 7.7;
    const maxRadius = 3.55;

    for (let i = 0; i < count; i++) {
      const u = Math.pow(Math.random(), 0.85);
      const y = treeBottom + u * treeHeight;
      const coneR = Math.pow(1.0 - u, 0.86) * maxRadius;
      const angle = Math.random() * Math.PI * 2;
      const shell = 0.35 + Math.pow(Math.random(), 0.5) * 0.72;
      const r = coneR * shell;

      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(angle) * r;

      mixAttr[i] = Math.min(1.0, u * 0.75 + (shell > 0.88 ? 0.25 : 0));
      sizeAttr[i] = 3.6 + Math.random() * 5.6;
      phaseAttr[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aMix', new THREE.BufferAttribute(mixAttr, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizeAttr, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phaseAttr, 1));

    this.foliageUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uCoreLow: { value: new THREE.Color(this.theme.three.mistLow) },
      uCoreHigh: { value: new THREE.Color(this.theme.three.mistHigh) },
      uTip: { value: new THREE.Color(this.theme.three.mistTip) },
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
          float drift = uTime * 0.14;
          float c = cos(drift);
          float s = sin(drift);
          p.xz = mat2(c, -s, s, c) * p.xz;
          p.y += sin(uTime * 1.3 + aPhase) * 0.08;

          vTwinkle = 0.45 + 0.55 * sin(uTime * 2.8 + aPhase * 3.0);
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio * (11.5 / -mvPos.z) * (0.75 + 0.35 * vTwinkle) * uEnergy;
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

          float core = exp(-d * d * 32.0);
          float halo = pow(smoothstep(0.5, 0.0, d), 2.5);
          float alpha = (core * 0.85 + halo * 0.25) * vTwinkle;

          vec3 col = mix(uCoreLow, uCoreHigh, smoothstep(0.0, 0.68, vMix));
          col = mix(col, uTip, smoothstep(0.68, 1.0, vMix));
          gl_FragColor = vec4(col, alpha * 0.56);
        }
      `,
    });

    this.stardustPoints = new THREE.Points(geo, mat);
    this.treeGroup.add(this.stardustPoints);
  }

  /**
   * Luminous Astrolabe Magic-Circle Sanctuary Floor + Ethereal Central Light Spire
   * (Replaces the dull dark cone trunk with true HoYoverse architectural polish!)
   */
  _initAstrolabeSanctuary() {
    this.astrolabeGroup = new THREE.Group();
    this.astrolabeGroup.position.y = -3.82;
    this.treeGroup.add(this.astrolabeGroup);

    // 1) High-res rotating Sacred Astrolabe Magic Circle Plane
    const discGeo = new THREE.PlaneGeometry(11.4, 11.4);
    this.astrolabeDiscMat = new THREE.MeshBasicMaterial({
      map: this.astrolabeTex,
      color: this.theme.three.astrolabeColor,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.astrolabeDisc = new THREE.Mesh(discGeo, this.astrolabeDiscMat);
    this.astrolabeDisc.rotation.x = -Math.PI / 2;
    this.astrolabeGroup.add(this.astrolabeDisc);

    // 2) Counter-rotating inner accent astrolabe ring
    const innerDiscGeo = new THREE.PlaneGeometry(6.8, 6.8);
    this.astrolabeInnerMat = new THREE.MeshBasicMaterial({
      map: this.astrolabeTex,
      color: this.theme.three.astrolabeAccent,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.astrolabeInner = new THREE.Mesh(innerDiscGeo, this.astrolabeInnerMat);
    this.astrolabeInner.rotation.x = -Math.PI / 2;
    this.astrolabeInner.position.y = 0.03;
    this.astrolabeGroup.add(this.astrolabeInner);

    // 3) Crisp glowing 3D elevated metallic sanctuary rim rings
    this.ringMaterials = [];
    this.astrolabeRings = [];
    const ringConfigs = [
      { radius: 4.5, tube: 0.02, opacity: 0.78 },
      { radius: 5.35, tube: 0.014, opacity: 0.45 },
    ];
    for (const cfg of ringConfigs) {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 128);
      const mat = new THREE.MeshBasicMaterial({
        color: this.theme.three.astrolabeAccent,
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
      });
      this.ringMaterials.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.05;
      this.astrolabeGroup.add(mesh);
      this.astrolabeRings.push(mesh);
    }

    // 4) Ethereal Vertical Starlight Core Beam (delicate translucent shaft linking floor to Summit Star!)
    const beamGeo = new THREE.CylinderGeometry(0.03, 0.24, 8.3, 24, 1, true);
    this.coreBeamUniforms = {
      uColor: { value: new THREE.Color(this.theme.three.coreBeamColor) },
      uTime: { value: 0 },
    };
    const beamMat = new THREE.ShaderMaterial({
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
          float vFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
          float pulse = 0.65 + 0.35 * sin(vUv.y * 16.0 - uTime * 2.4);
          gl_FragColor = vec4(uColor, vFade * pulse * 0.24);
        }
      `,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.y = 0.45;
    this.treeGroup.add(beamMesh);
  }

  /**
   * Summit Star of Bethlehem framed by a vertical Penacony/Sunday Halovian Sacred Crown Halo!
   */
  _initSummitCrown() {
    this.summitGroup = new THREE.Group();
    this.summitGroup.position.set(0, 4.65, 0);
    this.treeGroup.add(this.summitGroup);

    this.summitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(this.theme.three.starTopColor),
      emissiveIntensity: 1.9,
      roughness: 0.1,
      metalness: 0.85,
    });

    // Sculpted 3D 6-spike Star of Bethlehem
    const verticalSpike = new THREE.OctahedronGeometry(0.32, 0);
    verticalSpike.scale(0.42, 2.35, 0.42);
    const horizontalSpike = new THREE.OctahedronGeometry(0.32, 0);
    horizontalSpike.scale(2.05, 0.4, 0.4);
    const depthSpike = new THREE.OctahedronGeometry(0.32, 0);
    depthSpike.scale(0.4, 0.4, 2.05);

    this.summitStarCore = new THREE.Group();
    this.summitStarCore.add(new THREE.Mesh(verticalSpike, this.summitMat));
    this.summitStarCore.add(new THREE.Mesh(horizontalSpike, this.summitMat));
    this.summitStarCore.add(new THREE.Mesh(depthSpike, this.summitMat));
    this.summitGroup.add(this.summitStarCore);

    // Vertical Halovian Sacred Crown Halo framing the top star (signature Sunday/Robin aesthetic!)
    this.crownGroup = new THREE.Group();
    this.summitGroup.add(this.crownGroup);

    this.crownMat = new THREE.MeshBasicMaterial({
      color: this.theme.three.crownColor,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
    });

    const outerCrown = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.022, 12, 72), this.crownMat);
    const innerCrown = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.012, 12, 64), this.crownMat);
    this.crownGroup.add(outerCrown);
    this.crownGroup.add(innerCrown);

    // 8 radial diamond crown spikes around the vertical halo
    const spikeGeo = new THREE.OctahedronGeometry(0.085, 0);
    spikeGeo.scale(0.42, 2.1, 0.42);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, this.crownMat);
      sp.position.set(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0);
      sp.rotation.z = a - Math.PI / 2;
      sp.scale.setScalar(i % 2 === 0 ? 1.15 : 0.72);
      this.crownGroup.add(sp);
    }

    // Oblique orbiting delicate halo ring
    this.summitRingMat = new THREE.MeshBasicMaterial({
      color: this.theme.three.starTopColor,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
    });
    this.summitHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.014, 12, 72), this.summitRingMat);
    this.summitHaloRing.rotation.x = Math.PI * 0.36;
    this.summitGroup.add(this.summitHaloRing);

    // 4-point celestial diffraction flare
    const flareMat = new THREE.SpriteMaterial({
      map: this.starFlareTex,
      color: this.theme.three.starTopColor,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.summitFlare = new THREE.Sprite(flareMat);
    this.summitFlare.scale.set(2.5, 2.5, 1);
    this.summitGroup.add(this.summitFlare);
  }

  _initSnowAndStarfield() {
    const starCount = 2000;
    const sPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 34 + Math.random() * 52;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      sPos[i * 3 + 1] = r * Math.cos(phi);
      sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xeef5ff,
      size: 0.17,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starField);

    const snowCount = 950;
    const snPos = new Float32Array(snowCount * 3);
    this.snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snPos[i * 3] = (Math.random() - 0.5) * 32;
      snPos[i * 3 + 1] = Math.random() * 20 - 5;
      snPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
      this.snowSpeeds[i] = 0.25 + Math.random() * 0.55;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snPos, 3));
    this.snowMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: this.theme.three.snowColor,
      size: 0.22,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, this.snowMat);
    this.scene.add(this.snowPoints);
  }

  _initCutsceneRig() {
    this.cutsceneGroup = new THREE.Group();
    this.scene.add(this.cutsceneGroup);

    const streakCount = 420;
    const streakPos = new Float32Array(streakCount * 6);
    for (let i = 0; i < streakCount; i++) {
      const r = 1.6 + Math.random() * 14;
      const a = Math.random() * Math.PI * 2;
      const z = (Math.random() - 0.5) * 44;
      const len = 1.6 + Math.random() * 3.8;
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

    const coreGeo = new THREE.SphereGeometry(0.24, 16, 16);
    this.cometCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.cometCore = new THREE.Mesh(coreGeo, this.cometCoreMat);
    this.cometGroup.add(this.cometCore);

    this.cometFlareMat = new THREE.SpriteMaterial({
      map: this.starFlareTex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometFlare = new THREE.Sprite(this.cometFlareMat);
    this.cometFlare.scale.set(3.8, 3.8, 1);
    this.cometGroup.add(this.cometFlare);

    this.trailLength = 160;
    this.trailHistory = Array.from({ length: this.trailLength }, () => new THREE.Vector3(0, 20, 0));
    const trailPos = new Float32Array(this.trailLength * 3);
    const trailSizes = new Float32Array(this.trailLength);
    for (let i = 0; i < this.trailLength; i++) {
      trailSizes[i] = (1.0 - i / this.trailLength) * 28.0 + 3.0;
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setAttribute('aSize', new THREE.BufferAttribute(trailSizes, 1));
    this.trailUniforms = {
      uColor: { value: new THREE.Color(0x67e8f9) },
      uOpacity: { value: 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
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
          vFade = aSize / 31.0;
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
          gl_FragColor = vec4(uColor + vec3(0.35 * g), g * vFade * uOpacity);
        }
      `,
    });
    this.cometTrail = new THREE.Points(trailGeo, trailMat);
    this.cutsceneGroup.add(this.cometTrail);

    const shockGeo = new THREE.RingGeometry(0.3, 0.54, 64);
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

    const burstCount = 900;
    const bPos = new Float32Array(burstCount * 3);
    this.burstVelocities = new Float32Array(burstCount * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    this.burstMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: 0xffdf80,
      size: 0.36,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstParticles = new THREE.Points(burstGeo, this.burstMat);
    this.cutsceneGroup.add(this.burstParticles);
  }

  _initPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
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
      this.bloomPass.setSize(w, h);
    });
  }

  /**
   * Smoothly transitions the entire 3D celestial sanctuary between the 3 vivid themes.
   */
  applyTheme(animate = true) {
    this.theme = MASTER_THEME;
    const t = this.theme.three;
    const dur = animate ? 0.85 : 0.01;

    const tweenColor = (targetColor, hex) => {
      const c = new THREE.Color(hex);
      if (!animate) {
        targetColor.copy(c);
        return;
      }
      gsap.to(targetColor, { r: c.r, g: c.g, b: c.b, duration: dur, ease: 'power2.out' });
    };

    tweenColor(this.scene.background, t.bgTop);
    tweenColor(this.scene.fog.color, t.fogColor);
    tweenColor(this.skyUniforms.uTopColor.value, t.bgTop);
    tweenColor(this.skyUniforms.uMidColor.value, t.bgMid);
    tweenColor(this.skyUniforms.uHorizonColor.value, t.bgHorizon);
    tweenColor(this.backdropGlowMat.color, t.backdropGlow);

    tweenColor(this.haloSharedUniforms.uPrimary.value, t.haloPrimary);
    tweenColor(this.haloSharedUniforms.uSecondary.value, t.haloSecondary);
    tweenColor(this.haloSharedUniforms.uAccent.value, t.haloAccent);
    tweenColor(this.haloNotchMat.emissive, t.haloAccent);
    this.haloTiers.forEach((tier) => {
      tweenColor(tier.filigreeMat.color, tier.isEven ? t.haloSecondary : t.haloPrimary);
    });

    tweenColor(this.ribbonUniforms.uColorA.value, t.ribbonA);
    tweenColor(this.ribbonUniforms.uColorB.value, t.ribbonB);

    tweenColor(this.foliageUniforms.uCoreLow.value, t.mistLow);
    tweenColor(this.foliageUniforms.uCoreHigh.value, t.mistHigh);
    tweenColor(this.foliageUniforms.uTip.value, t.mistTip);

    tweenColor(this.auroraUniforms.uColorA.value, t.auroraA);
    tweenColor(this.auroraUniforms.uColorB.value, t.auroraB);
    tweenColor(this.auroraUniforms.uColorC.value, t.auroraC);

    tweenColor(this.astrolabeDiscMat.color, t.astrolabeColor);
    tweenColor(this.astrolabeInnerMat.color, t.astrolabeAccent);
    this.ringMaterials.forEach((m) => tweenColor(m.color, t.astrolabeAccent));
    tweenColor(this.coreBeamUniforms.uColor.value, t.coreBeamColor);

    tweenColor(this.summitMat.emissive, t.starTopColor);
    tweenColor(this.crownMat.color, t.crownColor);
    tweenColor(this.summitRingMat.color, t.starTopColor);
    tweenColor(this.summitFlare.material.color, t.starTopColor);
    tweenColor(this.snowMat.color, t.snowColor);

    gsap.to(this.bloomPass, {
      strength: t.bloomStrength,
      radius: t.bloomRadius,
      threshold: t.bloomThreshold,
      duration: dur,
    });

    this.starNodes.forEach((node) => {
      const targetHex = node.lit ? t.litNodeColor : t.unlitNodeColor;
      tweenColor(node.mesh.material.emissive, targetHex);
      tweenColor(node.halo.material.color, targetHex);
    });
  }

  /**
   * Distributes one 3D crystal star ornament per classmate gracefully along the halo tiers.
   */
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

    const crystalGeo = new THREE.OctahedronGeometry(0.115, 0);
    crystalGeo.scale(0.82, 1.5, 0.82);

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
        color: isLit ? 0xffffff : 0xcbd5e1,
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: isLit ? 2.4 : 0.45,
        roughness: 0.15,
        metalness: 0.72,
      });

      const mesh = new THREE.Mesh(crystalGeo, mat);
      mesh.position.copy(pos);
      const baseScale = isLit ? 1.32 : 0.72;
      mesh.scale.setScalar(baseScale);
      this.ornamentsGroup.add(mesh);

      const haloMat = new THREE.SpriteMaterial({
        map: this.starFlareTex,
        color: colorHex,
        transparent: true,
        opacity: isLit ? 0.94 : 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.copy(pos);
      const haloScale = isLit ? 0.92 : 0.34;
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

    node.mesh.material.color.setHex(0xffffff);
    gsap.to(node.mesh.material.emissive, { r: c.r, g: c.g, b: c.b, duration: 0.7 });
    gsap.to(node.mesh.material, { emissiveIntensity: 2.5, duration: 0.7 });
    gsap.to(node.halo.material.color, { r: c.r, g: c.g, b: c.b, duration: 0.7 });
    gsap.to(node.halo.material, { opacity: 0.95, duration: 0.7 });

    const targetScale = 1.35;
    node.baseScale = targetScale;
    gsap.fromTo(
      node.mesh.scale,
      { x: targetScale * 2.2, y: targetScale * 2.2, z: targetScale * 2.2 },
      { x: targetScale, y: targetScale, z: targetScale, duration: 1.0, ease: 'elastic.out(1, 0.5)' }
    );
    gsap.to(node.halo.scale, { x: 0.96, y: 0.96, duration: 0.9, ease: 'power2.out' });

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
      const x = (temp.x * 0.5 + 0.5) * w;
      const y = (-temp.y * 0.5 + 0.5) * h;
      results.push({
        id: node.member.id,
        name: node.member.name,
        x,
        y,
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
      const speed = (2.8 + Math.random() * 8.5) * power;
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

    this.cutsceneSkipCallback = () => {
      tl.progress(1);
    };

    tl.to(this.camera.position, { x: 0, y: 5.4, z: 16.5, duration: 0.95, ease: 'power3.inOut' }, 0);
    tl.to(this.controls.target, { x: 0, y: 6.2, z: 0, duration: 0.95, ease: 'power3.inOut' }, 0);
    tl.to(
      this.camera,
      {
        fov: 66,
        duration: 0.95,
        ease: 'power2.in',
        onUpdate: () => this.camera.updateProjectionMatrix(),
      },
      0
    );
    tl.to(this.warpStreakMat, { opacity: 0.75, duration: 0.7, ease: 'power2.in' }, 0.12);
    tl.to(this.haloSharedUniforms.uEnergy, { value: 1.55, duration: 0.85 }, 0);
    tl.to(this.ribbonUniforms.uEnergy, { value: 1.7, duration: 0.85 }, 0);
    tl.to(this.foliageUniforms.uEnergy, { value: 1.45, duration: 0.85 }, 0);

    tl.to(this.trailUniforms.uOpacity, { value: 0.95, duration: 0.35 }, 0.65);
    tl.to(
      progressObj,
      {
        t: 1,
        duration: 1.72,
        ease: 'power2.in',
        onUpdate: updateCometPos,
      },
      0.65
    );

    tl.call(
      () => {
        if (hooks.onTell) hooks.onTell(tier);
      },
      null,
      1.42
    );
    tl.to(this.cometFlareMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.trailUniforms.uColor.value, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.warpStreakMat.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b, duration: 0.32 }, 1.42);
    tl.to(this.cometFlare.scale, { x: 6.4, y: 6.4, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: palette.aberr, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.bloomPass, { strength: 1.55, duration: 0.45 }, 1.42);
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
    tl.fromTo(this.shockMat1, { opacity: 0.95 }, { opacity: 0, duration: 0.95, ease: 'power2.out' }, 2.36);
    tl.fromTo(this.shockMat2, { opacity: 0.85 }, { opacity: 0, duration: 1.05, ease: 'power2.out' }, 2.36);
    tl.to(this.shockRing1.scale, { x: 24, y: 24, z: 24, duration: 0.95, ease: 'power3.out' }, 2.36);
    tl.to(this.shockRing2.scale, { x: 20, y: 20, z: 20, duration: 1.05, ease: 'power3.out' }, 2.36);

    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 0.92 }, { value: 0.0, duration: 0.85, ease: 'power2.out' }, 2.36);
    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.45 }, 2.36);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0007, duration: 0.9, ease: 'power2.out' }, 2.48);
    tl.to(this.bloomPass, { strength: this.theme.three.bloomStrength, duration: 0.9 }, 2.48);
    tl.to(this.haloSharedUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);
    tl.to(this.foliageUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);
    tl.to(this.ribbonUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);

    tl.to(this.camera.position, { x: 0, y: 1.4, z: 15.6, duration: 1.05, ease: 'power3.out' }, 2.42);
    tl.to(this.controls.target, { x: 0, y: 0.05, z: 0, duration: 1.05, ease: 'power3.out' }, 2.42);
    tl.to(
      this.camera,
      {
        fov: 44,
        duration: 1.05,
        ease: 'power3.out',
        onUpdate: () => this.camera.updateProjectionMatrix(),
      },
      2.42
    );
  }

  playCardBurstCutscene(tier = 'wealth', hooks = {}) {
    this.cancelCutscene();
    this.isCutscene = true;
    this.controls.enabled = false;

    const palette = {
      wisdom: { color: 0x7ce4ff, aberr: 0.018, bloom: 1.6 },
      wealth: { color: 0xffd766, aberr: 0.022, bloom: 1.72 },
      romance: { color: 0xff9ec7, aberr: 0.021, bloom: 1.68 },
      elation: { color: 0xff9660, aberr: 0.024, bloom: 1.75 },
    }[tier] || { color: 0xffd766, aberr: 0.022, bloom: 1.7 };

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
      {
        fov: 60,
        duration: 0.58,
        ease: 'power2.in',
        onUpdate: () => this.camera.updateProjectionMatrix(),
      },
      0
    );
    tl.to(this.warpStreakMat, { opacity: 0.65, duration: 0.5 }, 0);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: palette.aberr, duration: 0.55, ease: 'power2.in' }, 0);
    tl.to(this.bloomPass, { strength: palette.bloom, duration: 0.55 }, 0);

    tl.call(
      () => {
        this._triggerBurst(new THREE.Vector3(0, 1.2, 2.0), palette.color, 1.25);
        if (hooks.onImpact) hooks.onImpact(tier);
      },
      null,
      0.6
    );

    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 1.0 }, { value: 0, duration: 0.8, ease: 'power2.out' }, 0.6);
    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.5 }, 0.62);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0007, duration: 0.85, ease: 'power2.out' }, 0.65);
    tl.to(this.bloomPass, { strength: this.theme.three.bloomStrength, duration: 0.85 }, 0.65);
    tl.to(
      this.camera,
      {
        fov: 44,
        duration: 0.85,
        ease: 'power3.out',
        onUpdate: () => this.camera.updateProjectionMatrix(),
      },
      0.62
    );
  }

  playFinaleCelebration(unlitIds = [], onEachLit) {
    const ordered = [...unlitIds];
    ordered.forEach((id, index) => {
      setTimeout(() => {
        this.illuminateMember(id, index % 4 === 0);
        if (onEachLit) onEachLit(id);
      }, index * 55);
    });

    const totalDelay = ordered.length * 55 + 220;
    setTimeout(() => {
      this._triggerBurst(new THREE.Vector3(0, 4.65, 0), 0xffe494, 1.75);
      gsap.fromTo(this.bloomPass, { strength: 1.75 }, { strength: this.theme.three.bloomStrength, duration: 1.6 });
    }, totalDelay);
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
    this.chromaticPass.uniforms.uAberration.value = 0.0007;
    this.chromaticPass.uniforms.uRadialGlow.value = 0;
    this.bloomPass.strength = this.theme.three.bloomStrength;
    this.haloSharedUniforms.uEnergy.value = 1.0;
    this.foliageUniforms.uEnergy.value = 1.0;
    this.ribbonUniforms.uEnergy.value = 1.0;
    this.controls.enabled = true;
    this.controls.autoRotate = true;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // Update shaders
    this.haloSharedUniforms.uTime.value = this.elapsed;
    this.foliageUniforms.uTime.value = this.elapsed;
    this.ribbonUniforms.uTime.value = this.elapsed;
    this.auroraUniforms.uTime.value = this.elapsed;
    this.coreBeamUniforms.uTime.value = this.elapsed;

    // Kinetic counter-rotating Halovian halo tiers with gentle breathing levitation
    this.haloTiers.forEach((tier) => {
      tier.group.rotation.y = this.elapsed * tier.speed;
      tier.group.position.y = tier.baseY + Math.sin(this.elapsed * 1.15 + tier.phase) * 0.045;
    });

    // Silk ribbons slowly spiral with the halo sanctuary
    this.ribbonMeshA.rotation.y = this.elapsed * 0.09;
    this.ribbonMeshB.rotation.y = -this.elapsed * 0.075;

    // Summit Star + vertical Penacony Halovian crown rotation
    this.summitStarCore.rotation.y = this.elapsed * 0.72;
    this.crownGroup.rotation.z = -this.elapsed * 0.35;
    // Keep vertical crown gently facing camera horizontally
    this.crownGroup.rotation.y = Math.atan2(this.camera.position.x, this.camera.position.z);
    this.summitHaloRing.rotation.z = this.elapsed * 0.95;
    const summitPulse = 2.4 + Math.sin(this.elapsed * 2.3) * 0.25;
    this.summitFlare.scale.set(summitPulse, summitPulse, 1);

    // Astrolabe sanctuary floor counter-rotation
    this.astrolabeDisc.rotation.z = this.elapsed * 0.07;
    this.astrolabeInner.rotation.z = -this.elapsed * 0.13;

    // Classmate star ornaments
    this.starNodes.forEach((node) => {
      node.mesh.rotation.y = this.elapsed * (node.lit ? 1.15 : 0.45) + node.phase;
      if (node.lit) {
        const pulse = 1.0 + Math.sin(this.elapsed * 2.8 + node.phase) * 0.1;
        node.mesh.scale.setScalar(node.baseScale * pulse);
      }
    });

    // Snowfall drift
    const snowPos = this.snowPoints.geometry.attributes.position;
    for (let i = 0; i < snowPos.count; i++) {
      let y = snowPos.getY(i) - this.snowSpeeds[i] * dt;
      let x = snowPos.getX(i) + Math.sin(this.elapsed * 0.6 + i) * 0.004;
      if (y < -5.5) y = 14.5;
      snowPos.setXY(i, x, y);
    }
    snowPos.needsUpdate = true;

    // Warp streaks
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

    // Supernova burst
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

    this.starField.rotation.y = this.elapsed * 0.012;

    this.controls.update();
    this.composer.render();
  }
}

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import gsap from 'gsap';
import { THEMES } from '../data/themes.js';

/**
 * Custom Post-Processing Shader: HoYoverse Chromatic Aberration Tell + Luxury Edge Vignette + Impact Glow
 */
const ChromaticVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uAberration: { value: 0.0008 },
    uRadialGlow: { value: 0.0 },
    uGlowColor: { value: new THREE.Color(0xffd770) },
    uVignette: { value: 0.36 },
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

      // Subtle central impact bloom wash during warp peak
      float centerBurst = exp(-dist * 2.4) * uRadialGlow;
      col += uGlowColor * centerBurst;

      // Refined cinema vignette
      float vig = smoothstep(0.92, 0.25, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

function createStarFlareTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  // Soft radial core
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.42);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.14, 'rgba(255, 240, 195, 0.82)');
  grad.addColorStop(0.38, 'rgba(255, 215, 130, 0.16)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Signature HoYoverse sharp 4-point celestial diffraction spikes
  ctx.save();
  ctx.translate(cx, cy);
  const drawSpike = (length, thickness, alpha) => {
    const g = ctx.createLinearGradient(-length, 0, length, 0);
    g.addColorStop(0, 'rgba(255, 240, 200, 0)');
    g.addColorStop(0.5, `rgba(255, 252, 238, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, length, thickness, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawSpike(size * 0.48, 2.2, 0.92);
  ctx.rotate(Math.PI / 2);
  drawSpike(size * 0.48, 2.2, 0.92);
  ctx.rotate(Math.PI / 4);
  drawSpike(size * 0.24, 1.3, 0.45);
  ctx.rotate(Math.PI / 2);
  drawSpike(size * 0.24, 1.3, 0.45);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createGlowTexture(innerHex = '#ffffff', midHex = '#ffd880') {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, innerHex);
  grad.addColorStop(0.22, midHex);
  grad.addColorStop(0.55, 'rgba(255, 220, 150, 0.16)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export class AstralTreeScene {
  constructor(canvas, initialThemeId = 'astral') {
    this.canvas = canvas;
    this.theme = THEMES[initialThemeId] || THEMES.astral;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.isCutscene = false;
    this.activeTimeline = null;
    this.cutsceneSkipCallback = null;

    this.starNodes = new Map(); // memberId -> { mesh, halo, pos, member, lit, baseScale }
    this.burstParticles = null;
    this.burstVelocities = null;
    this.burstLife = 0;

    this._initRenderer();
    this._initScene();
    this._initSkyAndAurora();
    this._initChristmasTree();
    this._initAstrolabeBase();
    this._initSummitStar();
    this._initSnowAndStarfield();
    this._initCutsceneRig();
    this._initPostProcessing();
    this._bindResize();

    this.applyTheme(this.theme.id, false);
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
    this.renderer.toneMappingExposure = 1.12;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.theme.three.bgTop);
    this.scene.fog = new THREE.FogExp2(this.theme.three.fogColor, this.theme.three.fogDensity);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 220);
    this.defaultCamPos = new THREE.Vector3(0, 1.35, 15.6);
    this.defaultTarget = new THREE.Vector3(0, -0.05, 0);
    this.camera.position.copy(this.defaultCamPos);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 7.2;
    this.controls.maxDistance = 21.5;
    this.controls.minPolarAngle = Math.PI * 0.2;
    this.controls.maxPolarAngle = Math.PI * 0.58;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.42;

    this.treeGroup = new THREE.Group();
    this.scene.add(this.treeGroup);

    this.ornamentsGroup = new THREE.Group();
    this.treeGroup.add(this.ornamentsGroup);

    // Subtle illumination for crystalline facets
    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 0.65);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.PointLight(0xffe4a0, 3.2, 26);
    this.keyLight.position.set(0, 5.2, 4.5);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0x60a5fa, 2.2, 28);
    this.rimLight.position.set(-7, 2, -6);
    this.scene.add(this.rimLight);

    this.glowTex = createGlowTexture('#ffffff', '#ffe599');
    this.starFlareTex = createStarFlareTexture();
  }

  _initSkyAndAurora() {
    // Deep sky gradient dome
    const skyGeo = new THREE.SphereGeometry(95, 32, 24);
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(this.theme.three.bgTop) },
      uBottomColor: { value: new THREE.Color(this.theme.three.bgBottom) },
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
        uniform vec3 uBottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = smoothstep(-0.25, 0.72, h);
          vec3 col = mix(uBottomColor, uTopColor, t);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Volumetric Waving Aurora Ribbon Curtain behind the tree
    const auroraGeo = new THREE.PlaneGeometry(52, 18, 64, 16);
    // Curve the plane gently into a celestial backdrop arc
    const pos = auroraGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = Math.cos(x * 0.055) * -6.5 - 16.0;
      pos.setZ(i, z);
    }
    auroraGeo.computeVertexNormals();

    this.auroraUniforms = {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(this.theme.three.auroraA) },
      uColorB: { value: new THREE.Color(this.theme.three.auroraB) },
      uColorC: { value: new THREE.Color(this.theme.three.auroraC) },
      uOpacity: { value: 0.42 },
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
          p.z += sin(p.x * 0.16 + uTime * 0.45) * 1.4;
          p.y += cos(p.x * 0.11 - uTime * 0.32) * 0.65;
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
          float wave1 = sin(vUv.x * 9.0 + uTime * 0.55) * 0.5 + 0.5;
          float wave2 = sin(vUv.x * 16.0 - uTime * 0.4 + vUv.y * 2.0) * 0.5 + 0.5;
          float curtains = pow(wave1 * 0.6 + wave2 * 0.4, 1.8);

          // Soft vertical & horizontal fade
          float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float hFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);

          vec3 col = mix(uColorA, uColorB, smoothstep(0.15, 0.65, vUv.y + wave1 * 0.25));
          col = mix(col, uColorC, smoothstep(0.55, 0.95, wave2) * 0.55);

          float alpha = curtains * vFade * hFade * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    this.auroraMesh.position.set(0, 7.5, -6);
    this.scene.add(this.auroraMesh);
  }

  _initChristmasTree() {
    // 1) Tiered Crystalline Pine Foliage Particles (4,800 points with organic bough scallops)
    const foliageCount = 4800;
    const fPos = new Float32Array(foliageCount * 3);
    const fMix = new Float32Array(foliageCount); // 0=low core, 0.5=high core, 1=frost/gold tip
    const fSize = new Float32Array(foliageCount);
    const fPhase = new Float32Array(foliageCount);

    const treeBottom = -3.7;
    const treeHeight = 8.1;
    const maxRadius = 3.25;
    const tiers = 11;

    for (let i = 0; i < foliageCount; i++) {
      // Skew slightly toward lower fuller tiers
      const u = Math.pow(Math.random(), 0.86);
      const y = treeBottom + u * treeHeight;

      // Subtle scalloped tier profile so it looks unmistakably like an evergreen Christmas tree
      const tierFrac = (u * tiers) % 1.0;
      const tierFlare = 1.0 - tierFrac * 0.24;
      const coneR = Math.pow(1.0 - u, 0.92) * maxRadius * tierFlare;

      const angle = Math.random() * Math.PI * 2;
      const lobe = 0.84 + 0.16 * Math.cos(angle * 7.0 + Math.floor(u * tiers) * 0.9);
      const radialShell = Math.pow(Math.random(), 0.42); // Concentrate more near outer bough silhouette
      const r = coneR * lobe * radialShell;

      fPos[i * 3] = Math.cos(angle) * r;
      fPos[i * 3 + 1] = y + (1.0 - radialShell) * 0.18;
      fPos[i * 3 + 2] = Math.sin(angle) * r;

      // Color mix value: tips glow brighter, kept crisp & jewel-like without whiteout
      const isOuterTip = radialShell > 0.86 ? 0.34 : 0.0;
      fMix[i] = Math.min(1.0, u * 0.68 + isOuterTip + Math.random() * 0.12);
      fSize[i] = (radialShell > 0.86 ? 5.2 : 3.2) * (0.7 + Math.random() * 0.75);
      fPhase[i] = Math.random() * Math.PI * 2;
    }

    const foliageGeo = new THREE.BufferGeometry();
    foliageGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    foliageGeo.setAttribute('aMix', new THREE.BufferAttribute(fMix, 1));
    foliageGeo.setAttribute('aSize', new THREE.BufferAttribute(fSize, 1));
    foliageGeo.setAttribute('aPhase', new THREE.BufferAttribute(fPhase, 1));

    this.foliageUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uCoreLow: { value: new THREE.Color(this.theme.three.treeCoreLow) },
      uCoreHigh: { value: new THREE.Color(this.theme.three.treeCoreHigh) },
      uTip: { value: new THREE.Color(this.theme.three.treeTip) },
      uEnergy: { value: 1.0 },
    };

    const foliageMat = new THREE.ShaderMaterial({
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
          float breathe = sin(uTime * 1.15 + aPhase + p.y * 0.6) * 0.035;
          p.x *= 1.0 + breathe;
          p.z *= 1.0 + breathe;

          vTwinkle = 0.55 + 0.45 * sin(uTime * 2.4 + aPhase * 3.0);

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio * (11.0 / -mvPos.z) * (0.82 + 0.32 * vTwinkle) * uEnergy;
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

          float core = exp(-d * d * 34.0);
          float halo = pow(smoothstep(0.5, 0.0, d), 2.8);
          float alpha = (core * 0.72 + halo * 0.22) * vTwinkle;

          vec3 col = mix(uCoreLow, uCoreHigh, smoothstep(0.0, 0.72, vMix));
          col = mix(col, uTip, smoothstep(0.68, 1.0, vMix));

          gl_FragColor = vec4(col * 0.88, alpha * 0.34);
        }
      `,
    });

    this.foliagePoints = new THREE.Points(foliageGeo, foliageMat);
    this.treeGroup.add(this.foliagePoints);

    // 2) Spiraling Molten-Gold Celestial Garland Ribbons (1,800 crisp flowing diamonds)
    const ribbonCount = 1800;
    const rPos = new Float32Array(ribbonCount * 3);
    const rStrand = new Float32Array(ribbonCount);
    const rU = new Float32Array(ribbonCount);
    const rSize = new Float32Array(ribbonCount);

    for (let i = 0; i < ribbonCount; i++) {
      const strand = i % 2; // Dual intertwined golden/aurora streams
      const u = Math.random();
      const turns = 5.4;
      const theta = u * Math.PI * 2 * turns + strand * Math.PI;
      const baseR = Math.pow(1.0 - u, 0.9) * (maxRadius + 0.16);
      const jitter = (Math.random() - 0.5) * 0.11;

      rPos[i * 3] = Math.cos(theta) * (baseR + jitter);
      rPos[i * 3 + 1] = treeBottom + u * (treeHeight - 0.08) + (Math.random() - 0.5) * 0.08;
      rPos[i * 3 + 2] = Math.sin(theta) * (baseR + jitter);

      rStrand[i] = strand;
      rU[i] = u;
      rSize[i] = 3.8 + Math.random() * 4.4;
    }

    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    ribbonGeo.setAttribute('aStrand', new THREE.BufferAttribute(rStrand, 1));
    ribbonGeo.setAttribute('aU', new THREE.BufferAttribute(rU, 1));
    ribbonGeo.setAttribute('aSize', new THREE.BufferAttribute(rSize, 1));

    this.ribbonUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uPrimary: { value: new THREE.Color(this.theme.three.ribbonPrimary) },
      uSecondary: { value: new THREE.Color(this.theme.three.ribbonSecondary) },
      uEnergy: { value: 1.0 },
    };

    const ribbonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: this.ribbonUniforms,
      vertexShader: /* glsl */ `
        attribute float aStrand;
        attribute float aU;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uEnergy;
        varying float vStrand;
        varying float vFlow;

        void main() {
          vStrand = aStrand;
          // Traveling starlight pulse climbing up the tree ribbon
          float pulse = sin((aU * 14.0 - uTime * 2.2) + aStrand * 3.14159);
          vFlow = 0.55 + 0.45 * smoothstep(-0.3, 1.0, pulse);

          vec3 p = position;
          float angle = uTime * 0.18 * (aStrand > 0.5 ? -1.0 : 1.0);
          float c = cos(angle);
          float s = sin(angle);
          p.xz = mat2(c, -s, s, c) * p.xz;

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio * (10.5 / -mvPos.z) * (0.75 + 0.5 * vFlow) * uEnergy;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uPrimary;
        uniform vec3 uSecondary;
        varying float vStrand;
        varying float vFlow;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;

          float core = exp(-d * d * 34.0);
          float halo = pow(smoothstep(0.5, 0.0, d), 2.6);
          vec3 col = mix(uPrimary, uSecondary, vStrand * 0.85);
          col += vec3(0.22, 0.18, 0.12) * core;

          gl_FragColor = vec4(col, (core * 0.78 + halo * 0.28) * vFlow * 0.44);
        }
      `,
    });

    this.ribbonPoints = new THREE.Points(ribbonGeo, ribbonMat);
    this.treeGroup.add(this.ribbonPoints);

    // Subtle translucent dark-crystalline core cone to give rich 3D silhouette depth
    const coreConeGeo = new THREE.ConeGeometry(2.65, 7.6, 24, 1, true);
    const coreConeMat = new THREE.MeshBasicMaterial({
      color: 0x050b1c,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const coreCone = new THREE.Mesh(coreConeGeo, coreConeMat);
    coreCone.position.y = 0.22;
    this.treeGroup.add(coreCone);

    // Subtle glowing crystalline trunk core inside the bottom
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.38, 1.4, 16);
    const trunkMat = new THREE.MeshBasicMaterial({
      color: 0xc5a059,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
    });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = -3.8;
    this.treeGroup.add(trunk);
  }

  _initAstrolabeBase() {
    this.astrolabeGroup = new THREE.Group();
    this.astrolabeGroup.position.y = -3.88;
    this.treeGroup.add(this.astrolabeGroup);

    this.ringMaterials = [];
    const ringConfigs = [
      { radius: 3.7, tube: 0.018, opacity: 0.62, tiltX: 0, tiltZ: 0 },
      { radius: 4.35, tube: 0.012, opacity: 0.38, tiltX: 0.08, tiltZ: 0.05 },
      { radius: 5.1, tube: 0.015, opacity: 0.25, tiltX: -0.05, tiltZ: 0.07 },
      { radius: 2.35, tube: 0.014, opacity: 0.42, tiltX: 0, tiltZ: 0 },
    ];

    this.astrolabeRings = [];
    for (const cfg of ringConfigs) {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 128);
      const mat = new THREE.MeshBasicMaterial({
        color: this.theme.three.ringColor,
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
      });
      this.ringMaterials.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = Math.PI / 2 + cfg.tiltX;
      mesh.rotation.z = cfg.tiltZ;
      this.astrolabeGroup.add(mesh);
      this.astrolabeRings.push(mesh);
    }

    // Dotted celestial dial ticks on the base plane
    const tickCount = 120;
    const tPos = new Float32Array(tickCount * 3);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const rad = i % 5 === 0 ? 4.35 : 4.02;
      tPos[i * 3] = Math.cos(a) * rad;
      tPos[i * 3 + 1] = 0.02;
      tPos[i * 3 + 2] = Math.sin(a) * rad;
    }
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    this.tickMat = new THREE.PointsMaterial({
      color: this.theme.three.ringColor,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.astrolabeGroup.add(new THREE.Points(tickGeo, this.tickMat));

    // Soft radial starlight reflection pool on the floor
    const poolGeo = new THREE.CircleGeometry(5.6, 64);
    const poolMat = new THREE.MeshBasicMaterial({
      map: this.glowTex,
      color: this.theme.three.ringColor,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.floorPool = new THREE.Mesh(poolGeo, poolMat);
    this.floorPool.rotation.x = -Math.PI / 2;
    this.floorPool.position.y = -0.04;
    this.astrolabeGroup.add(this.floorPool);
  }

  _initSummitStar() {
    this.summitGroup = new THREE.Group();
    this.summitGroup.position.set(0, 4.65, 0);
    this.treeGroup.add(this.summitGroup);

    this.summitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(this.theme.three.starTopColor),
      emissiveIntensity: 1.75,
      roughness: 0.1,
      metalness: 0.85,
    });

    // Sculpted 3D 4-point + 8-point crystalline Star of Bethlehem
    const verticalSpike = new THREE.OctahedronGeometry(0.32, 0);
    verticalSpike.scale(0.45, 2.35, 0.45);
    const horizontalSpike = new THREE.OctahedronGeometry(0.32, 0);
    horizontalSpike.scale(2.1, 0.42, 0.42);
    const depthSpike = new THREE.OctahedronGeometry(0.32, 0);
    depthSpike.scale(0.42, 0.42, 2.1);

    this.summitGroup.add(new THREE.Mesh(verticalSpike, this.summitMat));
    this.summitGroup.add(new THREE.Mesh(horizontalSpike, this.summitMat));
    this.summitGroup.add(new THREE.Mesh(depthSpike, this.summitMat));

    // Small spinning celestial halo ring cradling the top star
    const haloRingGeo = new THREE.TorusGeometry(0.74, 0.016, 12, 64);
    this.summitRingMat = new THREE.MeshBasicMaterial({
      color: this.theme.three.starTopColor,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });
    this.summitHaloRing = new THREE.Mesh(haloRingGeo, this.summitRingMat);
    this.summitHaloRing.rotation.x = Math.PI * 0.35;
    this.summitGroup.add(this.summitHaloRing);

    // Volumetric 4-point celestial star diffraction flare sprite
    const flareMat = new THREE.SpriteMaterial({
      map: this.starFlareTex,
      color: this.theme.three.starTopColor,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.summitFlare = new THREE.Sprite(flareMat);
    this.summitFlare.scale.set(2.35, 2.35, 1);
    this.summitGroup.add(this.summitFlare);
  }

  _initSnowAndStarfield() {
    // Deep Starfield (2,000 stars)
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
      color: 0xe6f0ff,
      size: 0.16,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starField);

    // Drifting Bokeh Snow / Stardust (1,100 particles)
    const snowCount = 1100;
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
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, this.snowMat);
    this.scene.add(this.snowPoints);
  }

  _initCutsceneRig() {
    this.cutsceneGroup = new THREE.Group();
    this.scene.add(this.cutsceneGroup);

    // 1) Hyperspace Warp Speed-Lines (for the Star Rail acceleration moment)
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

    // 2) Hero Comet / Meteor Core + Flare + Dynamic Tail
    this.cometGroup = new THREE.Group();
    this.cometGroup.visible = false;
    this.cutsceneGroup.add(this.cometGroup);

    const coreGeo = new THREE.SphereGeometry(0.24, 16, 16);
    this.cometCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.cometCore = new THREE.Mesh(coreGeo, this.cometCoreMat);
    this.cometGroup.add(this.cometCore);

    this.cometFlareMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometFlare = new THREE.Sprite(this.cometFlareMat);
    this.cometFlare.scale.set(3.8, 3.8, 1);
    this.cometGroup.add(this.cometFlare);

    // Comet particle trail (160 trailing beads updated every frame during cutscene)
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

    // 3) Expanding Shockwave Rings (Impact Payoff)
    const shockGeo = new THREE.RingGeometry(0.3, 0.52, 64);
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

    // 4) Supernova Explosion Particle Burst (900 sparks)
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
   * Smoothly transitions the entire 3D world to one of the 3 luxury themes.
   */
  applyTheme(themeId, animate = true) {
    const next = THEMES[themeId];
    if (!next) return;
    this.theme = next;
    const t = next.three;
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
    tweenColor(this.skyUniforms.uBottomColor.value, t.bgBottom);

    tweenColor(this.foliageUniforms.uCoreLow.value, t.treeCoreLow);
    tweenColor(this.foliageUniforms.uCoreHigh.value, t.treeCoreHigh);
    tweenColor(this.foliageUniforms.uTip.value, t.treeTip);

    tweenColor(this.ribbonUniforms.uPrimary.value, t.ribbonPrimary);
    tweenColor(this.ribbonUniforms.uSecondary.value, t.ribbonSecondary);

    tweenColor(this.auroraUniforms.uColorA.value, t.auroraA);
    tweenColor(this.auroraUniforms.uColorB.value, t.auroraB);
    tweenColor(this.auroraUniforms.uColorC.value, t.auroraC);

    this.ringMaterials.forEach((m) => tweenColor(m.color, t.ringColor));
    tweenColor(this.tickMat.color, t.ringColor);
    tweenColor(this.floorPool.material.color, t.ringColor);

    tweenColor(this.summitMat.emissive, t.starTopColor);
    tweenColor(this.summitRingMat.color, t.starTopColor);
    tweenColor(this.summitFlare.material.color, t.starTopColor);
    tweenColor(this.snowMat.color, t.snowColor);

    gsap.to(this.bloomPass, {
      strength: t.bloomStrength,
      radius: t.bloomRadius,
      threshold: t.bloomThreshold,
      duration: dur,
    });

    // Update unlit/lit ornament colors
    this.starNodes.forEach((node) => {
      const targetHex = node.lit
        ? node.member.role !== 'student'
          ? 0xff9ec7
          : t.litNodeColor
        : t.unlitNodeColor;
      tweenColor(node.mesh.material.emissive, targetHex);
      tweenColor(node.halo.material.color, targetHex);
    });
  }

  /**
   * Distributes one 3D crystal star ornament per classmate gracefully around the Christmas tree.
   */
  rebuildStarNodes(roster, litIdSet = new Set()) {
    // Clear existing nodes
    while (this.ornamentsGroup.children.length > 0) {
      const child = this.ornamentsGroup.children[0];
      this.ornamentsGroup.remove(child);
    }
    this.starNodes.clear();

    const total = Math.max(1, roster.length);
    const goldenAngle = 2.399963229728653;
    const treeBottom = -3.15;
    const treeSpan = 6.7;
    const maxRadius = 3.15;

    const crystalGeo = new THREE.OctahedronGeometry(0.11, 0);
    crystalGeo.scale(0.85, 1.45, 0.85);

    roster.forEach((member, idx) => {
      const u = total === 1 ? 0.5 : idx / (total - 1);
      // Place teachers/counselors higher up near the crown!
      const adjustedU =
        member.role !== 'student'
          ? 0.84 + (idx % 2) * 0.08
          : 0.06 + u * 0.78;
      const y = treeBottom + adjustedU * treeSpan;
      const radius = Math.pow(1.0 - adjustedU, 0.9) * maxRadius + 0.16;
      const theta = idx * goldenAngle;

      const pos = new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      const isLit = litIdSet.has(member.id);
      const isSpecial = member.role !== 'student';

      const colorHex = isLit
        ? isSpecial
          ? 0xff96c5
          : this.theme.three.litNodeColor
        : this.theme.three.unlitNodeColor;

      const mat = new THREE.MeshStandardMaterial({
        color: isLit ? 0xffffff : 0xa3b8d9,
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: isLit ? (isSpecial ? 3.2 : 2.3) : 0.35,
        roughness: 0.15,
        metalness: 0.7,
      });

      const mesh = new THREE.Mesh(crystalGeo, mat);
      mesh.position.copy(pos);
      const baseScale = isLit ? (isSpecial ? 1.55 : 1.25) : 0.68;
      mesh.scale.setScalar(baseScale);
      this.ornamentsGroup.add(mesh);

      const haloMat = new THREE.SpriteMaterial({
        map: this.starFlareTex,
        color: colorHex,
        transparent: true,
        opacity: isLit ? 0.92 : 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.copy(pos);
      const haloScale = isLit ? (isSpecial ? 1.15 : 0.82) : 0.28;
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

  /**
   * Lights up a newly drawn classmate's crystal star on the tree with a shimmering pop.
   */
  illuminateMember(memberId, withBurst = true) {
    const node = this.starNodes.get(memberId);
    if (!node) return;
    node.lit = true;
    const isSpecial = node.member.role !== 'student';
    const litHex = isSpecial ? 0xff96c5 : this.theme.three.litNodeColor;
    const c = new THREE.Color(litHex);

    node.mesh.material.color.setHex(0xffffff);
    gsap.to(node.mesh.material.emissive, { r: c.r, g: c.g, b: c.b, duration: 0.7 });
    gsap.to(node.mesh.material, { emissiveIntensity: isSpecial ? 3.4 : 2.5, duration: 0.7 });
    gsap.to(node.halo.material.color, { r: c.r, g: c.g, b: c.b, duration: 0.7 });
    gsap.to(node.halo.material, { opacity: 0.94, duration: 0.7 });

    const targetScale = isSpecial ? 1.6 : 1.3;
    node.baseScale = targetScale;
    gsap.fromTo(
      node.mesh.scale,
      { x: targetScale * 2.2, y: targetScale * 2.2, z: targetScale * 2.2 },
      { x: targetScale, y: targetScale, z: targetScale, duration: 1.0, ease: 'elastic.out(1, 0.5)' }
    );
    const haloScale = isSpecial ? 1.3 : 0.92;
    gsap.to(node.halo.scale, { x: haloScale, y: haloScale, duration: 0.9, ease: 'power2.out' });

    if (withBurst) {
      this._triggerBurst(node.pos.clone().applyMatrix4(this.treeGroup.matrixWorld), litHex, 0.55);
    }
  }

  /**
   * Projects all lit star nodes into 2D screen space for optional nameplates.
   */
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
        role: node.member.role,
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

  /**
   * STAGE 1 CINEMATIC: Full MiHoYo Wish / Warp 3D Camera + Comet Color-Shift + Supernova Impact!
   * @param {'5star'|'4star'|'prank'|'teacher'} tier
   * @param {object} hooks { onTell, onImpact, onComplete }
   */
  playPersonWarpCutscene(tier = '5star', hooks = {}) {
    this.cancelCutscene();
    this.isCutscene = true;
    this.controls.enabled = false;
    this.controls.autoRotate = false;

    const palette = {
      '4star': { tell: 0xc084fc, peak: 0xd8b4fe, aberr: 0.011 },
      '5star': { tell: 0xffd566, peak: 0xffe89e, aberr: 0.019 },
      prank: { tell: 0xffd566, peak: 0xff9b6a, aberr: 0.022 },
      teacher: { tell: 0xff7cc4, peak: 0xffe28a, aberr: 0.026 },
    }[tier] || { tell: 0xffd566, peak: 0xffe89e, aberr: 0.019 };

    // Reset comet & trail to cool Astral Blue
    const blue = new THREE.Color(0x67e8f9);
    const tellColor = new THREE.Color(palette.tell);
    const peakColor = new THREE.Color(palette.peak);

    this.cometCoreMat.color.setHex(0xffffff);
    this.cometFlareMat.color.copy(blue);
    this.trailUniforms.uColor.value.copy(blue);
    this.trailUniforms.uOpacity.value = 0;
    this.cometGroup.visible = true;
    this.cometFlare.scale.set(2.4, 2.4, 1);

    // Parametric arc across the starry vault straight down into the Summit Star (0, 4.65, 0)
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
      // Shift trail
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

    // PHASE 1 (0.0s - 0.95s): Hyperspace launch — camera surges upward, FOV widens, star streaks ignite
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
    tl.to(this.warpStreakMat, { opacity: 0.72, duration: 0.7, ease: 'power2.in' }, 0.12);
    tl.to(this.foliageUniforms.uEnergy, { value: 1.55, duration: 0.85 }, 0);
    tl.to(this.ribbonUniforms.uEnergy, { value: 1.75, duration: 0.85 }, 0);

    // PHASE 2 (0.65s - 2.35s): Comet arcs across the starfield!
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

    // PHASE 2.5 (1.42s): THE MIHOYO TELL — Chromatic Aberration + Rarity Color Ignition!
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
    tl.to(this.cometFlare.scale, { x: 6.2, y: 6.2, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: palette.aberr, duration: 0.45, ease: 'power2.out' }, 1.42);
    tl.to(this.bloomPass, { strength: 1.65, duration: 0.45 }, 1.42);
    tl.to(this.camera.position, { x: 0.25, y: 4.9, z: 12.2, duration: 0.9, ease: 'power2.in' }, 1.42);
    tl.to(this.controls.target, { x: 0, y: 4.65, z: 0, duration: 0.9, ease: 'power2.in' }, 1.42);

    // PHASE 3 (2.35s): SUPERNOVA IMPACT ON TREE SUMMIT!
    tl.call(
      () => {
        this.cometGroup.visible = false;
        this.trailUniforms.uOpacity.value = 0;
        this.chromaticPass.uniforms.uGlowColor.value.copy(peakColor);
        this._triggerBurst(new THREE.Vector3(0, 4.65, 0), palette.peak, tier === 'teacher' ? 1.5 : 1.18);
        if (hooks.onImpact) hooks.onImpact(tier);
      },
      null,
      2.36
    );

    // Expanding dual 3D shockwaves
    tl.set(this.shockRing1.scale, { x: 0.5, y: 0.5, z: 0.5 }, 2.36);
    tl.set(this.shockRing2.scale, { x: 0.5, y: 0.5, z: 0.5 }, 2.36);
    tl.set(this.shockMat1.color, { r: peakColor.r, g: peakColor.g, b: peakColor.b }, 2.36);
    tl.set(this.shockMat2.color, { r: tellColor.r, g: tellColor.g, b: tellColor.b }, 2.36);
    tl.fromTo(this.shockMat1, { opacity: 0.95 }, { opacity: 0, duration: 0.95, ease: 'power2.out' }, 2.36);
    tl.fromTo(this.shockMat2, { opacity: 0.85 }, { opacity: 0, duration: 1.05, ease: 'power2.out' }, 2.36);
    tl.to(this.shockRing1.scale, { x: 24, y: 24, z: 24, duration: 0.95, ease: 'power3.out' }, 2.36);
    tl.to(this.shockRing2.scale, { x: 20, y: 20, z: 20, duration: 1.05, ease: 'power3.out' }, 2.36);

    // Radial glow & camera recoil settling smoothly back to majestic portrait angle
    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 0.95 }, { value: 0.0, duration: 0.85, ease: 'power2.out' }, 2.36);
    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.45 }, 2.36);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0008, duration: 0.9, ease: 'power2.out' }, 2.48);
    tl.to(this.bloomPass, { strength: this.theme.three.bloomStrength, duration: 0.9 }, 2.48);
    tl.to(this.foliageUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);
    tl.to(this.ribbonUniforms.uEnergy, { value: 1.0, duration: 0.9 }, 2.48);

    tl.to(this.camera.position, { x: 0, y: 1.5, z: 15.6, duration: 1.05, ease: 'power3.out' }, 2.42);
    tl.to(this.controls.target, { x: 0, y: -0.05, z: 0, duration: 1.05, ease: 'power3.out' }, 2.42);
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

  /**
   * STAGE 2-B CINEMATIC: Punchy 1.35s Chromatic Energy Burst when a classmate opens one of the 3 tarot cards!
   */
  playCardBurstCutscene(tier = '5star', hooks = {}) {
    this.cancelCutscene();
    this.isCutscene = true;
    this.controls.enabled = false;

    const palette = {
      '4star': { color: 0xc084fc, aberr: 0.014, bloom: 1.55 },
      '5star': { color: 0xffd766, aberr: 0.024, bloom: 1.9 },
      prank: { color: 0xff8f5e, aberr: 0.026, bloom: 1.95 },
      teacher: { color: 0xff84c4, aberr: 0.03, bloom: 2.1 },
    }[tier] || { color: 0xffd766, aberr: 0.022, bloom: 1.85 };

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

    // Charge-up inward zoom + chromatic warp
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

    // Peak detonation at 0.60s!
    tl.call(
      () => {
        this._triggerBurst(new THREE.Vector3(0, 1.2, 2.0), palette.color, tier === 'teacher' ? 1.55 : 1.25);
        if (hooks.onImpact) hooks.onImpact(tier);
      },
      null,
      0.6
    );

    tl.fromTo(this.chromaticPass.uniforms.uRadialGlow, { value: 1.05 }, { value: 0, duration: 0.8, ease: 'power2.out' }, 0.6);
    tl.to(this.warpStreakMat, { opacity: 0, duration: 0.5 }, 0.62);
    tl.to(this.chromaticPass.uniforms.uAberration, { value: 0.0008, duration: 0.85, ease: 'power2.out' }, 0.65);
    tl.to(this.bloomPass, { strength: this.theme.three.bloomStrength, duration: 0.85 }, 0.65);
    tl.to(
      this.camera,
      {
        fov: 46,
        duration: 0.85,
        ease: 'power3.out',
        onUpdate: () => this.camera.updateProjectionMatrix(),
      },
      0.62
    );
  }

  /**
   * Grand Finale: Cascading spiral wave illuminating every star across the entire Christmas tree!
   */
  playFinaleCelebration(unlitIds = [], onEachLit) {
    const ordered = [...unlitIds];
    ordered.forEach((id, index) => {
      setTimeout(() => {
        this.illuminateMember(id, index % 4 === 0);
        if (onEachLit) onEachLit(id);
      }, index * 65);
    });

    const totalDelay = ordered.length * 65 + 220;
    setTimeout(() => {
      this._triggerBurst(new THREE.Vector3(0, 4.65, 0), 0xffe494, 1.75);
      gsap.fromTo(this.bloomPass, { strength: 1.95 }, { strength: this.theme.three.bloomStrength, duration: 1.6 });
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
    this.chromaticPass.uniforms.uAberration.value = 0.0008;
    this.chromaticPass.uniforms.uRadialGlow.value = 0;
    this.bloomPass.strength = this.theme.three.bloomStrength;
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
    this.foliageUniforms.uTime.value = this.elapsed;
    this.ribbonUniforms.uTime.value = this.elapsed;
    this.auroraUniforms.uTime.value = this.elapsed;

    // Gentle tree & summit rotation
    this.summitGroup.rotation.y = this.elapsed * 0.65;
    this.summitHaloRing.rotation.z = this.elapsed * 0.9;
    const summitPulse = 2.25 + Math.sin(this.elapsed * 2.3) * 0.26;
    this.summitFlare.scale.set(summitPulse, summitPulse, 1);

    // Astrolabe base counter-rotations
    if (this.astrolabeRings[0]) this.astrolabeRings[0].rotation.z = this.elapsed * 0.12;
    if (this.astrolabeRings[1]) this.astrolabeRings[1].rotation.z = -this.elapsed * 0.09;
    if (this.astrolabeRings[2]) this.astrolabeRings[2].rotation.z = this.elapsed * 0.06;

    // Twinkle classmate crystal star ornaments
    this.starNodes.forEach((node) => {
      node.mesh.rotation.y = this.elapsed * (node.lit ? 1.15 : 0.45) + node.phase;
      if (node.lit) {
        const pulse = 1.0 + Math.sin(this.elapsed * 2.8 + node.phase) * 0.1;
        node.mesh.scale.setScalar(node.baseScale * pulse);
      }
    });

    // Drift snowfall gracefully downward
    const snowPos = this.snowPoints.geometry.attributes.position;
    for (let i = 0; i < snowPos.count; i++) {
      let y = snowPos.getY(i) - this.snowSpeeds[i] * dt;
      let x = snowPos.getX(i) + Math.sin(this.elapsed * 0.6 + i) * 0.004;
      if (y < -5.5) y = 14.5;
      snowPos.setXY(i, x, y);
    }
    snowPos.needsUpdate = true;

    // Warp star-streaks rush forward when visible
    if (this.warpStreakMat.opacity > 0.01) {
      const sAttr = this.warpStreaks.geometry.attributes.position;
      const speed = 42 * dt;
      for (let i = 0; i < sAttr.count; i += 2) {
        let z1 = sAttr.getZ(i) + speed;
        let z2 = sAttr.getZ(i + 1) + speed;
        if (z1 > 22) {
          const shift = 44;
          z1 -= shift;
          z2 -= shift;
        }
        sAttr.setZ(i, z1);
        sAttr.setZ(i + 1, z2);
      }
      sAttr.needsUpdate = true;
    }

    // Supernova burst physics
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

    // Starfield subtle drift
    this.starField.rotation.y = this.elapsed * 0.012;

    this.controls.update();
    this.composer.render();
  }
}

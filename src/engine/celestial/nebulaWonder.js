import * as THREE from 'three';

function createVolumetricCloudTex(seedStart = 3137) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 32; i++) {
    const a = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.72) * size * 0.28;
    const x = size * 0.5 + Math.cos(a) * dist;
    const y = size * 0.5 + Math.sin(a) * dist;
    const r = size * (0.14 + rand() * 0.25);
    const alpha = 0.048 + rand() * 0.075;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0.0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.45, `rgba(255,255,255,${alpha * 0.4})`);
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

function createProtostarSpikeTex() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;
  ctx.clearRect(0, 0, size, size);

  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 78);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,244,210,0.85)');
  g.addColorStop(0.5, 'rgba(130,210,255,0.2)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const ray = (deg) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg * Math.PI) / 180);
    const lg = ctx.createLinearGradient(-120, 0, 120, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,252,240,0.92)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 120, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  ray(90);
  ray(30);
  ray(150);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Cinema-grade 3D Volumetric Pillars of Creation & Carina Star-Forming Nebula (Batch 4):
 * - Authentic JWST Hubble/SHO Palette: sculpted bronze-gold dust columns, glowing teal O-III gas,
 *   luminous rose-magenta H-alpha wisps, and embedded newborn protostars with 6-point JWST spikes!
 * - True 3D fly-through sanctuary: flying straight through the glowing gas columns bathes the Ark
 *   in stellar nursery energy, gently recharging shield HP (+18 HP/s) & cooling engine heat!
 */
export class NebulaWonderSystem {
  constructor(quality = 'cinematic') {
    this.id = 'pillars_nebula';
    this.name = '创生之柱星云 · PILLARS NEBULA';
    this.subtitle = '恒星育婴室 · 可穿行体积星云庇护区';
    this.waypointColor = '#ec7db8';

    this.radius = 165;
    this.sanctuaryRadius = 195;
    this.position = new THREE.Vector3(-2450, 780, -3200);

    this.quality = quality;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);

    this.cloudTex = createVolumetricCloudTex(5183);
    this.spikeTex = createProtostarSpikeTex();
    this.protostars = [];

    this._buildThreeDustPillars();
    this._buildSurroundingGasVeils();
    this._buildNurseryStars();
  }

  _buildThreeDustPillars() {
    // 3 iconic towering elephant-trunk molecular gas pillars angled dramatically in 3D space!
    const pillars = [
      { base: new THREE.Vector3(-58, -110, 18), top: new THREE.Vector3(-18, 125, -14), baseR: 48, topR: 16, puffs: 36 },
      { base: new THREE.Vector3(24, -100, -28), top: new THREE.Vector3(48, 86, 12), baseR: 38, topR: 14, puffs: 28 },
      { base: new THREE.Vector3(82, -88, 22), top: new THREE.Vector3(96, 46, -12), baseR: 30, topR: 12, puffs: 22 },
    ];

    const puffCount = this.quality === 'performance' ? 0.65 : 1.0;

    pillars.forEach((pil) => {
      const n = Math.round(pil.puffs * puffCount);
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1);
        const center = new THREE.Vector3().lerpVectors(pil.base, pil.top, t);
        const r = THREE.MathUtils.lerp(pil.baseR, pil.topR, t);
        const jitter = new THREE.Vector3(
          (Math.random() - 0.5) * r * 0.9,
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * r * 0.9
        );
        center.add(jitter);

        // Rich JWST copper-gold-crimson dust transitioning to bright ionized cyan-gold near the pillar tips!
        const col = new THREE.Color();
        if (t > 0.78) {
          col.setHex(0xffc978).lerp(new THREE.Color(0x56d8e8), (t - 0.78) * 3.0);
        } else if (Math.random() < 0.58) {
          col.setHex(0xb85e30).lerp(new THREE.Color(0xe6984c), t * 0.8 + Math.random() * 0.25);
        } else {
          col.setHex(0xc4487a).lerp(new THREE.Color(0x408cb8), Math.random() * 0.6);
        }

        const mat = new THREE.SpriteMaterial({
          map: this.cloudTex,
          color: col,
          transparent: true,
          opacity: 0.26 + Math.random() * 0.16,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.position.copy(center);
        const sc = r * (1.75 + Math.random() * 1.15);
        sp.scale.set(sc, sc * (0.85 + Math.random() * 0.35), 1);
        this.group.add(sp);
      }

      // Luminous ionizing protostar jewel nestled right at each pillar's glowing tip!
      const tipMat = new THREE.SpriteMaterial({
        map: this.spikeTex,
        color: 0xfff0cc,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const tipStar = new THREE.Sprite(tipMat);
      tipStar.position.copy(pil.top).add(new THREE.Vector3(0, 12, 0));
      tipStar.scale.set(36, 36, 1);
      this.group.add(tipStar);
      this.protostars.push({ sprite: tipStar, baseScale: 36, phase: Math.random() * Math.PI * 2 });
    });
  }

  _buildSurroundingGasVeils() {
    const count = this.quality === 'performance' ? 28 : 48;
    const palette = [0x1f8da8, 0x36b5c8, 0xc74b84, 0x7a42b8, 0xd88844];

    for (let i = 0; i < count; i++) {
      const r = 45 + Math.pow(Math.random(), 0.72) * 165;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const col = new THREE.Color(palette[i % palette.length]);

      const mat = new THREE.SpriteMaterial({
        map: this.cloudTex,
        color: col,
        transparent: true,
        opacity: 0.14 + Math.random() * 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.85, r * Math.sin(ph) * Math.sin(th));
      const sc = 85 + Math.random() * 115;
      sp.scale.set(sc, sc * (0.7 + Math.random() * 0.5), 1);
      this.group.add(sp);
    }

    // 6 additional shimmering embedded O/B protostars twinkling throughout the nebula volume
    for (let i = 0; i < 6; i++) {
      const r = 35 + Math.random() * 125;
      const th = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 150;
      const mat = new THREE.SpriteMaterial({
        map: this.spikeTex,
        color: i % 2 === 0 ? 0xbbeeff : 0xffe4b0,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(Math.cos(th) * r, y, Math.sin(th) * r);
      const baseScale = 22 + Math.random() * 16;
      sp.scale.set(baseScale, baseScale, 1);
      this.group.add(sp);
      this.protostars.push({ sprite: sp, baseScale, phase: Math.random() * Math.PI * 2 });
    }
  }

  _buildNurseryStars() {
    const count = this.quality === 'performance' ? 450 : 850;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const cols = [
      new THREE.Color(0xfff4d8),
      new THREE.Color(0x9be8ff),
      new THREE.Color(0xffaad4),
      new THREE.Color(0xffd088),
    ];

    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 0.65) * 210;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      positions[i * 3 + 1] = r * Math.cos(ph) * 0.9;
      positions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);

      const c = cols[i % cols.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = 2.0 + Math.random() * 4.8;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.starUniforms = { uTime: { value: 0 } };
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
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = color;
          vTwinkle = 0.62 + 0.38 * sin(uTime * 2.4 + aPhase * 5.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (56.0 / max(8.0, -mv.z)), 1.2, 12.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float g = exp(-d * d * 24.0);
          gl_FragColor = vec4(vColor, g * vTwinkle * 0.9);
        }
      `,
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    this.group.add(pts);
  }

  update(dt, elapsed) {
    this.starUniforms.uTime.value = elapsed;
    this.group.rotation.y = elapsed * 0.008;
    for (const ps of this.protostars) {
      const s = ps.baseScale * (0.9 + 0.14 * Math.sin(elapsed * 2.3 + ps.phase));
      ps.sprite.scale.set(s, s, 1);
    }
  }

  evaluatePhysics(shipPos) {
    const dist = shipPos.distanceTo(this.position);
    const altitude = Math.max(0, dist - this.radius * 0.5);
    const inside = dist < this.sanctuaryRadius;

    return {
      bodyId: this.id,
      bodyName: this.name,
      bodySubtitle: this.subtitle,
      dist,
      altitude,
      discoveryEligible: dist < this.sanctuaryRadius * 1.45,
      forceVector: new THREE.Vector3(),
      gravityG: 0,
      inCriticalZone: false,
      hazardDepth: 0,
      cryoIntensity: 0,
      heatIntensity: 0,
      windIntensity: 0,
      sanctuaryHealRate: inside ? 18 : 0, // Gently recharges shield HP while flying through the glowing nursery!
      inSlingshotZone: false,
      instantFatalCause: null,
      continuousDps: 0,
      collisionHit: null,
      warningLevel: inside ? 1 : 0,
      warningText: inside ? '✦ 穿行创生之柱星云 · STELLAR NURSERY SANCTUARY' : '',
      warningSub: inside ? '新生恒星等离子微粒正在温和修复护盾并平衡船体温度' : '',
    };
  }
}

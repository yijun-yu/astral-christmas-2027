import * as THREE from 'three';

function createSoftBokehTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.28, 'rgba(255,250,240,0.82)');
  g.addColorStop(0.62, 'rgba(200,235,255,0.22)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Makoto Shinkai Starlight Anime Finale Rig (方案 1):
 * Replaces blinding geometric shockwave rings with 4 delicate, bloom-calibrated anime-cinema layers
 * so the central Christmas Tree & 3D SHANNON constellation remain crystal-clear from frame 1 to finale!
 *
 *  1) Flowing Watercolor Silk Aurora Curtains behind the sanctuary (teal -> sapphire -> sakura violet)
 *  2) Iconic Twin Split Comet (Ice-Cyan + Sakura-Crimson) arcing across the night sky & splitting mid-flight
 *  3) 36 Gentle Diagonal Shooting Stars (流星雨) cascading across the deep background
 *  4) Ascending Whisper-Thin Golden Spiral Starlight Ribbons + 420 Drifting Wish Fireflies (星愿流萤)
 */
export class ShinkaiFinaleRig {
  constructor(parentGroup, pixelRatio = 1.2, quality = 'cinematic') {
    this.parentGroup = parentGroup;
    this.pixelRatio = pixelRatio;
    this.quality = quality;

    this.group = new THREE.Group();
    this.group.visible = false;
    this.parentGroup.add(this.group);

    this.bokehTex = createSoftBokehTexture();

    // Master animation drivers animated cleanly by GSAP in playShannonFinale()
    this.state = {
      auroraAlpha: 0,
      ribbonProgress: 0,
      ribbonAlpha: 0,
      cometProgress: 0, // 0..1 across the sky; splits gracefully at 0.44!
      cometAlpha: 0,
      meteorAlpha: 0,
      fireflyAlpha: 0,
    };

    this._buildAuroraCurtains();
    this._buildSpiralRibbons();
    this._buildSplitComet();
    this._buildMeteorShower();
    this._buildWishFireflies();
  }

  // -------------------------------------------------------------------------
  // 1) Flowing Watercolor Silk Aurora Curtains (strictly behind tree & SHANNON)
  // -------------------------------------------------------------------------
  _buildAuroraCurtains() {
    this.auroraUniforms = {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
    };

    const makeRibbon = (zPos, yPos, width, height, phaseOffset) => {
      const geo = new THREE.PlaneGeometry(width, height, 64, 16);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const normX = x / (width * 0.5);
        // Gentle crescent embrace curving softly behind the sanctuary sky
        pos.setZ(i, Math.pow(normX, 2) * 8.5 + Math.sin(normX * 2.8 + phaseOffset) * 2.6);
      }
      geo.computeVertexNormals();

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: this.auroraUniforms.uTime,
          uAlpha: this.auroraUniforms.uAlpha,
          uPhase: { value: phaseOffset },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uPhase;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            float wave = sin(uv.x * 7.5 + uTime * 0.55 + uPhase) * 1.45
                       + cos(uv.x * 13.0 - uTime * 0.35 + uPhase * 1.7) * 0.65;
            p.z += wave * (0.35 + uv.y * 0.65);
            p.y += sin(uv.x * 4.5 + uTime * 0.4 + uPhase) * 0.8;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uAlpha;
          uniform float uPhase;
          varying vec2 vUv;

          void main() {
            // Silky vertical watercolor folds inspired by Makoto Shinkai twilight skies
            float f1 = sin(vUv.x * 18.0 + uTime * 0.48 + uPhase) * 0.5 + 0.5;
            float f2 = sin(vUv.x * 34.0 - uTime * 0.72 + vUv.y * 3.5 + uPhase) * 0.5 + 0.5;
            float f3 = sin(vUv.x * 9.0 + uTime * 0.25) * 0.5 + 0.5;
            float curtain = pow(f1 * 0.55 + f2 * 0.45, 1.45);

            // Soft feathered edges — zero sharp borders anywhere!
            float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
            float edgeY = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
            float lowerGlow = exp(-pow((vUv.y - 0.26) * 3.2, 2.0));

            vec3 cTeal = vec3(0.18, 0.74, 0.68);
            vec3 cSapphire = vec3(0.24, 0.48, 0.88);
            vec3 cSakura = vec3(0.76, 0.36, 0.68);
            vec3 cDawn = vec3(0.84, 0.62, 0.38);

            vec3 col = mix(cTeal, cSapphire, smoothstep(0.18, 0.68, vUv.y));
            col = mix(col, cSakura, smoothstep(0.45, 0.92, vUv.y) * (0.45 + 0.55 * f3));
            col = mix(col, cDawn, lowerGlow * 0.22 * f1);

            // Strictly capped luminance so aurora NEVER triggers blinding bloom or blurs the foreground tree!
            float a = (curtain * 0.28 + lowerGlow * 0.16) * edgeX * edgeY * uAlpha;
            gl_FragColor = vec4(col * 0.68, clamp(a, 0.0, 0.38));
          }
        `,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, yPos, zPos);
      return mesh;
    };

    this.auroraBack = makeRibbon(-24, 5.2, 74, 24, 0.0);
    this.auroraMid = makeRibbon(-19, 3.0, 62, 18, 2.4);
    this.group.add(this.auroraBack);
    this.group.add(this.auroraMid);
  }

  // -------------------------------------------------------------------------
  // 2) Whisper-Thin Ascending Golden Spiral Starlight Ribbons around the Tree
  // -------------------------------------------------------------------------
  _buildSpiralRibbons() {
    this.ribbonUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uAlpha: { value: 0 },
    };

    const buildThread = (phaseShift, colorHex) => {
      const pts = [];
      const steps = 110;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const y = -3.35 + u * 8.15;
        const r = Math.pow(1.0 - u, 0.88) * 4.35 + 0.28;
        const ang = phaseShift + u * Math.PI * 2 * 3.1;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 128, 0.036, 6, false);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: this.ribbonUniforms.uTime,
          uProgress: this.ribbonUniforms.uProgress,
          uAlpha: this.ribbonUniforms.uAlpha,
          uColor: { value: new THREE.Color(colorHex) },
        },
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
          uniform float uProgress;
          uniform float uAlpha;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            // Luminous comet head climbs smoothly along uProgress leaving a delicate shimmering ribbon!
            float reveal = smoothstep(uProgress + 0.02, uProgress - 0.06, vUv.x);
            float trailFade = smoothstep(max(0.0, uProgress - 0.55), uProgress, vUv.x);
            float headGlow = exp(-pow((vUv.x - uProgress) * 28.0, 2.0));
            float shimmer = 0.72 + 0.28 * sin(vUv.x * 48.0 - uTime * 8.0);
            float alpha = reveal * (0.28 + 0.55 * trailFade + 0.75 * headGlow) * shimmer * uAlpha;
            vec3 col = mix(uColor, vec3(1.0, 0.96, 0.86), headGlow * 0.7);
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
          }
        `,
      });
      return new THREE.Mesh(geo, mat);
    };

    this.ribbonGold = buildThread(0.0, 0xf4c868);
    this.ribbonCyan = buildThread(Math.PI, 0x6ce0ff);
    this.group.add(this.ribbonGold);
    this.group.add(this.ribbonCyan);
  }

  // -------------------------------------------------------------------------
  // 3) Iconic "Your Name" Twin Split Comet (Ice-Cyan + Sakura-Crimson Cores & Silk Tails!)
  // -------------------------------------------------------------------------
  _buildSplitComet() {
    this.cometGroup = new THREE.Group();
    this.group.add(this.cometGroup);

    // Main blue-cyan comet trajectory gracefully sweeping high behind the Christmas Tree
    this.cometMainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-25, 11.5, -13.5),
      new THREE.Vector3(-11, 8.6, -13.2),
      new THREE.Vector3(2, 6.2, -13.4),
      new THREE.Vector3(16, 4.1, -13.8),
      new THREE.Vector3(31, 2.2, -14.4),
    ]);

    // Sakura-crimson split fragment diverges gently downward at progress = 0.44!
    this.cometSplitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-25, 11.5, -13.5),
      new THREE.Vector3(-11, 8.6, -13.2),
      new THREE.Vector3(0.5, 6.1, -13.3),
      new THREE.Vector3(12.5, 1.4, -13.6),
      new THREE.Vector3(26.5, -4.6, -14.2),
    ]);

    const makeCometActor = (headColorHex, tailColorHex, trailCount = 72) => {
      const spriteMat = new THREE.SpriteMaterial({
        map: this.bokehTex,
        color: headColorHex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const head = new THREE.Sprite(spriteMat);
      head.scale.set(2.4, 2.4, 1);
      this.cometGroup.add(head);

      const posArr = new Float32Array(trailCount * 3);
      const sizeArr = new Float32Array(trailCount);
      const fadeArr = new Float32Array(trailCount);
      for (let i = 0; i < trailCount; i++) {
        const k = 1.0 - i / (trailCount - 1);
        sizeArr[i] = 3.5 + k * 24.0;
        fadeArr[i] = Math.pow(k, 1.65);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sizeArr, 1));
      geo.setAttribute('aFade', new THREE.BufferAttribute(fadeArr, 1));

      const uniforms = {
        uColor: { value: new THREE.Color(tailColorHex) },
        uOpacity: { value: 0 },
        uPixelRatio: { value: this.pixelRatio },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute float aSize;
          attribute float aFade;
          uniform float uPixelRatio;
          varying float vFade;
          void main() {
            vFade = aFade;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(4.0, -mvPos.z)), 1.5, 42.0 * uPixelRatio);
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
            float g = exp(-d * d * 16.0);
            vec3 col = mix(uColor, vec3(1.0, 0.97, 0.94), g * vFade * 0.45);
            gl_FragColor = vec4(col, g * vFade * uOpacity);
          }
        `,
      });
      const tailPoints = new THREE.Points(geo, mat);
      tailPoints.frustumCulled = false;
      this.cometGroup.add(tailPoints);

      return { head, spriteMat, tailPoints, geo, uniforms, trailCount };
    };

    this.cometBlue = makeCometActor(0xb8f2ff, 0x5cc8ff, 76);
    this.cometSakura = makeCometActor(0xffc2de, 0xff5e9c, 68);
  }

  // -------------------------------------------------------------------------
  // 4) 36 Gentle Diagonal Shooting Stars (流星雨) across the deep sky
  // -------------------------------------------------------------------------
  _buildMeteorShower() {
    const count = this.quality === 'performance' ? 22 : 36;
    const positions = new Float32Array(count * 6);
    const colors = new Float32Array(count * 6);
    this.meteors = [];

    const palette = [
      new THREE.Color(0x9be8ff),
      new THREE.Color(0xffb8dc),
      new THREE.Color(0xffe4a0),
      new THREE.Color(0xc8b6ff),
    ];

    for (let i = 0; i < count; i++) {
      const col = palette[i % palette.length];
      // Head vertex brighter, tail vertex softly tinted
      colors[i * 6 + 0] = Math.min(1, col.r + 0.18);
      colors[i * 6 + 1] = Math.min(1, col.g + 0.18);
      colors[i * 6 + 2] = Math.min(1, col.b + 0.18);
      colors[i * 6 + 3] = col.r * 0.25;
      colors[i * 6 + 4] = col.g * 0.25;
      colors[i * 6 + 5] = col.b * 0.25;

      this.meteors.push({
        baseX: -26 + Math.random() * 52,
        baseY: -3 + Math.random() * 19,
        z: -14 - Math.random() * 12,
        speed: 4.5 + Math.random() * 5.2,
        len: 1.8 + Math.random() * 2.6,
        phase: Math.random() * 10.0,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.meteorMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.meteorLines = new THREE.LineSegments(geo, this.meteorMat);
    this.meteorLines.frustumCulled = false;
    this.group.add(this.meteorLines);
  }

  // -------------------------------------------------------------------------
  // 5) 420 Drifting Wish Fireflies / Starlight Lantern Embers (星愿流萤)
  // -------------------------------------------------------------------------
  _buildWishFireflies() {
    const count = this.quality === 'performance' ? 240 : 420;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    const palette = [
      new THREE.Color(0xffe296), // Warm wish lantern gold
      new THREE.Color(0x88e6ff), // Starlight cyan
      new THREE.Color(0xffb4d8), // Shinkai sakura blush
      new THREE.Color(0xfff5e0), // Soft pearl
    ];

    for (let i = 0; i < count; i++) {
      const r = 3.2 + Math.random() * 15.5;
      const a = Math.random() * Math.PI * 2;
      positions[i * 3 + 0] = Math.cos(a) * r;
      positions[i * 3 + 1] = -6.5 + Math.random() * 14.5;
      positions[i * 3 + 2] = Math.sin(a) * r * 0.72 - 1.5;

      const c = palette[i % palette.length];
      colors[i * 3 + 0] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 3.2 + Math.pow(Math.random(), 2.0) * 9.5;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.28 + Math.random() * 0.55;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.fireflyUniforms = {
      uTime: { value: 0 },
      uAlpha: { value: 0 },
      uPixelRatio: { value: this.pixelRatio },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.fireflyUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        attribute float aSpeed;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          vec3 p = position;
          // Gently float upward like sky lanterns / fireflies and loop seamlessly!
          float rise = mod(p.y + 6.5 + uTime * aSpeed, 15.0) - 6.5;
          p.y = rise;
          p.x += sin(uTime * 0.7 + aPhase * 3.0) * 0.55;
          p.z += cos(uTime * 0.6 + aPhase * 2.5) * 0.45;

          float yFade = smoothstep(-6.5, -4.0, rise) * smoothstep(8.5, 5.5, rise);
          float twinkle = 0.52 + 0.48 * sin(uTime * 2.6 + aPhase * 6.0);
          vAlpha = yFade * twinkle * uAlpha * 0.76;

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio * (15.0 / max(4.0, -mvPos.z)), 1.5, 16.0 * uPixelRatio);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.01) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * d * 24.0);
          float halo = exp(-d * 5.5) * 0.42;
          gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.4), (core + halo) * vAlpha);
        }
      `,
    });

    this.fireflies = new THREE.Points(geo, mat);
    this.fireflies.frustumCulled = false;
    this.group.add(this.fireflies);
  }

  setPixelRatio(pr) {
    this.pixelRatio = pr;
    if (this.fireflyUniforms) this.fireflyUniforms.uPixelRatio.value = pr;
    if (this.cometBlue) this.cometBlue.uniforms.uPixelRatio.value = pr;
    if (this.cometSakura) this.cometSakura.uniforms.uPixelRatio.value = pr;
  }

  reset() {
    this.group.visible = false;
    this.state.auroraAlpha = 0;
    this.state.ribbonProgress = 0;
    this.state.ribbonAlpha = 0;
    this.state.cometProgress = 0;
    this.state.cometAlpha = 0;
    this.state.meteorAlpha = 0;
    this.state.fireflyAlpha = 0;
    this.auroraUniforms.uAlpha.value = 0;
    this.ribbonUniforms.uProgress.value = 0;
    this.ribbonUniforms.uAlpha.value = 0;
    this.fireflyUniforms.uAlpha.value = 0;
    this.meteorMat.opacity = 0;
    this.cometBlue.spriteMat.opacity = 0;
    this.cometBlue.uniforms.uOpacity.value = 0;
    this.cometSakura.spriteMat.opacity = 0;
    this.cometSakura.uniforms.uOpacity.value = 0;
  }

  _updateCometActor(actor, curve, prog, alpha) {
    const clamped = THREE.MathUtils.clamp(prog, 0, 1);
    const headPos = curve.getPoint(clamped);
    actor.head.position.copy(headPos);
    const edgeFade = smoothstepJS(0.0, 0.08, clamped) * smoothstepJS(1.0, 0.86, clamped);
    const visAlpha = alpha * edgeFade;
    actor.spriteMat.opacity = visAlpha * 0.92;
    actor.uniforms.uOpacity.value = visAlpha * 0.65;

    const attr = actor.geo.attributes.position;
    const span = 0.24;
    for (let i = 0; i < actor.trailCount; i++) {
      const t = THREE.MathUtils.clamp(clamped - (i / (actor.trailCount - 1)) * span, 0, 1);
      const pt = curve.getPoint(t);
      attr.setXYZ(i, pt.x, pt.y, pt.z);
    }
    attr.needsUpdate = true;
  }

  update(dt, elapsed) {
    if (!this.group.visible) return;

    this.auroraUniforms.uTime.value = elapsed;
    this.auroraUniforms.uAlpha.value = this.state.auroraAlpha;

    this.ribbonUniforms.uTime.value = elapsed;
    this.ribbonUniforms.uProgress.value = this.state.ribbonProgress;
    this.ribbonUniforms.uAlpha.value = this.state.ribbonAlpha;

    this.fireflyUniforms.uTime.value = elapsed;
    this.fireflyUniforms.uAlpha.value = this.state.fireflyAlpha;

    // Update Twin Split Comet (Ice-Cyan main comet + Sakura-Crimson split core diverging past t=0.42!)
    if (this.state.cometAlpha > 0.005) {
      this._updateCometActor(this.cometBlue, this.cometMainCurve, this.state.cometProgress, this.state.cometAlpha);
      const splitFade = smoothstepJS(0.36, 0.48, this.state.cometProgress);
      this._updateCometActor(
        this.cometSakura,
        this.cometSplitCurve,
        this.state.cometProgress,
        this.state.cometAlpha * splitFade
      );
    } else {
      this.cometBlue.spriteMat.opacity = 0;
      this.cometBlue.uniforms.uOpacity.value = 0;
      this.cometSakura.spriteMat.opacity = 0;
      this.cometSakura.uniforms.uOpacity.value = 0;
    }

    // Update 36 Diagonal Background Shooting Stars (流星雨)
    this.meteorMat.opacity = this.state.meteorAlpha * 0.62;
    if (this.state.meteorAlpha > 0.005) {
      const mAttr = this.meteorLines.geometry.attributes.position;
      const dirX = 0.86;
      const dirY = -0.51;
      for (let i = 0; i < this.meteors.length; i++) {
        const m = this.meteors[i];
        const cycle = (elapsed * m.speed * 0.16 + m.phase) % 1.0;
        const travel = (cycle - 0.5) * 34.0;
        const hx = m.baseX + dirX * travel;
        const hy = m.baseY + dirY * travel;
        const tx = hx - dirX * m.len;
        const ty = hy - dirY * m.len;
        mAttr.setXYZ(i * 2, hx, hy, m.z);
        mAttr.setXYZ(i * 2 + 1, tx, ty, m.z);
      }
      mAttr.needsUpdate = true;
    }
  }
}

function smoothstepJS(e0, e1, x) {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

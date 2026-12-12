import gsap from 'gsap';
import { DOMAIN_META } from '../data/cards.js';

function renderHighlightedSegments(segments = []) {
  return segments
    .map((seg) => {
      if (seg.hi) return `<mark class="hl-primary">${seg.t}</mark>`;
      if (seg.hi2) return `<mark class="hl-secondary">${seg.t}</mark>`;
      return `<span>${seg.t}</span>`;
    })
    .join('');
}

/**
 * Generates an inline glowing 4-Axis SVG Star Radar Diagram for Study cards (Layout A).
 */
function buildRadarSVG(stats = []) {
  const cx = 92;
  const cy = 92;
  const maxR = 62;
  const s = stats.slice(0, 4);
  const vals = s.map((st) => Math.max(0.2, Math.min(1, st.value / 100)));

  // Top, Right, Bottom, Left
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const polyPts = vals
    .map((v, i) => `${(cx + dirs[i][0] * maxR * v).toFixed(1)},${(cy + dirs[i][1] * maxR * v).toFixed(1)}`)
    .join(' ');

  const gridRings = [0.38, 0.7, 1.0]
    .map((ratio) => {
      const pts = dirs
        .map(([dx, dy]) => `${(cx + dx * maxR * ratio).toFixed(1)},${(cy + dy * maxR * ratio).toFixed(1)}`)
        .join(' ');
      return `<polygon points="${pts}" fill="none" stroke="rgba(165, 220, 255, 0.2)" stroke-width="0.9"/>`;
    })
    .join('');

  const labelPos = [
    { x: cx, y: 16, anchor: 'middle' },
    { x: 170, y: cy + 4, anchor: 'start' },
    { x: cx, y: 176, anchor: 'middle' },
    { x: 14, y: cy + 4, anchor: 'end' },
  ];

  const labels = s
    .map(
      (st, i) => `
      <text x="${labelPos[i].x}" y="${labelPos[i].y}" text-anchor="${labelPos[i].anchor}" class="radar-axis-label">
        ${st.name} <tspan class="radar-axis-num">${st.value}</tspan>
      </text>`
    )
    .join('');

  return `
    <svg class="editorial-radar-svg" viewBox="-26 0 236 188" fill="none">
      <defs>
        <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#7be0ff" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="#ffd770" stop-opacity="0.34"/>
        </linearGradient>
      </defs>
      ${gridRings}
      <line x1="${cx}" y1="${cy - maxR}" x2="${cx}" y2="${cy + maxR}" stroke="rgba(255,255,255,0.16)" stroke-width="0.8"/>
      <line x1="${cx - maxR}" y1="${cy}" x2="${cx + maxR}" y2="${cy}" stroke="rgba(255,255,255,0.16)" stroke-width="0.8"/>
      <polygon class="radar-data-poly" points="${polyPts}" fill="url(#radarFill)" stroke="#9ae8ff" stroke-width="1.8"/>
      ${vals
        .map(
          (v, i) =>
            `<circle cx="${(cx + dirs[i][0] * maxR * v).toFixed(1)}" cy="${(cy + dirs[i][1] * maxR * v).toFixed(1)}" r="3.4" fill="#fff3c4"/>`
        )
        .join('')}
      ${labels}
    </svg>
  `;
}

/**
 * Generates dual glowing SVG circular ring gauges for Life/Romance cards (Layout C).
 */
function buildDualRingsHTML(rings = []) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  return rings
    .map((rg, idx) => {
      const targetOffset = circ * (1 - rg.value / 100);
      return `
        <div class="cinema-ring-item">
          <svg class="cinema-ring-svg" viewBox="0 0 92 92">
            <circle cx="46" cy="46" r="${r}" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="4.5"/>
            <circle
              class="cinema-ring-progress ring-color-${idx}"
              cx="46" cy="46" r="${r}"
              fill="none"
              stroke-width="4.5"
              stroke-linecap="round"
              stroke-dasharray="${circ.toFixed(1)}"
              stroke-dashoffset="${circ.toFixed(1)}"
              data-target-offset="${targetOffset.toFixed(1)}"
              transform="rotate(-90 46 46)"
            />
          </svg>
          <div class="cinema-ring-center">
            <span class="cinema-ring-val">${rg.value}</span>
          </div>
          <div class="cinema-ring-name">${rg.name}</div>
        </div>
      `;
    })
    .join('');
}

function buildAlmanacStrip(card) {
  return `
    <div class="ed-almanac-hero">
      <div class="ed-almanac-row row-do">
        <span class="ed-seal seal-do">宜</span>
        <span class="ed-almanac-text">${card.doText}</span>
      </div>
      <div class="ed-almanac-row row-dont">
        <span class="ed-seal seal-dont">忌</span>
        <span class="ed-almanac-text">${card.dontText}</span>
      </div>
    </div>
  `;
}

function buildSpecialNote(card) {
  if (!card.special) return '';
  return `<div class="ed-special-note"><span class="ed-special-star">✦</span><span>${card.special}</span></div>`;
}

/**
 * Builds 4 COMPLETELY DIFFERENT zero-box PPT/Magazine editorial layouts!
 */
function renderEditorialLayout(card, meta) {
  const punchHTML = renderHighlightedSegments(card.punchSegments);

  // ========== LAYOUT A: 学业运 · 智识雷达 + 超大号主指标 (Electric Sapphire × Champagne Gold) ==========
  if (meta.layout === 'radar') {
    const hs = card.heroStat || { label: '学业运', value: 98, unit: '%' };
    return `
      <div class="ed-layout ed-layout-radar">
        <div class="ed-kicker-row">
          <span class="ed-kicker-tag">${meta.label}</span>
          <span class="ed-kicker-line"></span>
          <span class="ed-kicker-en">${card.pathEn}</span>
        </div>

        <h2 class="ed-hero-title">${card.title}</h2>

        <div class="radar-split">
          <div class="radar-hero-metric">
            <div class="giant-num">${hs.value}<span class="giant-unit">${hs.unit}</span></div>
            <div class="giant-label">${hs.label}</div>
            <p class="ed-punch-copy">${punchHTML}</p>
          </div>
          <div class="radar-visual-wrap">
            ${buildRadarSVG(card.stats)}
          </div>
        </div>

        ${buildSpecialNote(card)}
        ${buildAlmanacStrip(card)}
      </div>
    `;
  }

  // ========== LAYOUT B: 财运 & 吃喝 · 奢华杂志封面关键词 + 巨幅引号金句 (Molten Gold × Coral Red) ==========
  if (meta.layout === 'magazine') {
    const kws = card.keywords || ['好运暴击', '心想事成', '快乐加倍'];
    const hs = card.heroStat || { label: '幸运度', value: 100, unit: '%' };
    return `
      <div class="ed-layout ed-layout-magazine">
        <div class="ed-kicker-row">
          <span class="ed-kicker-tag">${meta.label}</span>
          <span class="ed-kicker-line"></span>
          <span class="ed-kicker-en">${card.pathEn}</span>
        </div>

        <div class="mag-title-row">
          <h2 class="ed-hero-title">${card.title}</h2>
          <div class="mag-stat-callout">
            <span class="mag-stat-num">${hs.value}<em>${hs.unit}</em></span>
            <span class="mag-stat-lbl">${hs.label}</span>
          </div>
        </div>

        <div class="mag-keywords-ribbon">
          ${kws.map((w) => `<span class="mag-kw">${w}</span>`).join('<span class="mag-slash">/</span>')}
        </div>

        <blockquote class="mag-pull-quote">
          <span class="mag-quote-mark" aria-hidden="true">“</span>
          <p class="ed-punch-copy">${punchHTML}</p>
        </blockquote>

        ${buildSpecialNote(card)}
        ${buildAlmanacStrip(card)}
      </div>
    `;
  }

  // ========== LAYOUT C: 桃花 & 人缘 · 电影海报双光环仪表盘 (Rose-Gold × Aurora Cyan) ==========
  if (meta.layout === 'cinema') {
    const rings = card.rings || [
      { name: '桃花指数', value: 98 },
      { name: '精神状态', value: 96 },
    ];
    return `
      <div class="ed-layout ed-layout-cinema">
        <div class="ed-kicker-row">
          <span class="ed-kicker-tag">${meta.label}</span>
          <span class="ed-kicker-line"></span>
          <span class="ed-kicker-en">${card.pathEn}</span>
        </div>

        <h2 class="ed-hero-title">${card.title}</h2>

        <div class="cinema-feature-row">
          <div class="cinema-rings-col">
            ${buildDualRingsHTML(rings)}
          </div>
          <div class="cinema-copy-col">
            <p class="ed-punch-copy">${punchHTML}</p>
          </div>
        </div>

        ${buildSpecialNote(card)}
        ${buildAlmanacStrip(card)}
      </div>
    `;
  }

  // ========== LAYOUT D: 反转彩蛋 · 删除线预期反转 + 复古朱砂印章 (Solar Amber × Crimson) ==========
  return `
    <div class="ed-layout ed-layout-twist">
      <div class="ed-kicker-row">
        <span class="ed-kicker-tag">${meta.label}</span>
        <span class="ed-kicker-line"></span>
        <span class="ed-kicker-en">${card.pathEn}</span>
      </div>

      <div class="twist-header-wrap">
        <h2 class="ed-hero-title">${card.title}</h2>
        <div class="twist-stamp">${card.stampText || '真香反转'}</div>
      </div>

      <div class="twist-contrast-block">
        <div class="twist-expect">
          <span class="twist-tag-muted">原本以为</span>
          <del>${card.expectText || '普通好运'}</del>
        </div>
        <div class="twist-reality">
          <span class="twist-tag-hot">实际解锁</span>
          <strong>${card.realityText || card.hook}</strong>
        </div>
      </div>

      <p class="ed-punch-copy">${punchHTML}</p>

      ${buildSpecialNote(card)}
      ${buildAlmanacStrip(card)}
    </div>
  `;
}

/**
 * Orchestrates Stage 1 (Picked Classmate Hero Reveal),
 * Stage 2-A (Three-Card Summon Ritual + Crowd Selection I/II/III),
 * and Stage 2-B (Interactive 3D Tilt Holographic Card + 4 Distinct Zero-Box Editorial Layouts).
 */
export class DrawStageUI {
  constructor({ audio, scene, onSummonThree, onCardChosen, onReturnToTree, onExportCard }) {
    this.audio = audio;
    this.scene = scene;
    this.onSummonThree = onSummonThree;
    this.onCardChosen = onCardChosen;
    this.onReturnToTree = onReturnToTree;
    this.onExportCard = onExportCard;

    this.flashOverlay = document.getElementById('flash-overlay');

    // Stage 1 elements
    this.personOverlay = document.getElementById('person-reveal-overlay');
    this.personRoleText = document.getElementById('person-role-text');
    this.personStarsRow = document.getElementById('person-stars-row');
    this.personNameHero = document.getElementById('person-name-hero');
    this.personLitNotice = document.getElementById('person-lit-notice');
    this.btnSummonThree = document.getElementById('btn-summon-three');
    this.btnBackToTree1 = document.getElementById('btn-back-to-tree-1');

    // Stage 2-A elements
    this.triOverlay = document.getElementById('tri-select-overlay');
    this.triStudentName = document.getElementById('tri-student-name');
    this.triSubtitle = document.getElementById('tri-subtitle');
    this.triRitualPrompt = document.getElementById('tri-ritual-prompt');
    this.btnDealThree = document.getElementById('btn-deal-three');
    this.triCardsArena = document.getElementById('tri-cards-arena');
    this.triSlots = Array.from(document.querySelectorAll('.tri-card-slot'));

    // Stage 2-B elements
    this.fortuneOverlay = document.getElementById('fortune-reveal-overlay');
    this.fortuneLayout = document.getElementById('fortune-layout');
    this.holoCard = document.getElementById('holo-card');
    this.holoCardGlow = document.getElementById('holo-card-glow');
    this.holoCardArt = document.getElementById('holo-card-art');
    this.holoFoilGlare = document.getElementById('holo-foil-glare');
    this.cardPathChip = document.getElementById('card-path-chip');
    this.cardRarityStars = document.getElementById('card-rarity-stars');
    this.cardArtTitle = document.getElementById('card-art-title');
    this.cardRecipientName = document.getElementById('card-recipient-name');

    this.editorialContainer = document.getElementById('fortune-editorial');
    this.editorialBody = document.getElementById('editorial-dynamic-body');
    this.btnExportCard = document.getElementById('btn-export-card');
    this.btnFinishRound = document.getElementById('btn-finish-round');

    this.currentMember = null;
    this.currentTrio = [];
    this.currentChosenIndex = -1;
    this.triInteractive = false;

    this._bindEvents();
    this._initHoloTilt();
  }

  _bindEvents() {
    this.btnSummonThree.addEventListener('click', () => {
      this.audio.playClick();
      if (this.onSummonThree) this.onSummonThree(this.currentMember);
    });

    this.btnBackToTree1.addEventListener('click', () => {
      this.audio.playClick();
      this.hideAll();
      if (this.onReturnToTree) this.onReturnToTree();
    });

    this.btnDealThree.addEventListener('click', () => this.dealThreeCards());

    this.triSlots.forEach((slot, idx) => {
      slot.addEventListener('mouseenter', () => {
        if (!this.triInteractive) return;
        this.audio.playHover(idx);
      });
      slot.addEventListener('click', () => this._handleSlotPick(idx));
      slot.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this._handleSlotPick(idx);
        }
      });
    });

    this.btnExportCard.addEventListener('click', () => {
      this.audio.playClick();
      if (this.onExportCard && this.currentMember && this.currentChosenIndex >= 0) {
        this.onExportCard(this.currentMember, this.currentTrio[this.currentChosenIndex]);
      }
    });

    this.btnFinishRound.addEventListener('click', () => {
      this.audio.playClick();
      this.hideAll();
      if (this.onReturnToTree) this.onReturnToTree();
    });
  }

  _initHoloTilt() {
    const card = this.holoCard;
    if (!card) return;

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 22;
      const rotX = (0.5 - py) * 18;

      card.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`;
      this.holoFoilGlare.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      this.holoFoilGlare.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      this.holoFoilGlare.style.opacity = '0.92';
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      this.holoFoilGlare.style.opacity = '0.35';
    });
  }

  triggerScreenFlash(tier = 'wealth') {
    const colors = {
      wisdom: 'radial-gradient(circle, #ffffff 0%, #99e8ff 46%, rgba(56, 189, 248, 0) 86%)',
      wealth: 'radial-gradient(circle, #ffffff 0%, #ffe699 45%, rgba(255, 195, 70, 0) 85%)',
      romance: 'radial-gradient(circle, #ffffff 0%, #ffbddc 46%, rgba(244, 114, 182, 0) 86%)',
      elation: 'radial-gradient(circle, #ffffff 0%, #ffb470 48%, rgba(235, 92, 92, 0) 85%)',
    };
    this.flashOverlay.style.background = colors[tier] || colors.wealth;
    gsap.killTweensOf(this.flashOverlay);
    gsap.fromTo(this.flashOverlay, { opacity: 0.96 }, { opacity: 0, duration: 0.95, ease: 'power3.out' });
  }

  hideAll() {
    this.personOverlay.classList.add('hidden');
    this.triOverlay.classList.add('hidden');
    this.fortuneOverlay.classList.add('hidden');
    this.triInteractive = false;
  }

  showPersonReveal(member) {
    this.hideAll();
    this.currentMember = member;

    this.personOverlay.classList.remove('is-special-role');
    this.personRoleText.textContent = '2027 幸运儿';
    this.personStarsRow.textContent = '✦ ✦ ✦ ✦ ✦';
    this.personNameHero.textContent = member.name;
    this.personLitNotice.textContent = 'TA 的星光已在圣诞树上点亮';
    this.btnSummonThree.querySelector('span:nth-child(2)').textContent = '请 TA 上台 · 抽 2027 运势牌';

    this.personOverlay.classList.remove('hidden');

    const card = this.personOverlay.querySelector('.person-reveal-card');
    gsap.fromTo(this.personOverlay, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power2.out' });
    gsap.fromTo(
      card,
      { opacity: 0, y: 26, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.65, ease: 'power3.out' }
    );
    gsap.fromTo(
      this.personNameHero,
      { letterSpacing: '0.45em', opacity: 0, scale: 1.15 },
      { letterSpacing: '0.14em', opacity: 1, scale: 1, duration: 0.85, ease: 'expo.out' }
    );
  }

  showTriSummonStage(member, trio) {
    this.hideAll();
    this.currentMember = member;
    this.currentTrio = trio;
    this.currentChosenIndex = -1;
    this.triInteractive = false;

    this.triStudentName.textContent = member.name;
    this.triSubtitle.textContent = '点击星盘，召唤三张神秘星牌';

    this.triRitualPrompt.classList.remove('hidden');
    this.triCardsArena.classList.add('hidden');

    this.triSlots.forEach((slot) => {
      slot.classList.remove('is-picked', 'is-dismissed');
      gsap.set(slot, { clearProps: 'transform,opacity' });
    });

    this.triOverlay.classList.remove('hidden');
    gsap.fromTo(this.triOverlay, { opacity: 0 }, { opacity: 1, duration: 0.45 });
    gsap.fromTo(
      this.triRitualPrompt,
      { opacity: 0, scale: 0.86 },
      { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.6)' }
    );
  }

  dealThreeCards() {
    if (!this.triCardsArena.classList.contains('hidden')) return;
    this.audio.playDealThree();

    this.triSubtitle.textContent = '台下可以当军师，选 Ⅰ、Ⅱ 还是 Ⅲ？';

    gsap.to(this.triRitualPrompt, {
      opacity: 0,
      scale: 1.35,
      duration: 0.32,
      ease: 'power2.in',
      onComplete: () => {
        this.triRitualPrompt.classList.add('hidden');
        this.triCardsArena.classList.remove('hidden');

        this.triSlots.forEach((slot, idx) => {
          const startX = (1 - idx) * 240;
          gsap.fromTo(
            slot,
            {
              opacity: 0,
              x: startX,
              y: 120,
              scale: 0.48,
              rotationY: -180,
              rotationZ: (idx - 1) * -14,
            },
            {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              rotationY: 0,
              rotationZ: 0,
              duration: 0.85,
              delay: idx * 0.11,
              ease: 'expo.out',
              onComplete: () => {
                if (idx === this.triSlots.length - 1) {
                  this.triInteractive = true;
                }
              },
            }
          );
        });
      },
    });
  }

  _handleSlotPick(slotIdx) {
    if (!this.triInteractive) return;
    this.triInteractive = false;
    this.currentChosenIndex = slotIdx;

    const chosenCard = this.currentTrio[slotIdx];
    const meta = DOMAIN_META[chosenCard.domain] || DOMAIN_META.money;

    this.audio.playClick();
    this.audio.playRarityTell(meta.warpTier);

    this.triSlots.forEach((slot, idx) => {
      if (idx === slotIdx) {
        slot.classList.add('is-picked');
        const shiftX = (1 - idx) * 260;
        gsap.to(slot, { x: shiftX, y: -24, scale: 1.15, duration: 0.52, ease: 'power3.inOut' });
      } else {
        slot.classList.add('is-dismissed');
        gsap.to(slot, { opacity: 0, y: 45, scale: 0.84, duration: 0.42, ease: 'power2.in' });
      }
    });

    this.scene.playCardBurstCutscene(meta.warpTier, {
      onImpact: (tier) => {
        this.audio.playImpactReveal(tier);
        this.triggerScreenFlash(tier);
        this.showFortuneReveal(this.currentMember, chosenCard);
        if (this.onCardChosen) {
          this.onCardChosen(this.currentMember, chosenCard);
        }
      },
    });
  }

  showFortuneReveal(member, card) {
    this.triOverlay.classList.add('hidden');
    this.personOverlay.classList.add('hidden');

    const meta = DOMAIN_META[card.domain] || DOMAIN_META.money;
    this.fortuneLayout.className = `fortune-layout ${meta.cssClass}`;

    // Populate Left 3D Holo Card
    this.holoCardArt.src = card.art;
    this.holoCardArt.alt = card.title;
    this.cardPathChip.textContent = `✦ ${card.pathCn}`;
    this.cardRarityStars.textContent = meta.starsText;
    this.cardArtTitle.textContent = card.title;
    this.cardRecipientName.textContent = member.name;
    this.holoCardGlow.style.background = `radial-gradient(circle, ${meta.glowHex} 0%, transparent 72%)`;
    this.holoCard.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';

    // Render Domain-Specific Zero-Box Editorial Layout!
    this.editorialBody.innerHTML = renderEditorialLayout(card, meta);
    this.fortuneOverlay.classList.remove('hidden');

    // Dramatic 3D card flip-in + staggered editorial entrance
    gsap.fromTo(this.fortuneOverlay, { opacity: 0 }, { opacity: 1, duration: 0.35 });
    gsap.fromTo(
      this.holoCard,
      { opacity: 0, rotationY: -95, scale: 0.78 },
      { opacity: 1, rotationY: 0, scale: 1, duration: 0.85, ease: 'expo.out' }
    );
    gsap.fromTo(
      this.editorialContainer,
      { opacity: 0, x: 34 },
      { opacity: 1, x: 0, duration: 0.72, delay: 0.14, ease: 'power3.out' }
    );

    // Layout-specific micro-animations!
    const rings = this.editorialBody.querySelectorAll('.cinema-ring-progress');
    rings.forEach((circle, i) => {
      const target = Number(circle.dataset.targetOffset) || 0;
      gsap.to(circle, { strokeDashoffset: target, duration: 1.05, delay: 0.25 + i * 0.14, ease: 'power3.out' });
    });

    const radarPoly = this.editorialBody.querySelector('.radar-data-poly');
    if (radarPoly) {
      gsap.fromTo(
        radarPoly,
        { scale: 0.2, transformOrigin: '92px 92px', opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.9, delay: 0.22, ease: 'back.out(1.4)' }
      );
    }

    const stamp = this.editorialBody.querySelector('.twist-stamp');
    if (stamp) {
      gsap.fromTo(
        stamp,
        { scale: 2.2, opacity: 0, rotation: -22 },
        { scale: 1, opacity: 1, rotation: -8, duration: 0.55, delay: 0.36, ease: 'expo.out' }
      );
    }

    // Comedic punch-in stagger for the hero 宜 / 忌 lines!
    const almanacRows = this.editorialBody.querySelectorAll('.ed-almanac-row');
    if (almanacRows.length > 0) {
      gsap.fromTo(
        almanacRows,
        { opacity: 0, x: 24 },
        { opacity: 1, x: 0, duration: 0.55, stagger: 0.14, delay: 0.32, ease: 'power3.out' }
      );
    }
  }
}

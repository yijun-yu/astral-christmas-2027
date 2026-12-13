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
 * Builds 4 COMPLETELY DIFFERENT zero-box, zero-arbitrary-percentage editorial poster layouts!
 */
function renderEditorialLayout(card, meta) {
  const punchHTML = renderHighlightedSegments(card.punchSegments);

  // ========== LAYOUT A: 学业运 · 巨型学霸等级章 + 三枚撞色亮点标签 (Sapphire × Champagne Gold) ==========
  if (meta.layout === 'grade') {
    const traits = card.traits || ['重点全中', '思路在线', '稳稳高分'];
    return `
      <div class="ed-layout ed-layout-grade">
        <div class="ed-kicker-row">
          <span class="ed-kicker-tag">${meta.label}</span>
          <span class="ed-kicker-line"></span>
          <span class="ed-kicker-en">${card.pathEn}</span>
        </div>

        <div class="grade-header-row">
          <h2 class="ed-hero-title">${card.title}</h2>
          <div class="grade-seal-badge">
            <span class="grade-mark">${card.gradeMark || 'A+'}</span>
            <span class="grade-sub">${card.gradeSub || '学霸加护'}</span>
          </div>
        </div>

        <div class="grade-traits-row">
          ${traits.map((t, i) => `<span class="grade-trait trait-${i}">✦ ${t}</span>`).join('')}
        </div>

        <p class="ed-punch-copy">${punchHTML}</p>

        ${buildSpecialNote(card)}
        ${buildAlmanacStrip(card)}
      </div>
    `;
  }

  // ========== LAYOUT B: 财运 & 吃喝 · 奢华杂志封面三色大词 + 巨幅引号金句 (Molten Gold × Coral) ==========
  if (meta.layout === 'magazine') {
    const kws = card.keywords || ['好运暴击', '心想事成', '快乐加倍'];
    return `
      <div class="ed-layout ed-layout-magazine">
        <div class="ed-kicker-row">
          <span class="ed-kicker-tag">${meta.label}</span>
          <span class="ed-kicker-line"></span>
          <span class="ed-kicker-en">${card.pathEn}</span>
        </div>

        <div class="mag-title-row">
          <h2 class="ed-hero-title">${card.title}</h2>
          <div class="mag-issue-seal">${card.issueBadge || '锦鲤认证'}</div>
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

  // ========== LAYOUT C: 桃花 & 人缘 · 电影海报场记卡版式 (Rose-Gold × Aurora Cyan) ==========
  if (meta.layout === 'cinema') {
    const cues = card.cues || [
      { k: '高发地点', v: '校园晚风里' },
      { k: '触发剧情', v: '不期而遇' },
    ];
    return `
      <div class="ed-layout ed-layout-cinema">
        <div class="ed-kicker-row">
          <span class="ed-kicker-tag">${meta.label}</span>
          <span class="ed-kicker-line"></span>
          <span class="ed-kicker-en">${card.pathEn}</span>
        </div>

        <h2 class="ed-hero-title">${card.title}</h2>

        <div class="cinema-cue-strip">
          ${cues
            .map(
              (c, idx) => `
              <div class="cinema-cue-item cue-${idx}">
                <span class="cinema-cue-k">${c.k}</span>
                <strong class="cinema-cue-v">${c.v}</strong>
              </div>
            `
            )
            .join('')}
        </div>

        <p class="ed-punch-copy">${punchHTML}</p>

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
    const stamp = this.editorialBody.querySelector('.twist-stamp, .grade-seal-badge, .mag-issue-seal');
    if (stamp) {
      gsap.fromTo(
        stamp,
        { scale: 1.85, opacity: 0, rotation: -16 },
        { scale: 1, opacity: 1, rotation: stamp.classList.contains('twist-stamp') ? -8 : 0, duration: 0.55, delay: 0.3, ease: 'expo.out' }
      );
    }

    // Comedic punch-in stagger for the hero 宜 / 忌 lines!
    const almanacRows = this.editorialBody.querySelectorAll('.ed-almanac-row');
    if (almanacRows.length > 0) {
      gsap.fromTo(
        almanacRows,
        { opacity: 0, x: 24 },
        { opacity: 1, x: 0, duration: 0.55, stagger: 0.14, delay: 0.34, ease: 'power3.out' }
      );
    }
  }
}

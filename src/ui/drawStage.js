import gsap from 'gsap';
import { RARITY_META } from '../data/cards.js';

/**
 * Orchestrates Stage 1 (Picked Classmate Hero Reveal),
 * Stage 2-A (Three-Card Summon Ritual + Crowd-Banter Selection I/II/III),
 * and Stage 2-B (Interactive 3D Tilt Holographic Light Cone 2027 Fortune Card).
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
    this.holoCardFrame = document.getElementById('holo-card-frame');
    this.holoCardArt = document.getElementById('holo-card-art');
    this.holoFoilGlare = document.getElementById('holo-foil-glare');
    this.cardPathChip = document.getElementById('card-path-chip');
    this.cardRarityStars = document.getElementById('card-rarity-stars');
    this.cardArtTitle = document.getElementById('card-art-title');
    this.cardRecipientName = document.getElementById('card-recipient-name');

    this.detailRarityPill = document.getElementById('detail-rarity-pill');
    this.detailPathEn = document.getElementById('detail-path-en');
    this.detailCardTitle = document.getElementById('detail-card-title');
    this.detailCardHook = document.getElementById('detail-card-hook');
    this.detailStatsGrid = document.getElementById('detail-stats-grid');
    this.detailOracleText = document.getElementById('detail-oracle-text');
    this.detailDoText = document.getElementById('detail-do-text');
    this.detailDontText = document.getElementById('detail-dont-text');
    this.detailSpecialBox = document.getElementById('detail-special-box');
    this.detailSpecialText = document.getElementById('detail-special-text');
    this.missedPeekBox = document.getElementById('missed-peek-box');
    this.missedPeekList = document.getElementById('missed-peek-list');

    this.btnExportCard = document.getElementById('btn-export-card');
    this.btnPeekMissed = document.getElementById('btn-peek-missed');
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

    this.btnDealThree.addEventListener('click', () => {
      this.dealThreeCards();
    });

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

    this.btnPeekMissed.addEventListener('click', () => {
      this.audio.playClick();
      this._toggleMissedPeek();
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
      const px = (e.clientX - rect.left) / rect.width; // 0..1
      const py = (e.clientY - rect.top) / rect.height; // 0..1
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

  triggerScreenFlash(tier = '5star') {
    const colors = {
      '4star': 'radial-gradient(circle, #f3e8ff 0%, #c084fc 48%, rgba(15, 8, 30, 0) 85%)',
      '5star': 'radial-gradient(circle, #ffffff 0%, #ffe699 45%, rgba(255, 195, 70, 0) 85%)',
      prank: 'radial-gradient(circle, #ffffff 0%, #ffb470 48%, rgba(235, 92, 92, 0) 85%)',
      teacher: 'radial-gradient(circle, #ffffff 0%, #ffd9a0 35%, #ff8cc6 62%, rgba(120, 220, 255, 0) 90%)',
    };
    this.flashOverlay.style.background = colors[tier] || colors['5star'];
    gsap.killTweensOf(this.flashOverlay);
    gsap.fromTo(
      this.flashOverlay,
      { opacity: 0.96 },
      { opacity: 0, duration: 0.95, ease: 'power3.out' }
    );
  }

  hideAll() {
    this.personOverlay.classList.add('hidden');
    this.triOverlay.classList.add('hidden');
    this.fortuneOverlay.classList.add('hidden');
    this.triInteractive = false;
  }

  /**
   * STAGE 1: Show Picked Classmate / Teacher Hero Banner
   */
  showPersonReveal(member) {
    this.hideAll();
    this.currentMember = member;

    const isSpecial = member.role !== 'student';
    this.personOverlay.classList.toggle('is-special-role', isSpecial);
    this.personRoleText.textContent = isSpecial ? `★ 特别星轨 · ${member.roleLabel} ★` : '2027 幸运星降临';
    this.personStarsRow.textContent = isSpecial ? '★ ★ ★ ★ ★ ★' : '★ ★ ★ ★ ★';
    this.personNameHero.textContent = member.name;
    this.personLitNotice.textContent = isSpecial
      ? '师长星辉已点亮圣树冠冕 · 邀请老师/辅导员上台启封全班彩金祝福！'
      : '专属水晶星饰已点亮，永久铭刻于班级星穹圣树之上';

    this.btnSummonThree.querySelector('span:nth-child(2)').textContent = isSpecial
      ? '邀请师长上台 · 召唤彩金星牌'
      : '邀请 TA 上台 · 召唤三张命运星牌';

    this.personOverlay.classList.remove('hidden');

    const card = this.personOverlay.querySelector('.person-reveal-card');
    gsap.fromTo(
      this.personOverlay,
      { opacity: 0 },
      { opacity: 1, duration: 0.45, ease: 'power2.out' }
    );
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

  /**
   * STAGE 2-A: Prepare the Three-Card Summon Ritual (so the 3 cards themselves are drawn out!).
   */
  showTriSummonStage(member, trio) {
    this.hideAll();
    this.currentMember = member;
    this.currentTrio = trio;
    this.currentChosenIndex = -1;
    this.triInteractive = false;

    const isSpecial = member.role !== 'student';
    this.triStudentName.textContent = member.name;
    this.triSubtitle.textContent = isSpecial
      ? '师长专属彩金星牌已就绪 — 请轻触召星，为全班启封 2027 殿堂祝福！'
      : '请由台上同学轻触召星 — 三枚命运星牌升空后，听全班参谋或凭直觉选出一张！';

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

  /**
   * Executes the choreographed 3-card fan-out summon animation!
   */
  dealThreeCards() {
    if (!this.triCardsArena.classList.contains('hidden')) return;
    this.audio.playDealThree();

    const isSpecial = this.currentMember?.role !== 'student';
    this.triSubtitle.textContent = isSpecial
      ? '三枚彩金星匣已浮现 — 请老师/辅导员选择其中一枚启封全班祝福！'
      : '台下的声音可以当参谋，最终决定权在你手里 — 点击 Ⅰ、Ⅱ 或 Ⅲ 启封命运！';

    gsap.to(this.triRitualPrompt, {
      opacity: 0,
      scale: 1.35,
      duration: 0.32,
      ease: 'power2.in',
      onComplete: () => {
        this.triRitualPrompt.classList.add('hidden');
        this.triCardsArena.classList.remove('hidden');

        // Choreographed HoYoverse card summon fan-out from center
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
    const meta = RARITY_META[chosenCard.rarity] || RARITY_META.gold;

    this.audio.playClick();
    this.audio.playRarityTell(meta.warpTier);

    // Animate the chosen card leaping toward center while the other two dissolve into mist
    this.triSlots.forEach((slot, idx) => {
      if (idx === slotIdx) {
        slot.classList.add('is-picked');
        const shiftX = (1 - idx) * 260;
        gsap.to(slot, {
          x: shiftX,
          y: -24,
          scale: 1.15,
          duration: 0.52,
          ease: 'power3.inOut',
        });
      } else {
        slot.classList.add('is-dismissed');
        gsap.to(slot, {
          opacity: 0,
          y: 45,
          scale: 0.84,
          duration: 0.42,
          ease: 'power2.in',
        });
      }
    });

    // Fire the synchronized 3D Chromatic Burst in Three.js!
    this.scene.playCardBurstCutscene(meta.warpTier, {
      onImpact: (tier) => {
        this.audio.playImpactReveal(tier);
        this.triggerScreenFlash(tier);
        this.showFortuneReveal(this.currentMember, chosenCard, slotIdx);
        if (this.onCardChosen) {
          this.onCardChosen(this.currentMember, chosenCard);
        }
      },
    });
  }

  /**
   * STAGE 2-B: Render the 3D Tilt Holographic Light-Cone Card + HoYoverse Details Panel!
   */
  showFortuneReveal(member, card, chosenSlotIdx = 0) {
    this.triOverlay.classList.add('hidden');
    this.personOverlay.classList.add('hidden');

    const meta = RARITY_META[card.rarity] || RARITY_META.gold;

    // Apply rarity theme class cleanly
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

    // Populate Right Specification Panel
    this.detailRarityPill.textContent = meta.label;
    this.detailPathEn.textContent = card.pathEn;
    this.detailCardTitle.textContent = `《${card.title}》`;
    this.detailCardHook.textContent = card.hook;
    this.detailOracleText.textContent = card.oracle;
    this.detailDoText.textContent = card.doText;
    this.detailDontText.textContent = card.dontText;

    // 4-Stat Gauges
    this.detailStatsGrid.innerHTML = card.stats
      .map(
        (st) => `
      <div class="stat-row">
        <div class="stat-top">
          <span class="stat-name">${st.name}</span>
          <span class="stat-val">${st.value}</span>
        </div>
        <div class="stat-track">
          <div class="stat-fill" data-target="${st.value}"></div>
        </div>
      </div>
    `
      )
      .join('');

    // Special Buff / Prank Twist Banner
    if (card.special) {
      this.detailSpecialText.textContent = card.special;
      this.detailSpecialBox.classList.remove('hidden');
    } else {
      this.detailSpecialBox.classList.add('hidden');
    }

    // Prepare "Missed Cards" Peek Strip
    this.missedPeekBox.classList.add('hidden');
    this.btnPeekMissed.disabled = false;
    this.btnPeekMissed.textContent = '偷看另外两张 ✦';

    const numerals = ['Ⅰ 星辰之匣', 'Ⅱ 极光之匣', 'Ⅲ 穹顶之匣'];
    const missedItems = this.currentTrio
      .map((c, idx) => ({ c, idx }))
      .filter(({ idx }) => idx !== chosenSlotIdx);

    this.missedPeekList.innerHTML = missedItems
      .map(({ c, idx }) => {
        const m = RARITY_META[c.rarity] || RARITY_META.gold;
        return `
        <div class="missed-chip ${m.cssClass}">
          <span class="missed-slot">${numerals[idx]}</span>
          <span class="missed-rarity">${m.shortLabel}</span>
          <strong class="missed-title">《${c.title}》</strong>
        </div>
      `;
      })
      .join('');

    this.fortuneOverlay.classList.remove('hidden');

    // Dramatic 3D card flip-in + staggered detail cascade
    gsap.fromTo(this.fortuneOverlay, { opacity: 0 }, { opacity: 1, duration: 0.35 });
    gsap.fromTo(
      this.holoCard,
      { opacity: 0, rotationY: -95, scale: 0.78 },
      { opacity: 1, rotationY: 0, scale: 1, duration: 0.85, ease: 'expo.out' }
    );
    gsap.fromTo(
      this.fortuneOverlay.querySelector('.fortune-detail-panel'),
      { opacity: 0, x: 38 },
      { opacity: 1, x: 0, duration: 0.72, delay: 0.14, ease: 'power3.out' }
    );

    // Animate stat gauge fills
    const fills = this.detailStatsGrid.querySelectorAll('.stat-fill');
    fills.forEach((el, i) => {
      const target = Number(el.dataset.target) || 80;
      gsap.fromTo(
        el,
        { width: '0%' },
        { width: `${target}%`, duration: 0.9, delay: 0.25 + i * 0.08, ease: 'power3.out' }
      );
    });
  }

  _toggleMissedPeek() {
    this.missedPeekBox.classList.remove('hidden');
    this.btnPeekMissed.disabled = true;
    this.btnPeekMissed.textContent = '已揭晓另外两张';
    gsap.fromTo(
      this.missedPeekBox,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
    );
  }
}

import gsap from 'gsap';
import { DIFFICULTY_PRESETS } from '../engine/gameState.js';

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatDistanceKm(km) {
  if (!Number.isFinite(km)) return '—';
  if (km >= 100000) return `${(km / 1000).toFixed(0)}k km`;
  if (km >= 10000) return `${(km / 1000).toFixed(1)}k km`;
  return `${Math.round(km).toLocaleString()} km`;
}

/**
 * Unified Cinema Sci-Fi Flight HUD, Diegetic Waypoints, Captain Reveal & Game Over Controller.
 */
export class FlightHudUI {
  constructor({
    audio,
    onLaunchCaptain,
    onGameOverNextCaptain,
    onGameOverRetry,
    onVictoryFinale,
    onVictorySnapshot,
    onVictoryNextCaptain,
    onVictoryContinue,
    onDockedLiftoff,
    onDockedSnapshot,
    onDockedMarsEva,
    onDockedAlienFight,
  }) {
    this.audio = audio;
    this.onLaunchCaptain = onLaunchCaptain;
    this.onGameOverNextCaptain = onGameOverNextCaptain;
    this.onGameOverRetry = onGameOverRetry;
    this.onVictoryFinale = onVictoryFinale;
    this.onVictorySnapshot = onVictorySnapshot;
    this.onVictoryNextCaptain = onVictoryNextCaptain;
    this.onVictoryContinue = onVictoryContinue;
    this.onDockedLiftoff = onDockedLiftoff;
    this.onDockedSnapshot = onDockedSnapshot;
    this.onDockedMarsEva = onDockedMarsEva;
    this.onDockedAlienFight = onDockedAlienFight;

    this.flashOverlay = document.getElementById('flash-overlay');
    this.flightHudLayer = document.getElementById('flight-hud-layer');
    this.waypointsLayer = document.getElementById('waypoints-layer');
    this.reticleEl = document.getElementById('flight-reticle');
    this.mouseSteerPip = document.getElementById('mouse-steer-pip');

    // Captain & world discovery top badges
    this.captainNameTop = document.getElementById('captain-name-top');
    this.worldsCountEl = document.getElementById('worlds-count');
    this.encountersCountEl = document.getElementById('encounters-count');
    this.keysPillEl = document.getElementById('keys-pill');
    this.keysCountEl = document.getElementById('keys-count');
    this.questBar = document.getElementById('quest-directive-bar');
    this.questText = document.getElementById('quest-directive-text');
    this.questChipAres = document.getElementById('quest-chip-ares');
    this.questChipNova = document.getElementById('quest-chip-nova');
    this.eventLogFeed = document.getElementById('event-log-feed');

    // Bottom-left Hull Integrity / Shield HP
    this.hullPanel = document.getElementById('hull-panel');
    this.hullBarFill = document.getElementById('hull-bar-fill');
    this.hullValueEl = document.getElementById('hull-value');
    this.hullModeBadge = document.getElementById('hull-mode-badge');
    this.aegisShieldPill = document.getElementById('aegis-shield-pill');
    this.rocheMeterWrap = document.getElementById('roche-meter-wrap');
    this.rocheMeterFill = document.getElementById('roche-meter-fill');
    this.rocheMeterText = document.getElementById('roche-meter-text');

    // Conditional Planetary Landing Approach HUD & Docked Vista Bar
    this.landingApproachHud = document.getElementById('landing-approach-hud');
    this.landSiteName = document.getElementById('land-site-name');
    this.landSpeedBadge = document.getElementById('land-speed-badge');
    this.landBarFill = document.getElementById('land-bar-fill');
    this.landHintText = document.getElementById('land-hint-text');

    this.dockedPanel = document.getElementById('docked-panel');
    this.dockedSiteTitle = document.getElementById('docked-site-title');
    this.dockedFlagBadge = document.getElementById('docked-flag-badge');
    this.dockedRewardLine = document.getElementById('docked-reward-line');
    this.btnDockedMarsEva = document.getElementById('btn-docked-mars-eva');
    this.btnDockedAlienFight = document.getElementById('btn-docked-alien-fight');
    this.btnDockedLiftoff = document.getElementById('btn-docked-liftoff');
    this.btnDockedSnapshot = document.getElementById('btn-docked-snapshot');

    // Center Alert Banner
    this.alertBanner = document.getElementById('flight-alert-banner');
    this.alertTitle = document.getElementById('flight-alert-title');
    this.alertSub = document.getElementById('flight-alert-sub');

    // Bottom-right Flight Telemetry
    this.telSpeed = document.getElementById('tel-speed');
    this.telGravity = document.getElementById('tel-gravity');
    this.telTemp = document.getElementById('tel-temp');
    this.telAltitude = document.getElementById('tel-altitude');
    this.telAttitude = document.getElementById('tel-attitude');

    // Captain Reveal Overlay (Streamlined — zero tarot!)
    this.personOverlay = document.getElementById('person-reveal-overlay');
    this.personNameHero = document.getElementById('person-name-hero');
    this.personLitNotice = document.getElementById('person-lit-notice');
    this.btnLaunchCaptain = document.getElementById('btn-launch-captain');

    // Cinema Game Over Overlay
    this.gameOverOverlay = document.getElementById('gameover-overlay');
    this.goCauseEl = document.getElementById('go-cause-text');
    this.goCaptainEl = document.getElementById('go-stat-captain');
    this.goDiffEl = document.getElementById('go-stat-diff');
    this.goTimeEl = document.getElementById('go-stat-time');
    this.goSpeedEl = document.getElementById('go-stat-speed');
    this.goWorldsEl = document.getElementById('go-stat-worlds');
    this.goAltEl = document.getElementById('go-stat-alt');
    this.btnGoNextCaptain = document.getElementById('btn-go-next-captain');
    this.btnGoRetry = document.getElementById('btn-go-retry');

    // Cinema Victory Overlay (Omega Wormhole Traversed!)
    this.victoryOverlay = document.getElementById('victory-overlay');
    this.vicGradeBadge = document.getElementById('vic-grade-badge');
    this.vicRankTitle = document.getElementById('vic-rank-title');
    this.vicCaptainEl = document.getElementById('vic-stat-captain');
    this.vicDiffEl = document.getElementById('vic-stat-diff');
    this.vicTimeEl = document.getElementById('vic-stat-time');
    this.vicWorldsEl = document.getElementById('vic-stat-worlds');
    this.vicEncountersEl = document.getElementById('vic-stat-encounters');
    this.vicSpeedEl = document.getElementById('vic-stat-speed');
    this.btnVicFinale = document.getElementById('btn-vic-finale');
    this.btnVicSnapshot = document.getElementById('btn-vic-snapshot');
    this.btnVicNextCaptain = document.getElementById('btn-vic-next-captain');
    this.btnVicContinue = document.getElementById('btn-vic-continue');

    this._slingshotBannerTimer = 0;
    this._slingshotBannerTitle = '✦ 引力弹弓加速 · GRAVITY SLINGSHOT';
    this._slingshotBannerSub = '成功借力行星引力场甩尾提速！';
    this._bindEvents();
  }

  _bindEvents() {
    this.btnLaunchCaptain?.addEventListener('click', () => {
      this.audio.playClick();
      this.hideOverlays();
      if (this.onLaunchCaptain) this.onLaunchCaptain();
    });

    this.btnGoNextCaptain?.addEventListener('click', () => {
      this.audio.playClick();
      this.hideOverlays();
      if (this.onGameOverNextCaptain) this.onGameOverNextCaptain();
    });

    this.btnGoRetry?.addEventListener('click', () => {
      this.audio.playClick();
      this.hideOverlays();
      if (this.onGameOverRetry) this.onGameOverRetry();
    });

    this.btnVicFinale?.addEventListener('click', () => {
      this.audio.playClick();
      this.hideOverlays();
      if (this.onVictoryFinale) this.onVictoryFinale();
    });

    this.btnVicSnapshot?.addEventListener('click', () => {
      if (this.onVictorySnapshot) this.onVictorySnapshot();
    });

    this.btnVicNextCaptain?.addEventListener('click', () => {
      this.audio.playClick();
      this.hideOverlays();
      if (this.onVictoryNextCaptain) this.onVictoryNextCaptain();
    });

    this.btnVicContinue?.addEventListener('click', () => {
      this.audio.playClick();
      this.hideOverlays();
      if (this.onVictoryContinue) this.onVictoryContinue();
    });

    this.btnDockedMarsEva?.addEventListener('click', () => {
      if (this.onDockedMarsEva) this.onDockedMarsEva();
    });

    this.btnDockedAlienFight?.addEventListener('click', () => {
      if (this.onDockedAlienFight) this.onDockedAlienFight();
    });

    this.btnDockedLiftoff?.addEventListener('click', () => {
      if (this.onDockedLiftoff) this.onDockedLiftoff();
    });

    this.btnDockedSnapshot?.addEventListener('click', () => {
      if (this.onDockedSnapshot) this.onDockedSnapshot();
    });
  }

  setHudVisible(visible) {
    this.flightHudLayer?.classList.toggle('is-hidden', !visible);
  }

  hideOverlays() {
    this.personOverlay?.classList.add('hidden');
    this.gameOverOverlay?.classList.add('hidden');
    this.victoryOverlay?.classList.add('hidden');
    this.dockedPanel?.classList.add('hidden');
  }

  showDockedPanel(site, captainName, reward, gameState = null) {
    this.hideOverlays();
    if (!this.dockedPanel) return;
    const isMars = site?.siteId === 'mars_outpost';
    const isSupernova = site?.siteId === 'supernova_remnant';
    const hasAresKey = !!gameState?.hasSingularityKey?.('ares');
    const hasNovaKey = !!gameState?.hasSingularityKey?.('nova');

    this.dockedSiteTitle.textContent = site.siteName;
    if (isMars && hasAresKey) {
      this.dockedFlagBadge.textContent = '🔑 已获得【赤穹密钥】';
    } else if (isSupernova && hasNovaKey) {
      this.dockedFlagBadge.textContent = '🔑 已获得【原初密钥】';
    } else if (isSupernova) {
      this.dockedFlagBadge.textContent = '⚔ 外星文明领主警戒中';
    } else {
      this.dockedFlagBadge.textContent = `🚩 班旗已插下 · ${captainName || '香农舰长'}`;
    }

    if (this.btnDockedMarsEva) {
      this.btnDockedMarsEva.classList.toggle('hidden', !isMars);
      const span = this.btnDockedMarsEva.querySelector('span:last-child');
      if (span) {
        span.textContent = hasAresKey
          ? '👨‍🚀 再次踏上火星第一视角奇景'
          : '👨‍🚀 开启舱门 · 第一视角踏上火星';
      }
    }
    if (this.btnDockedAlienFight) {
      this.btnDockedAlienFight.classList.toggle('hidden', !isSupernova);
      const span = this.btnDockedAlienFight.querySelector('span:last-child');
      if (span) {
        span.textContent = hasNovaKey
          ? '⚔ 再战超新星外星领主 (街机重赛)'
          : '⚔ 迎战外星领主 · 街机格斗夺密钥';
      }
    }
    if (this.btnDockedSnapshot) {
      // Keep Mars & Supernova focused on their signature mini-games!
      this.btnDockedSnapshot.classList.toggle('hidden', isMars || isSupernova);
    }
    if (this.btnDockedLiftoff) {
      this.btnDockedLiftoff.className = isMars || isSupernova ? 'secondary-celestial-btn' : 'primary-celestial-btn';
    }

    if (isMars) {
      this.dockedRewardLine.textContent = hasAresKey
        ? '🔑 火星【赤穹密钥 · ARES KEY】已同步至方舟核心！随时点火升空或再玩一把火星峡谷越野跑酷'
        : '🏎️ 开启舱门进入 3A 第一视角火星奇景，驾驶火星越野车极速冲刺 1,600m 水手峡谷夺取【赤穹密钥】！';
    } else if (isSupernova) {
      this.dockedRewardLine.textContent = hasNovaKey
        ? '🔑 超新星外星领主已被击败！【原初密钥 · NOVA KEY】已同步至方舟核心！'
        : '⚔ 警报！超新星遗迹要塞的【原初密钥】正掌握在外星领主手中，点击迎战进入 1v1 街机格斗夺回密钥！';
    } else if (reward?.grantedAegis) {
      this.dockedRewardLine.textContent = site.isEasterEgg
        ? '🏆 隐藏彩蛋奖励：获赠 1 层应急量子偏转护盾 + 舰体热控重置 + 升空超载祝福！'
        : '🛡 真实模式战略奖励：已装填 1 层【应急量子偏转护盾】，下次遭遇致命撞击将替你挡下一命！';
    } else {
      this.dockedRewardLine.textContent = site.isEasterEgg
        ? '🏆 发现人类深空彩蛋！船体护盾已修复至 100%，随时点火升空开启极速祝福！'
        : '✦ 船体护盾已全面修复至 100% · 舰体温度回归 20°C 稳态，按 W / Shift 随时点火升空！';
    }
    this.dockedPanel.classList.remove('hidden');
    gsap.fromTo(this.dockedPanel, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' });
  }

  updateKeysDisplay(gameState) {
    if (!gameState) return;
    const count = gameState.singularityKeyCount || 0;
    const hasAres = !!gameState.hasSingularityKey?.('ares');
    const hasNova = !!gameState.hasSingularityKey?.('nova');
    const calibrated = !!gameState.helixCalibrated;
    const unlocked = !!gameState.wormholeUnlocked;

    if (this.keysCountEl) this.keysCountEl.textContent = String(count);
    if (this.keysPillEl) this.keysPillEl.classList.toggle('has-keys', count > 0);

    if (this.questBar && this.questText) {
      if (unlocked) {
        this.questBar.dataset.phase = 'finale';
        this.questText.textContent = '🌀 最终关卡已揭晓！突破防线穿越【香农虫洞星门 · OMEGA GATE】通关！';
        this.questChipAres?.classList.add('hidden');
        this.questChipNova?.classList.add('hidden');
      } else if (count >= 2 && !calibrated) {
        this.questBar.dataset.phase = 'helix';
        this.questText.textContent = '👁 双密钥已齐！必须飞往【上帝之眼 · 赫利克斯星云】穿越瞳孔完成时空校准！';
        this.questChipAres?.classList.add('hidden');
        this.questChipNova?.classList.add('hidden');
      } else {
        this.questBar.dataset.phase = 'keys';
        this.questText.textContent = '集齐 2 枚时空奇点密钥：';
        if (this.questChipAres) {
          this.questChipAres.classList.remove('hidden');
          this.questChipAres.classList.toggle('is-done', hasAres);
          this.questChipAres.textContent = hasAres ? '✓ 火星·赤穹密钥' : '☐ 火星·赤穹密钥';
        }
        if (this.questChipNova) {
          this.questChipNova.classList.remove('hidden');
          this.questChipNova.classList.toggle('is-done', hasNova);
          this.questChipNova.textContent = hasNova ? '✓ 超新星·原初密钥' : '☐ 超新星·原初密钥';
        }
      }
    }
  }

  hideDockedPanel() {
    this.dockedPanel?.classList.add('hidden');
  }

  triggerScreenFlash(colorMode = 'gold') {
    const gradients = {
      gold: 'radial-gradient(circle, #ffffff 0%, #ffe699 45%, rgba(255, 195, 70, 0) 85%)',
      crimson: 'radial-gradient(circle, rgba(255,210,210,0.92) 0%, rgba(255,62,88,0.68) 46%, rgba(255,30,60,0) 85%)',
      cyan: 'radial-gradient(circle, rgba(235,252,255,0.85) 0%, rgba(110,225,255,0.5) 45%, rgba(56,189,248,0) 85%)',
    };
    this.flashOverlay.style.background = gradients[colorMode] || gradients.gold;
    gsap.killTweensOf(this.flashOverlay);
    gsap.fromTo(
      this.flashOverlay,
      { opacity: colorMode === 'crimson' ? 0.85 : 0.92 },
      { opacity: 0, duration: colorMode === 'crimson' ? 0.65 : 0.9, ease: 'power3.out' }
    );
  }

  pulseHullHit() {
    if (!this.hullPanel) return;
    this.hullPanel.classList.remove('is-hit');
    // Force reflow so rapid impacts re-trigger shake
    void this.hullPanel.offsetWidth;
    this.hullPanel.classList.add('is-hit');
  }

  pushEventLog(kind = 'radar', text = '') {
    if (!this.eventLogFeed || !text) return;
    const item = document.createElement('div');
    item.className = `event-log-item is-${kind}`;
    item.textContent = text;
    this.eventLogFeed.appendChild(item);

    // Keep at most 3 crisp rolling entries so the viewport stays clean & cinematic
    while (this.eventLogFeed.children.length > 3) {
      this.eventLogFeed.removeChild(this.eventLogFeed.firstChild);
    }

    setTimeout(() => {
      item.classList.add('is-fading');
      setTimeout(() => item.remove(), 600);
    }, 6800);
  }

  clearEventLog() {
    if (this.eventLogFeed) this.eventLogFeed.innerHTML = '';
  }

  triggerSlingshotBanner(title = null, sub = null, durationSec = 2.4) {
    this._slingshotBannerTimer = durationSec;
    this._slingshotBannerTitle = title || '✦ 引力弹弓加速 · GRAVITY SLINGSHOT';
    this._slingshotBannerSub = sub || '成功借力行星引力场/风暴切线提速冲刺！';
  }

  updateCaptainDisplay(member) {
    if (this.captainNameTop) {
      this.captainNameTop.textContent = member ? member.name : '自由试飞';
    }
  }

  showCaptainReveal(member, difficultyId) {
    this.hideOverlays();
    const preset = DIFFICULTY_PRESETS[difficultyId] || DIFFICULTY_PRESETS.realistic;
    this.personNameHero.textContent = member.name;
    this.personLitNotice.textContent = `TA 的星光已在圣诞树上点亮 · 当前模式：${preset.label}（${
      preset.oneHitKill ? '一击致命挑战' : `护盾 ${preset.maxHp} HP`
    }）`;

    this.personOverlay.classList.remove('hidden');
    const card = this.personOverlay.querySelector('.person-reveal-card');
    gsap.fromTo(this.personOverlay, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
    gsap.fromTo(card, { opacity: 0, y: 24, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out' });
    gsap.fromTo(
      this.personNameHero,
      { letterSpacing: '0.45em', opacity: 0, scale: 1.15 },
      { letterSpacing: '0.14em', opacity: 1, scale: 1, duration: 0.8, ease: 'expo.out' }
    );
  }

  showGameOver(gameState) {
    this.hideOverlays();
    const preset = gameState.preset;
    this.goCauseEl.textContent = gameState.deathCause || '星舰护盾彻底失压解体';
    this.goCaptainEl.textContent = gameState.captain ? gameState.captain.name : '自由试飞员';
    this.goDiffEl.textContent = preset.label;
    this.goDiffEl.style.color = preset.badgeColor;
    this.goTimeEl.textContent = formatDuration(gameState.survivalTime);
    this.goSpeedEl.textContent = `${Math.round(gameState.maxSpeedKmS).toLocaleString()} km/s`;
    if (this.goWorldsEl) {
      this.goWorldsEl.textContent = `${gameState.visitedBodies.size} / ${gameState.totalWorlds}`;
    }
    this.goAltEl.textContent = formatDistanceKm(gameState.closestAltitudeKm);

    this.gameOverOverlay.classList.remove('hidden');
    const panel = this.gameOverOverlay.querySelector('.gameover-panel');
    gsap.fromTo(this.gameOverOverlay, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: 'power2.out' });
    gsap.fromTo(panel, { opacity: 0, y: 28, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.72, delay: 0.12, ease: 'expo.out' });
  }

  showVictory(gameState) {
    this.hideOverlays();
    const preset = gameState.preset;
    const rank = gameState.computeVictoryRank();
    this.vicGradeBadge.textContent = rank.grade;
    this.vicRankTitle.textContent = rank.title;
    this.vicCaptainEl.textContent = gameState.captain ? gameState.captain.name : '自由试飞员';
    this.vicDiffEl.textContent = preset.label;
    this.vicDiffEl.style.color = preset.badgeColor;
    this.vicTimeEl.textContent = formatDuration(gameState.survivalTime);
    this.vicWorldsEl.textContent = `${gameState.visitedBodies.size} / ${gameState.totalWorlds}`;
    this.vicEncountersEl.textContent = String(gameState.encountersCleared || 0);
    this.vicSpeedEl.textContent = `${Math.round(gameState.maxSpeedKmS).toLocaleString()} km/s`;

    this.victoryOverlay.classList.remove('hidden');
    const panel = this.victoryOverlay.querySelector('.victory-panel');
    gsap.fromTo(this.victoryOverlay, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
    gsap.fromTo(panel, { opacity: 0, y: 26, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.72, delay: 0.1, ease: 'expo.out' });
    gsap.fromTo(this.vicGradeBadge, { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.65, delay: 0.25, ease: 'expo.out' });
  }

  /**
   * High-frequency HUD frame update (zero heavy DOM churn).
   */
  updateTelemetry({ dt, gameState, flightStats, hazardReport, stepEvents, landingStatus, waypoints }) {
    const preset = gameState.preset;
    const hpRatio = Math.max(0, Math.min(1, gameState.hp / Math.max(1, gameState.maxHp)));

    // 1) Hull Integrity Bar & World / Encounter Counters
    if (this.worldsCountEl) {
      this.worldsCountEl.textContent = String(gameState.visitedBodies.size);
    }
    if (this.encountersCountEl) {
      this.encountersCountEl.textContent = String(gameState.encountersCleared || 0);
    }
    this.hullBarFill.style.width = `${(hpRatio * 100).toFixed(1)}%`;
    this.hullPanel.dataset.tier =
      !gameState.isAlive || hpRatio <= 0.28 || hazardReport?.inCriticalZone
        ? 'critical'
        : hpRatio <= 0.58 || gameState.hullTempC < -80
          ? 'caution'
          : 'nominal';

    if (preset.oneHitKill) {
      this.hullValueEl.textContent = gameState.isAlive ? 'ONE-HIT LETHAL' : '0% · DESTROYED';
      this.hullModeBadge.textContent = '真实模式 · 一击致命';
    } else {
      this.hullValueEl.textContent = `${Math.ceil(gameState.hp)} / ${gameState.maxHp}`;
      this.hullModeBadge.textContent = preset.label;
    }
    this.hullModeBadge.style.color = preset.badgeColor;
    if (this.aegisShieldPill) {
      this.aegisShieldPill.classList.toggle('hidden', !(gameState.aegisShields > 0));
    }

    // Conditional Planetary Landing Corridor Approach HUD
    if (this.landingApproachHud) {
      const showLand = !!landingStatus?.active;
      this.landingApproachHud.classList.toggle('hidden', !showLand);
      if (showLand) {
        this.landingApproachHud.classList.remove('is-overspeed');
        this.landSiteName.textContent = `⏬ ${landingStatus.site.siteName}`;
        this.landSpeedBadge.className = 'land-speed-badge is-safe';
        this.landSpeedBadge.textContent = '自动着陆引导已接管 ✓';
        this.landBarFill.style.width = `${Math.round((landingStatus.progress || 0) * 100)}%`;
        this.landHintText.textContent = '继续向前靠近即自动泊岸登陆 · 也可按 L 立即着陆！';
      }
    }

    // Realistic Mode Lethal Environmental Countdown Bar (Jupiter Roche / Uranus Cryo / Neptune Storm!)
    const showCriticalMeter = preset.oneHitKill && stepEvents?.criticalSecondsLeft !== null;
    this.rocheMeterWrap.classList.toggle('hidden', !showCriticalMeter);
    if (showCriticalMeter) {
      const remPct = Math.max(0, (1 - stepEvents.criticalRatio) * 100);
      this.rocheMeterFill.style.width = `${remPct.toFixed(1)}%`;
      const label = stepEvents.criticalLabel || '结构解体倒计时';
      this.rocheMeterText.textContent = `${label} ${stepEvents.criticalSecondsLeft.toFixed(1)}s · 按 SHIFT 挣脱！`;
    }

    // 2) Telemetry numbers
    const speedKmS = Math.round(flightStats.speed * 18.5);
    this.telSpeed.textContent = speedKmS.toLocaleString();
    this.telSpeed.classList.toggle('is-warp', flightStats.isWarping);
    this.telSpeed.classList.toggle('is-slingshot', flightStats.isSlingshot);

    const gVal = hazardReport ? hazardReport.gravityG : 0;
    this.telGravity.textContent = `${gVal.toFixed(2)} G`;
    this.telGravity.classList.toggle('is-danger', gVal > 3.0);

    if (this.telTemp) {
      const tc = Math.round(gameState.hullTempC);
      this.telTemp.textContent = `${tc >= 0 ? '+' : ''}${tc}°C`;
      this.telTemp.classList.toggle('is-cryo', tc <= -40);
      this.telTemp.classList.toggle('is-heat', tc >= 160);
    }

    const altKm = hazardReport ? hazardReport.altitude * 420 : Infinity;
    this.telAltitude.textContent = formatDistanceKm(altKm);

    if (flightStats.isSlingshot) {
      this.telAttitude.textContent = '星际超载 · BOOST';
      this.telAttitude.dataset.state = 'slingshot';
    } else if (flightStats.isHyperCruise) {
      this.telAttitude.textContent = '超光速跃迁 · HYPER-CRUISE';
      this.telAttitude.dataset.state = 'slingshot';
    } else if (flightStats.isWarping) {
      this.telAttitude.textContent = '曲速平冲 · WARP';
      this.telAttitude.dataset.state = 'warp';
    } else if (flightStats.isBraking) {
      this.telAttitude.textContent = '轨道悬停 · HOVER';
      this.telAttitude.dataset.state = 'hover';
    } else {
      this.telAttitude.textContent = '方舟巡航 · CRUISE';
      this.telAttitude.dataset.state = 'cruise';
    }

    // 3) Center Reticle & Virtual Mouse-Joystick Pip reactivity
    if (this.reticleEl) {
      this.reticleEl.classList.toggle('is-warp', flightStats.isWarping);
      this.reticleEl.classList.toggle('is-slingshot', flightStats.isSlingshot);
      this.reticleEl.classList.toggle('is-danger', !!hazardReport?.inCriticalZone);
    }
    if (this.mouseSteerPip) {
      const showPip = !!flightStats.mouseActive;
      this.mouseSteerPip.classList.toggle('hidden', !showPip);
      if (showPip) {
        const px = (flightStats.mouseSteerX || 0) * 86;
        const py = -(flightStats.mouseSteerY || 0) * 64;
        this.mouseSteerPip.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
    }

    // 4) Dynamic Warning / Slingshot Center Alert Banner
    if (this._slingshotBannerTimer > 0) {
      this._slingshotBannerTimer = Math.max(0, this._slingshotBannerTimer - dt);
    }

    if (hazardReport && hazardReport.warningLevel === 2) {
      this.alertBanner.classList.remove('hidden');
      this.alertBanner.dataset.level = 'critical';
      this.alertTitle.textContent = hazardReport.warningText;
      this.alertSub.textContent = hazardReport.warningSub;
    } else if (this._slingshotBannerTimer > 0) {
      this.alertBanner.classList.remove('hidden');
      this.alertBanner.dataset.level = 'slingshot';
      this.alertTitle.textContent = this._slingshotBannerTitle;
      this.alertSub.textContent = this._slingshotBannerSub;
    } else if (hazardReport && hazardReport.warningLevel === 1) {
      this.alertBanner.classList.remove('hidden');
      this.alertBanner.dataset.level = 'caution';
      this.alertTitle.textContent = hazardReport.warningText;
      this.alertSub.textContent = hazardReport.warningSub;
    } else {
      this.alertBanner.classList.add('hidden');
    }

    // 5) Color-Coded Diegetic 3D Celestial Waypoints for All 4 Outer Planets!
    if (this.waypointsLayer) {
      if (!waypoints || waypoints.length === 0) {
        if (this.waypointsLayer.childElementCount > 0) this.waypointsLayer.innerHTML = '';
      } else {
        this.waypointsLayer.innerHTML = waypoints
          .map((wp) => {
            const cls = [
              'waypoint-marker',
              wp.offscreen ? 'is-offscreen' : '',
              wp.isEncounter ? 'is-encounter' : '',
              wp.isGoal ? 'is-goal' : '',
              wp.isFar ? 'is-far' : '',
            ]
              .filter(Boolean)
              .join(' ');
            const arrowRot = ((wp.angleRad * 180) / Math.PI + 90).toFixed(1);
            const c = wp.color || '#f5d58a';
            return `
              <div class="${cls}" style="transform: translate3d(${wp.x.toFixed(1)}px, ${wp.y.toFixed(1)}px, 0)">
                <div class="wp-diamond" style="border-color:${c}; box-shadow: 0 0 12px ${c}66">${
                  wp.offscreen ? `<span class="wp-arrow" style="color:${c}; transform: rotate(${arrowRot}deg)">▲</span>` : ''
                }</div>
                <div class="wp-meta" style="border-left-color:${c}">
                  <span class="wp-name" style="color:${c}">${wp.name}${
                    wp.isLandable ? '<span class="wp-land-tag">⏬可着陆</span>' : ''
                  }</span>
                  <span class="wp-dist">${formatDistanceKm(wp.altKm)}</span>
                </div>
              </div>
            `;
          })
          .join('');
      }
    }
  }
}

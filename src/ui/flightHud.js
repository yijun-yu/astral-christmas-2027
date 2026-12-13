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
  constructor({ audio, onLaunchCaptain, onGameOverNextCaptain, onGameOverRetry }) {
    this.audio = audio;
    this.onLaunchCaptain = onLaunchCaptain;
    this.onGameOverNextCaptain = onGameOverNextCaptain;
    this.onGameOverRetry = onGameOverRetry;

    this.flashOverlay = document.getElementById('flash-overlay');
    this.flightHudLayer = document.getElementById('flight-hud-layer');
    this.waypointsLayer = document.getElementById('waypoints-layer');
    this.reticleEl = document.getElementById('flight-reticle');

    // Captain & difficulty top badges
    this.captainNameTop = document.getElementById('captain-name-top');

    // Bottom-left Hull Integrity / Shield HP
    this.hullPanel = document.getElementById('hull-panel');
    this.hullBarFill = document.getElementById('hull-bar-fill');
    this.hullValueEl = document.getElementById('hull-value');
    this.hullModeBadge = document.getElementById('hull-mode-badge');
    this.rocheMeterWrap = document.getElementById('roche-meter-wrap');
    this.rocheMeterFill = document.getElementById('roche-meter-fill');
    this.rocheMeterText = document.getElementById('roche-meter-text');

    // Center Alert Banner
    this.alertBanner = document.getElementById('flight-alert-banner');
    this.alertTitle = document.getElementById('flight-alert-title');
    this.alertSub = document.getElementById('flight-alert-sub');

    // Bottom-right Flight Telemetry
    this.telSpeed = document.getElementById('tel-speed');
    this.telGravity = document.getElementById('tel-gravity');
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
    this.goAltEl = document.getElementById('go-stat-alt');
    this.btnGoNextCaptain = document.getElementById('btn-go-next-captain');
    this.btnGoRetry = document.getElementById('btn-go-retry');

    this._slingshotBannerTimer = 0;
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
  }

  setHudVisible(visible) {
    this.flightHudLayer?.classList.toggle('is-hidden', !visible);
  }

  hideOverlays() {
    this.personOverlay?.classList.add('hidden');
    this.gameOverOverlay?.classList.add('hidden');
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

  triggerSlingshotBanner() {
    this._slingshotBannerTimer = 2.4;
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
    this.goAltEl.textContent = formatDistanceKm(gameState.closestAltitudeKm);

    this.gameOverOverlay.classList.remove('hidden');
    const panel = this.gameOverOverlay.querySelector('.gameover-panel');
    gsap.fromTo(this.gameOverOverlay, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: 'power2.out' });
    gsap.fromTo(panel, { opacity: 0, y: 28, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.72, delay: 0.12, ease: 'expo.out' });
  }

  /**
   * High-frequency HUD frame update (zero heavy DOM churn).
   */
  updateTelemetry({ dt, gameState, flightStats, hazardReport, stepEvents, waypoints }) {
    const preset = gameState.preset;
    const hpRatio = Math.max(0, Math.min(1, gameState.hp / Math.max(1, gameState.maxHp)));

    // 1) Hull Integrity Bar
    this.hullBarFill.style.width = `${(hpRatio * 100).toFixed(1)}%`;
    this.hullPanel.dataset.tier =
      !gameState.isAlive || hpRatio <= 0.28 || hazardReport?.inRocheZone
        ? 'critical'
        : hpRatio <= 0.58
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

    // Roche Limit structural failure countdown bar (Realistic mode)
    const showRocheMeter = preset.oneHitKill && stepEvents?.rocheSecondsLeft !== null && hazardReport?.inRocheZone;
    this.rocheMeterWrap.classList.toggle('hidden', !showRocheMeter);
    if (showRocheMeter) {
      const remPct = Math.max(0, (1 - stepEvents.rocheCountdownRatio) * 100);
      this.rocheMeterFill.style.width = `${remPct.toFixed(1)}%`;
      this.rocheMeterText.textContent = `结构解体倒计时 ${stepEvents.rocheSecondsLeft.toFixed(1)}s · 按 SHIFT 挣脱！`;
    }

    // 2) Telemetry numbers
    const speedKmS = Math.round(flightStats.speed * 18.5);
    this.telSpeed.textContent = speedKmS.toLocaleString();
    this.telSpeed.classList.toggle('is-warp', flightStats.isWarping);
    this.telSpeed.classList.toggle('is-slingshot', flightStats.isSlingshot);

    const gVal = hazardReport ? hazardReport.gravityG : 0;
    this.telGravity.textContent = `${gVal.toFixed(2)} G`;
    this.telGravity.classList.toggle('is-danger', gVal > 3.2);

    const altKm = hazardReport ? hazardReport.altitude * 420 : Infinity;
    this.telAltitude.textContent = formatDistanceKm(altKm);

    if (flightStats.isSlingshot) {
      this.telAttitude.textContent = '引力弹弓超载';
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

    // 3) Center Reticle Warp/Slingshot reactivity
    if (this.reticleEl) {
      this.reticleEl.classList.toggle('is-warp', flightStats.isWarping);
      this.reticleEl.classList.toggle('is-slingshot', flightStats.isSlingshot);
      this.reticleEl.classList.toggle('is-danger', !!hazardReport?.inRocheZone);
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
      this.alertTitle.textContent = '✦ 引力弹弓加速 · GRAVITY SLINGSHOT';
      this.alertSub.textContent = '成功借力木星引力井甩尾提速！继续保持切线轨道！';
    } else if (hazardReport && hazardReport.warningLevel === 1) {
      this.alertBanner.classList.remove('hidden');
      this.alertBanner.dataset.level = 'caution';
      this.alertTitle.textContent = hazardReport.warningText;
      this.alertSub.textContent = hazardReport.warningSub;
    } else {
      this.alertBanner.classList.add('hidden');
    }

    // 5) Diegetic 3D Celestial Waypoints
    if (this.waypointsLayer) {
      if (!waypoints || waypoints.length === 0) {
        if (this.waypointsLayer.childElementCount > 0) this.waypointsLayer.innerHTML = '';
      } else {
        this.waypointsLayer.innerHTML = waypoints
          .map((wp) => {
            const cls = wp.offscreen ? 'waypoint-marker is-offscreen' : 'waypoint-marker';
            const arrowRot = ((wp.angleRad * 180) / Math.PI + 90).toFixed(1);
            return `
              <div class="${cls}" style="transform: translate3d(${wp.x.toFixed(1)}px, ${wp.y.toFixed(1)}px, 0)">
                <div class="wp-diamond">${wp.offscreen ? `<span class="wp-arrow" style="transform: rotate(${arrowRot}deg)">▲</span>` : ''}</div>
                <div class="wp-meta">
                  <span class="wp-name">${wp.name}</span>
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

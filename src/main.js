import {
  loadRoster,
  parseRosterText,
  saveRosterText,
  loadSessionState,
  saveSessionState,
} from './data/roster.js';
import { AstralTreeScene } from './engine/scene3d.js';
import { AstralAudioEngine } from './engine/audio.js';
import { ExpeditionGameState, DIFFICULTY_PRESETS } from './engine/gameState.js';
import { exportSpaceSnapshotPNG } from './engine/snapshotExporter.js';
import { MarsSurfaceExplorer } from './engine/marsSurfaceExplorer.js';
import { AlienArcadeFighter } from './engine/alienArcadeFighter.js';
import { FlightHudUI } from './ui/flightHud.js';
import { HostPanelUI, DEFAULT_FINALE_HOTKEY, matchesHotkey } from './ui/hostPanel.js';

/**
 * Main Application Orchestrator — SHANNON ARK · 2027 Open-Universe Starship Expedition (Batch 1)
 */
class AstralExpeditionApp {
  constructor() {
    this.roster = loadRoster();
    this.session = loadSessionState();
    this.litIdSet = new Set(this.session.litIds || []);
    this.finaleHotkey = this.session.finaleHotkey || { ...DEFAULT_FINALE_HOTKEY };
    this.quality = this.session.quality || 'cinematic';
    const savedDifficulty = this.session.difficulty || 'realistic';

    // Unified live universe states: 'flight' | 'landing' | 'landed' | 'mars-eva' | 'cutscene' | 'captain-reveal' | 'gameover' | 'victory' | 'finale-cutscene' | 'shannon'
    this.stage = 'flight';
    this.showStarLabels = false;
    this.mouseFollowEnabled = false;
    this.lastSpeedKmS = 0;
    this.lastLandingStatus = null;
    this._lastDockedSite = null;
    this._lastDockedReward = null;
    this._dockTickCooldown = 0;
    this.toastTimer = null;

    // Core DOM references
    this.canvas = document.getElementById('webgl-canvas');
    this.topHud = document.getElementById('top-hud');
    this.classTitleDisplay = document.getElementById('class-title-display');
    this.litCountEl = document.getElementById('lit-count');
    this.totalCountEl = document.getElementById('total-count');
    this.btnWishPerson = document.getElementById('btn-wish-person');
    this.btnMouseFollow = document.getElementById('btn-mouse-follow');
    this.btnSnapshot = document.getElementById('btn-snapshot');
    this.btnSkipCutscene = document.getElementById('btn-skip-cutscene');
    this.btnToggleLabels = document.getElementById('btn-toggle-labels');
    this.btnAudio = document.getElementById('btn-audio');
    this.iconAudioOn = document.getElementById('icon-audio-on');
    this.iconAudioOff = document.getElementById('icon-audio-off');
    this.btnFullscreen = document.getElementById('btn-fullscreen');
    this.btnHostPanel = document.getElementById('btn-host-panel');
    this.diffButtons = Array.from(document.querySelectorAll('.diff-pill-btn'));
    this.starLabelsLayer = document.getElementById('star-labels-layer');
    this.toastBar = document.getElementById('toast-bar');
    this.finaleSubLayer = document.getElementById('finale-subtitle-layer');
    this.finaleSubKicker = document.getElementById('finale-sub-kicker');
    this.finaleSubLine = document.getElementById('finale-sub-line');

    // Engines
    this.audio = new AstralAudioEngine();
    this.gameState = new ExpeditionGameState(savedDifficulty);

    // Unified Flight HUD + Captain Reveal + Game Over + Victory UI
    this.hud = new FlightHudUI({
      audio: this.audio,
      onLaunchCaptain: () => this.resumeFlightAfterCaptainReveal(),
      onGameOverNextCaptain: () => this.summonNextCaptain(true),
      onGameOverRetry: () => this.respawnCurrentCaptain(),
      onVictoryFinale: () => this.triggerFinaleCelebration(),
      onVictorySnapshot: () => this.captureSpaceSnapshot(false),
      onVictoryNextCaptain: () => this.summonNextCaptain(true),
      onVictoryContinue: () => this.continueAfterVictory(),
      onDockedLiftoff: () => this._liftoffFromPlanet(),
      onDockedSnapshot: () => this.captureSpaceSnapshot(false),
      onDockedMarsEva: () => this._enterMarsSurfaceEva(),
      onDockedAlienFight: () => this._enterAlienArcadeFight(),
    });

    // Stage 2: 3A Photorealistic First-Person Mars Surface Explorer & Quantum Resonance Mini-Game
    this.marsEva = new MarsSurfaceExplorer({
      audio: this.audio,
      onKeyClaimed: () => {
        const isNew = this.gameState.claimSingularityKey('ares');
        this.scene.setQuestState(this.gameState);
        this.hud.updateKeysDisplay(this.gameState);
        if (isNew) {
          this.hud.pushEventLog(
            'success',
            `🔑 同步成功！已获得第 1 枚时空奇点密钥【赤穹密钥 · ARES KEY】（${this.gameState.singularityKeyCount}/2）`
          );
          if (this.gameState.allKeysCollected) {
            this.hud.pushEventLog(
              'success',
              '👁 双密钥已集齐！立刻飞往【上帝之眼 · 赫利克斯星云】穿越瞳孔完成时空校准！'
            );
          }
        }
      },
      onExitToOrbit: ({ claimedKeyNow }) => {
        this.scene.setRenderPaused(false);
        this.stage = 'landed';
        const captainName = this.gameState.captain ? this.gameState.captain.name : '自由试飞员';
        if (this._lastDockedSite) {
          this.hud.showDockedPanel(this._lastDockedSite, captainName, this._lastDockedReward, this.gameState);
        }
        if (claimedKeyNow) {
          this.hud.triggerScreenFlash('gold');
          this.showToast(
            this.gameState.allKeysCollected
              ? '👁 双密钥已集齐！起飞前往【上帝之眼 · 赫利克斯星云】穿越瞳孔完成校准！'
              : `🔑 已同步【赤穹密钥 · ARES KEY】（密钥进度 ${this.gameState.singularityKeyCount}/2）✦`
          );
        }
      },
    });

    // Stage 3: Classic KOF / Street Fighter 1v1 Alien Arcade Fighting Mini-Game (Supernova Remnant SN-2027)
    this.alienFight = new AlienArcadeFighter({
      audio: this.audio,
      onKeyClaimed: () => {
        const isNew = this.gameState.claimSingularityKey('nova');
        this.scene.setQuestState(this.gameState);
        this.hud.updateKeysDisplay(this.gameState);
        if (isNew) {
          this.hud.pushEventLog(
            'success',
            `🔑 格斗胜出！已夺取第 2 枚时空奇点密钥【原初密钥 · NOVA KEY】（${this.gameState.singularityKeyCount}/2）`
          );
          if (this.gameState.allKeysCollected) {
            this.hud.pushEventLog(
              'success',
              '👁 双密钥已集齐！立刻飞往【上帝之眼 · 赫利克斯星云】穿越瞳孔完成时空校准！'
            );
          }
        }
      },
      onExitToOrbit: ({ claimedKeyNow }) => {
        this.scene.setRenderPaused(false);
        this.stage = 'landed';
        const captainName = this.gameState.captain ? this.gameState.captain.name : '自由试飞员';
        if (this._lastDockedSite) {
          this.hud.showDockedPanel(this._lastDockedSite, captainName, this._lastDockedReward, this.gameState);
        }
        if (claimedKeyNow) {
          this.hud.triggerScreenFlash('gold');
          this.showToast(
            this.gameState.allKeysCollected
              ? '👁 双密钥已集齐！起飞前往【上帝之眼 · 赫利克斯星云】穿越瞳孔完成校准！'
              : `🔑 已夺取【原初密钥 · NOVA KEY】（密钥进度 ${this.gameState.singularityKeyCount}/2）✦`
          );
        }
      },
    });

    // 3D Open-Universe Scene
    this.scene = new AstralTreeScene(this.canvas, {
      quality: this.quality,
      onTelemetryTick: (frame) => this._handleTelemetryFrame(frame),
    });
    this.scene.rebuildStarNodes(this.roster, this.litIdSet);

    // Director Console (Shift + H)
    this.hostUI = new HostPanelUI({
      onSaveTitle: (title) => {
        this.session.classTitle = title;
        this.classTitleDisplay.textContent = title;
        this._persist();
        this.showToast(`标题已更新为「${title}」`);
      },
      onSelectDifficulty: (diffId) => this.setDifficulty(diffId),
      onSelectQuality: (q) => this.setQuality(q),
      onSnapPostcard: () => this.captureSpaceSnapshot(false),
      onSnapRaw: () => this.captureSpaceSnapshot(true),
      onTriggerEncounter: () => this.triggerImmediateEncounter(false),
      onTriggerExtreme: () => this.triggerImmediateEncounter(true),
      onWarpMars: () => this._warpNearMarsDemo(),
      onWarpSupernova: () => this._warpNearSupernovaDemo(),
      onWarpHelix: () => this._warpNearHelixDemo(),
      onResetShip: () => this.respawnCurrentCaptain(),
      onApplyRoster: (rawText) => {
        const parsed = parseRosterText(rawText);
        if (parsed.length === 0) {
          this.showToast('名单不能为空，请至少输入一位同学姓名');
          return;
        }
        saveRosterText(rawText);
        this.roster = parsed;
        const validIds = new Set(parsed.map((m) => m.id));
        this.litIdSet = new Set([...this.litIdSet].filter((id) => validIds.has(id)));
        this.scene.rebuildStarNodes(this.roster, this.litIdSet);
        this._updateCounts();
        this._persist();
        this.showToast(`名单已更新（共 ${parsed.length} 位成员），圣树星饰已重新排布 ✦`);
      },
      onFinaleLightAll: () => this.triggerFinaleCelebration(),
      onMorphToTree: () => this.morphBackToTree(),
      onUpdateFinaleHotkey: (hk) => {
        this.finaleHotkey = hk;
        this.session.finaleHotkey = hk;
        this._persist();
        this.showToast(`终章快捷键已设置为 ${hk.label}`);
      },
      onResetSession: () => {
        this.litIdSet.clear();
        this.session.litIds = [];
        this.gameState.setCaptain(null);
        this.hud.updateCaptainDisplay(null);
        if (this.scene.isShannonMode) {
          this.morphBackToTree(() => {
            this.scene.rebuildStarNodes(this.roster, this.litIdSet);
          });
        } else {
          this.scene.rebuildStarNodes(this.roster, this.litIdSet);
        }
        this._updateCounts();
        this._persist();
        this.showToast('全班点亮记录已重置，星饰回归待点亮状态');
      },
      onOpenChange: (isOpen) => {
        if (this.stage === 'flight') {
          this.scene.setFlightPaused(isOpen);
        }
      },
    });

    this.classTitleDisplay.textContent = this.session.classTitle || '流浪星海圣诞树 · 2027';
    this._syncDifficultyButtons(this.gameState.difficultyId);
    this.hud.updateCaptainDisplay(null);
    this.scene.setQuestState(this.gameState);
    this.hud.updateKeysDisplay(this.gameState);
    this._updateCounts();
    this._syncHostPanel();

    this._bindControls();
    this._startStarLabelLoop();

    // Unlock Web Audio cleanly on first user interaction so continuous flight thrusters come alive
    const unlockOnce = () => {
      this.audio.unlock();
      window.removeEventListener('keydown', unlockOnce);
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('keydown', unlockOnce);
    window.addEventListener('pointerdown', unlockOnce);
  }

  _syncHostPanel() {
    this.hostUI.syncState({
      classTitle: this.classTitleDisplay.textContent,
      roster: this.roster,
      difficulty: this.gameState.difficultyId,
      quality: this.quality,
      finaleHotkey: this.finaleHotkey,
      isShannonMode: this.stage === 'shannon' || this.scene.isShannonMode,
    });
  }

  _syncDifficultyButtons(diffId) {
    this.diffButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === diffId);
    });
  }

  setDifficulty(diffId) {
    if (!DIFFICULTY_PRESETS[diffId]) return;
    this.audio.playClick();
    this.gameState.setDifficulty(diffId);
    this.session.difficulty = diffId;
    this._syncDifficultyButtons(diffId);
    this._syncHostPanel();
    this._persist();
    const p = DIFFICULTY_PRESETS[diffId];
    this.showToast(`已切换为「${p.label}」· ${p.oneHitKill ? '一击致命' : `护盾 ${p.maxHp} HP`}`);
  }

  setQuality(q) {
    this.quality = q === 'performance' ? 'performance' : 'cinematic';
    this.session.quality = this.quality;
    this.scene.setQuality(this.quality);
    this._syncHostPanel();
    this._persist();
    this.showToast(this.quality === 'performance' ? '已切换至大屏极速流畅模式' : '已切换至电影高画质模式');
  }

  triggerImmediateEncounter(extremeOnly = false) {
    if (this.stage !== 'flight') return;
    this.audio.playClick();
    this.scene.triggerManualEncounter({ extremeOnly });
  }

  _handleTelemetryFrame({
    dt,
    flightStats,
    hazardReport,
    corridorBoostLabel,
    encounterReport,
    landingStatus,
    spaceTimeFolded,
    encounterLogs,
    waypoints,
    activeFlight,
  }) {
    this.lastLandingStatus = landingStatus || null;
    if (activeFlight && this.stage === 'flight') {
      this.lastSpeedKmS = flightStats.speed * 18.5;

      // Einstein Finite-Unbounded Space-Time Curvature Fold feedback!
      if (spaceTimeFolded) {
        this.audio.playSpaceTimeFold();
        this.hud.triggerScreenFlash('cyan');
        this.hud.pushEventLog('success', '✦ 触发爱因斯坦时空曲率折跃！已从有限无界宇宙彼端折返核心星海！');
        this.hud.triggerSlingshotBanner('✦ 爱因斯坦时空曲率折跃', '有限无界闭合宇宙 · 已平滑折返另一端星海！');
      }

      // Conditional Planetary Landing lock-on ticks & automatic touchdown!
      if (this._dockTickCooldown > 0) this._dockTickCooldown = Math.max(0, this._dockTickCooldown - dt);
      if (landingStatus?.active && landingStatus.speedSafe) {
        if (landingStatus.triggeredTouchdown) {
          this._beginPlanetaryLanding(landingStatus.sys, landingStatus.site);
          return;
        }
        if (landingStatus.progress > 0.06 && this._dockTickCooldown <= 0) {
          this.audio.playDockingTick(landingStatus.progress);
          this._dockTickCooldown = 0.36;
        }
      }
      // Consume real-time 3A encounter radar logs & audio pings
      if (encounterLogs && encounterLogs.length > 0) {
        for (const item of encounterLogs) {
          this.hud.pushEventLog(item.kind, item.text);
          if (item.sound === 'radar') this.audio.playRadarPing();
          else if (item.sound === 'flare') this.audio.playSolarFlareSiren();
          else if (item.sound === 'extreme') this.audio.playExtremeCrisisAlarm();
          else if (item.sound === 'success') this.audio.playEventSuccess();
        }
      }

      if (encounterReport) {
        if (encounterReport.healAmount > 0) {
          this.gameState.healHull(encounterReport.healAmount);
          this.hud.triggerScreenFlash('cyan');
        }
        if (encounterReport.encounterCleared) {
          this.gameState.recordEncounterCleared();
        }
        if (encounterReport.triggerBoost && encounterReport.boostTitle) {
          this.hud.triggerSlingshotBanner(encounterReport.boostTitle, encounterReport.boostSub);
        }
      }

      const stepEvents = this.gameState.step(dt, flightStats, hazardReport);

      // Scheme B: Deflected by sealed unknown megastructure when attempting early rush!
      if (hazardReport?.sealedBlocked) {
        this.audio.playSealedBounce();
        this.hud.triggerScreenFlash('crimson');
        this.hud.pushEventLog('alert', `🔒 未知封印巨构无法开启！${hazardReport.sealedReasonSub}`);
        this.showToast(`🔒 巨构已锁闭 · ${hazardReport.sealedReasonSub}`);
      }

      // Scheme B Climax: Passing through the Helix Eye ("Eye of God") with both keys unveils the TRUE Final Stage!
      if (hazardReport?.helixCalibrationTriggered && this.gameState.markHelixCalibrated()) {
        this.scene.setQuestState(this.gameState);
        this.hud.updateKeysDisplay(this.gameState);
        this.scene.flight.triggerSlingshotBoost();
        this.audio.playWormholeRevealFanfare();
        this.hud.triggerScreenFlash('gold');
        this.hud.triggerSlingshotBanner(
          '✦ 上帝之眼时空校准完成 · 最终关卡正式揭晓！',
          '最终目标已解封：前往【香农虫洞星门 · OMEGA GATE】穿越终点通关！',
          5.8
        );
        this.hud.pushEventLog(
          'success',
          '🌀 最终关卡坐标已解封！请沿金色主线航标冲入【香农虫洞星门 · OMEGA GATE】！'
        );
        this.showToast('🌀 最终关卡正式揭晓：香农虫洞星门已解封！快沿金色航标冲向终点！');
      }

      // Drive Uranus -224°C screen frost & Binary Hypergiant +1200°C fiery thermal shimmer!
      this.scene?.setThermalFX(stepEvents.frostLevel || 0, stepEvents.heatLevel || 0);

      if (stepEvents.victoryTriggered) {
        this._triggerVictory();
        return;
      }

      if (stepEvents.discoveredBody) {
        const d = stepEvents.discoveredBody;
        this.audio.playDiscoveryChime();
        this.showToast(`✦ 抵达新星域：${d.name}（${d.count}/${d.total}）· ${d.subtitle}`);
        this.hud.pushEventLog('success', `✦ 星图更新：已抵近 ${d.name} (${d.count}/${d.total})`);
      }

      if (corridorBoostLabel) {
        this.audio.playSlingshotBoost();
        this.hud.triggerScreenFlash('cyan');
        this.hud.triggerSlingshotBanner(`✦ 穿越 ${corridorBoostLabel}`, '星际洋流注入推力，航速突破极限！');
      } else if (stepEvents.slingshotTriggered) {
        this.audio.playSlingshotBoost();
        this.hud.triggerSlingshotBanner();
      }

      if (stepEvents.aegisTriggered) {
        this.audio.playAegisSave();
        this.hud.triggerScreenFlash('cyan');
        this.hud.pulseHullHit();
        this.scene.triggerShieldHitFX(false, hazardReport?.collisionHit?.knockback || null);
        this.hud.pushEventLog('success', '🛡 应急量子偏转护盾触发！硬扛一次致命冲击，惊险救回一命！');
        this.showToast('🛡 量子偏转护盾替你挡下致命一击！可再次着陆固态星球重新充能');
      } else if (stepEvents.hitTriggered && !stepEvents.gameOverTriggered) {
        this.audio.playHullHit(stepEvents.damageTaken > 65);
        this.hud.triggerScreenFlash('crimson');
        this.hud.pulseHullHit();
        this.scene.triggerShieldHitFX(
          stepEvents.damageTaken > 65,
          hazardReport?.collisionHit?.knockback || null
        );
      }

      if (stepEvents.gameOverTriggered) {
        this._triggerGameOver();
        return;
      }

      this.hud.updateTelemetry({
        dt,
        gameState: this.gameState,
        flightStats,
        hazardReport,
        stepEvents,
        landingStatus,
        waypoints,
      });

      const speedNorm = flightStats.speed / 120;
      const critDanger = hazardReport?.inCriticalZone ? Math.max(0.35, hazardReport.hazardDepth || 0.5) : 0;
      this.audio.updateFlightAudio(
        speedNorm,
        flightStats.warpFactor,
        critDanger,
        hazardReport?.windIntensity || 0,
        true
      );
    } else {
      this.audio.updateFlightAudio(0, 0, 0, 0, false);
    }
  }

  _beginPlanetaryLanding(sys, site) {
    if (!sys || !site || this.stage !== 'flight') return;
    this.stage = 'landing';
    this.lastLandingStatus = null;
    this.hud.setHudVisible(false);
    this.audio.updateFlightAudio(0, 0, 0, 0, false);
    this.audio.playLandingTouchdown();
    const captainName = this.gameState.captain ? this.gameState.captain.name : '自由试飞员';

    this.scene.playLandingSequence(sys, site, captainName, () => {
      if (this.stage !== 'landing') return;
      this.stage = 'landed';
      const reward = this.gameState.recordPlanetLanding(site);
      this._lastDockedSite = site;
      this._lastDockedReward = reward;
      this.hud.triggerScreenFlash(site.isEasterEgg ? 'gold' : 'cyan');
      this.hud.showDockedPanel(site, captainName, reward, this.gameState);
      this.hud.pushEventLog(
        'success',
        `🚩 成功登陆 ${site.siteName}！${reward.grantedAegis ? '真实模式获赠 1 层量子偏转护盾！' : '护盾已满额修复！'}`
      );
      if (site.isEasterEgg) {
        this.showToast('🏆 发现反方向深空隐藏彩蛋：旅行者 1 号黄金唱片纪念碑！');
      }
    });
  }

  _enterMarsSurfaceEva() {
    if (this.stage !== 'landed') return;
    this.audio.playClick();
    this.stage = 'mars-eva';
    this.hud.hideDockedPanel();
    this.scene.setRenderPaused(true);
    const captainName = this.gameState.captain ? this.gameState.captain.name : '自由试飞员';
    this.marsEva.open({
      captainName,
      alreadyHasKey: this.gameState.hasSingularityKey('ares'),
    });
  }

  _warpNearMarsDemo() {
    this.audio.playClick();
    this.hud.hideOverlays();
    this.stage = 'flight';
    this.hud.setHudVisible(true);
    this.scene.setRenderPaused(false);
    this.scene.warpNearMarsApproach();
    this.showToast('🔴 已跃迁至火星前哨着陆走廊 · 按 L 或保持低速即可登星体验第一视角火星！');
  }

  _enterAlienArcadeFight() {
    if (this.stage !== 'landed') return;
    this.audio.playClick();
    this.stage = 'arcade-fight';
    this.hud.hideDockedPanel();
    this.scene.setRenderPaused(true);
    const captainName = this.gameState.captain ? this.gameState.captain.name : '自由试飞员';
    this.alienFight.open({
      captainName,
      alreadyHasKey: this.gameState.hasSingularityKey('nova'),
    });
  }

  _warpNearSupernovaDemo() {
    this.audio.playClick();
    this.hud.hideOverlays();
    this.stage = 'flight';
    this.hud.setHudVisible(true);
    this.scene.setRenderPaused(false);
    this.scene.warpNearSupernovaApproach();
    this.showToast('⚔ 已跃迁至超新星外星要塞 · 飞近即自动泊岸迎战外星领主！');
  }

  _warpNearHelixDemo() {
    this.audio.playClick();
    this.hud.hideOverlays();
    this.stage = 'flight';
    this.hud.setHudVisible(true);
    this.scene.setRenderPaused(false);
    this.scene.warpNearHelixEyeApproach();
    this.showToast(
      this.gameState.allKeysCollected
        ? '👁 已跃迁至【上帝之眼】前！直穿瞳孔即可校准并揭晓最终关卡！'
        : '👁 已跃迁至【上帝之眼】前（需先集齐 2 枚密钥后再穿越方可触发校准）'
    );
  }

  _liftoffFromPlanet() {
    if (this.stage !== 'landed') return;
    this.hud.hideDockedPanel();
    this.audio.playLiftoff();
    this.hud.triggerScreenFlash('cyan');
    this.scene.launchFromLandedPlanet(() => {
      this.stage = 'flight';
      this.hud.setHudVisible(true);
      this.hud.triggerSlingshotBanner('🚀 点火升空 · ORBITAL LIFTOFF', '反推跃离星球引力井，重返无尽星海！');
    });
  }

  _triggerVictory() {
    this.stage = 'victory';
    this.scene.setFlightPaused(true);
    this.hud.setHudVisible(false);
    this.hud.triggerScreenFlash('gold');
    this.audio.updateFlightAudio(0, 0, 0, 0, false);
    this.audio.playVictoryFanfare();
    this.hud.showVictory(this.gameState);
  }

  continueAfterVictory() {
    this.hud.hideOverlays();
    this.stage = 'flight';
    this.hud.setHudVisible(true);
    // Gently clear the wormhole sphere so the ship exits cleanly into continued free exploration
    this.scene.flight.position.z -= 120;
    this.scene.setFlightPaused(false);
    this.showToast('已穿越香农虫洞 · 继续自由探索无尽星海 ✦');
  }

  _triggerGameOver() {
    this.stage = 'gameover';
    this.hud.setHudVisible(false);
    this.hud.triggerScreenFlash('crimson');
    this.audio.updateFlightAudio(0, 0, 0, 0, false);
    this.audio.playGameOverBreach();
    this.scene.playHullBreachSequence();

    // Slight dramatic beat so the hull disintegration shockwave shines before Game Over telemetry appears
    setTimeout(() => {
      if (this.stage === 'gameover') {
        this.hud.showGameOver(this.gameState);
      }
    }, 680);
  }

  respawnCurrentCaptain() {
    this.audio.playClick();
    this.hud.hideOverlays();
    this.hud.clearEventLog();
    this.stage = 'flight';
    this.gameState.resetRun();
    this.scene.setQuestState(this.gameState);
    this.hud.updateKeysDisplay(this.gameState);
    this.scene.setRenderPaused(false);
    this.scene.resetShipForNewRun();
    this._hideFinaleSubtitle();
    this.hud.setHudVisible(true);
    this.topHud.classList.remove('is-dimmed', 'is-shannon-minimal');
    this.showToast(
      this.gameState.captain
        ? `舰长 ${this.gameState.captain.name} 重新出航 · 护盾已满载 ✦`
        : '星舰已复位至木星初始航线 ✦'
    );
  }

  _pickNextMember() {
    const unlit = this.roster.filter((m) => !this.litIdSet.has(m.id));
    const pool = unlit.length > 0 ? unlit : this.roster;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * Independent Captain Summon — callable at ANY moment during flight or right from Game Over!
   */
  summonNextCaptain(resetPositionFirst = false) {
    if (this.stage === 'cutscene' || this.stage === 'finale-cutscene') return;
    if (this.roster.length === 0) {
      this.showToast('名单为空，请先按 Shift + H 添加班级成员');
      return;
    }

    this.hostUI.close();
    this.hud.hideOverlays();
    this._hideFinaleSubtitle();
    this.hud.setHudVisible(false);

    // If summoning from Game Over, Landed state, or SHANNON finale, cleanly repair & reposition ship to scenic spawn first!
    if (resetPositionFirst || this.stage === 'gameover' || this.stage === 'landed' || this.scene.isShannonMode) {
      this.scene.resetShipForNewRun();
    }

    const member = this._pickNextMember();
    if (this.litIdSet.size >= this.roster.length) {
      this.showToast('全班星饰已全部点亮！本轮开启返场自由接力 ✦');
    }

    this.stage = 'cutscene';
    this.topHud.classList.add('is-dimmed');
    this.btnSkipCutscene.classList.remove('hidden');

    this.audio.playClick();
    this.audio.playWarpLaunch();

    this.scene.playPersonWarpCutscene('wealth', {
      onTell: (tier) => this.audio.playRarityTell(tier),
      onImpact: (tier) => {
        this.audio.playImpactReveal(tier);
        this.hud.triggerScreenFlash('gold');
        this.litIdSet.add(member.id);
        this.scene.illuminateMember(member.id, true);
        this.gameState.setCaptain(member);
        this.gameState.resetRun();
        this.scene.setQuestState(this.gameState);
        this.hud.updateCaptainDisplay(member);
        this.hud.updateKeysDisplay(this.gameState);
        this._updateCounts();
        this._persist();
      },
      onComplete: () => {
        this.btnSkipCutscene.classList.add('hidden');
        this.topHud.classList.remove('is-dimmed');
        this.stage = 'captain-reveal';
        this.hud.showCaptainReveal(member, this.gameState.difficultyId);
      },
    });
  }

  resumeFlightAfterCaptainReveal() {
    this.hud.hideOverlays();
    this.stage = 'flight';
    this.hud.setHudVisible(true);
    this.scene.resumeFlightFromCutscene();
    if (this.gameState.captain) {
      this.showToast(`舰长 ${this.gameState.captain.name} 已接管星舰 · 祝航行顺利 ✦`);
    }
  }

  toggleMouseFollow() {
    this.mouseFollowEnabled = !this.mouseFollowEnabled;
    this.scene.flight.setMouseFollowMode(this.mouseFollowEnabled);
    this.btnMouseFollow?.classList.toggle('active', this.mouseFollowEnabled);
    this.audio.playClick();
    this.showToast(
      this.mouseFollowEnabled
        ? '🖱 单手鼠标引导已开启 · 指哪飞哪（左键曲速 · 右键悬停）'
        : '🖱 已切回默认拖拽鼠控（左键拖动转向 · 右键曲速 · WASD 随时接管）'
    );
  }

  async captureSpaceSnapshot(pureWallpaper = false) {
    this.audio.playCameraShutter();
    this.hud.triggerScreenFlash('cyan');

    requestAnimationFrame(async () => {
      try {
        const rawDataUrl = this.scene.captureSnapshotDataURL();
        const fileName = await exportSpaceSnapshotPNG({
          rawDataUrl,
          classTitle: this.classTitleDisplay.textContent,
          captainName: this.gameState.captain ? this.gameState.captain.name : '自由试飞员',
          difficultyLabel: this.gameState.preset.label,
          nearestLandmark: this.scene.getNearestLandmarkName(),
          speedKmS: this.lastSpeedKmS,
          worldsCount: this.gameState.visitedBodies.size,
          totalWorlds: this.gameState.totalWorlds,
          isShannonFinale: this.stage === 'shannon' || this.scene.isShannonMode,
          pureWallpaper,
        });
        this.showToast(`📸 已保存${pureWallpaper ? '纯享壁纸原画' : '16:9 太空纪念大片'}：${fileName}`);
      } catch {
        this.showToast('拍照导出失败，请稍后重试');
      }
    });
  }

  _bindControls() {
    this.btnWishPerson.addEventListener('click', () => {
      this.summonNextCaptain(this.stage === 'gameover' || this.stage === 'victory');
    });

    this.btnMouseFollow?.addEventListener('click', () => this.toggleMouseFollow());
    this.btnSnapshot?.addEventListener('click', () => this.captureSpaceSnapshot(false));

    this.diffButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.setDifficulty(btn.dataset.diff));
    });

    this.btnSkipCutscene.addEventListener('click', () => this.scene.skipCutscene());

    this.btnToggleLabels.addEventListener('click', () => {
      this.audio.playClick();
      this.showStarLabels = !this.showStarLabels;
      this.btnToggleLabels.classList.toggle('active', this.showStarLabels);
      if (!this.showStarLabels) {
        this.starLabelsLayer.innerHTML = '';
      } else if (this.litIdSet.size === 0) {
        this.showToast('星名显示已开启 · 抽中点亮后将在树上浮现同学姓名');
      }
    });

    this.btnAudio.addEventListener('click', () => {
      const nextMuted = !this.audio.muted;
      this.audio.setMuted(nextMuted);
      this.iconAudioOn.classList.toggle('hidden', nextMuted);
      this.iconAudioOff.classList.toggle('hidden', !nextMuted);
      if (!nextMuted) this.audio.playClick();
      this.showToast(nextMuted ? '音效已静音' : '星穹声效已开启');
    });

    this.btnFullscreen.addEventListener('click', () => {
      this.audio.playClick();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    this.btnHostPanel.addEventListener('click', () => {
      this.audio.playClick();
      this._syncHostPanel();
      this.hostUI.toggle();
    });

    window.addEventListener('keydown', (e) => {
      if (this.stage === 'mars-eva' || this.stage === 'arcade-fight') return;
      if (this.hostUI.isRecordingHotkey()) return;

      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') this.hostUI.close();
        return;
      }

      if (e.shiftKey && !e.ctrlKey && !e.altKey && e.code === 'KeyH') {
        e.preventDefault();
        this._syncHostPanel();
        this.hostUI.toggle();
        return;
      }

      if (e.key === 'Escape') {
        if (this.hostUI.isOpen()) {
          this.hostUI.close();
        } else if (this.stage === 'cutscene') {
          this.scene.skipCutscene();
        } else if (this.stage === 'captain-reveal') {
          this.resumeFlightAfterCaptainReveal();
        }
        return;
      }

      if (this.hostUI.isOpen()) return;

      // Grand Finale Hotkey (default Shift + F)
      if (matchesHotkey(e, this.finaleHotkey)) {
        e.preventDefault();
        this.triggerFinaleCelebration();
        return;
      }

      // When landed on a solid planet, pressing W / ArrowUp / Space / Shift immediately ignites liftoff!
      if (
        this.stage === 'landed' &&
        (e.code === 'KeyW' ||
          e.code === 'ArrowUp' ||
          e.code === 'Space' ||
          e.code === 'ShiftLeft' ||
          e.code === 'ShiftRight')
      ) {
        e.preventDefault();
        this._liftoffFromPlanet();
        return;
      }

      const noMods = !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey;
      if (!noMods) return;

      if (e.code === 'KeyG') {
        e.preventDefault();
        if (
          this.stage === 'flight' ||
          this.stage === 'landed' ||
          this.stage === 'gameover' ||
          this.stage === 'victory' ||
          this.stage === 'captain-reveal'
        ) {
          this.summonNextCaptain(this.stage === 'gameover' || this.stage === 'victory' || this.stage === 'landed');
        }
      } else if (e.code === 'KeyL') {
        if (this.stage === 'flight' && this.lastLandingStatus?.active) {
          e.preventDefault();
          if (this.lastLandingStatus.speedSafe) {
            this._beginPlanetaryLanding(this.lastLandingStatus.sys, this.lastLandingStatus.site);
          } else {
            this.showToast(`当前航速过快！请先按住 SPACE 刹车降速至 ${this.lastLandingStatus.safeSpeedKmS} km/s 以下再着陆`);
          }
        }
      } else if (e.code === 'Enter') {
        if (this.stage === 'landed' && this._lastDockedSite?.siteId === 'mars_outpost') {
          e.preventDefault();
          this._enterMarsSurfaceEva();
        } else if (this.stage === 'landed' && this._lastDockedSite?.siteId === 'supernova_remnant') {
          e.preventDefault();
          this._enterAlienArcadeFight();
        } else if (this.stage === 'captain-reveal') {
          e.preventDefault();
          this.resumeFlightAfterCaptainReveal();
        } else if (this.stage === 'gameover') {
          e.preventDefault();
          this.summonNextCaptain(true);
        } else if (this.stage === 'cutscene') {
          e.preventDefault();
          this.scene.skipCutscene();
        }
      } else if (e.code === 'KeyR') {
        if (this.stage === 'flight' || this.stage === 'landed' || this.stage === 'gameover') {
          e.preventDefault();
          this.respawnCurrentCaptain();
        }
      } else if (e.code === 'KeyT') {
        if (this.stage === 'flight') {
          e.preventDefault();
          this.triggerImmediateEncounter(false);
        }
      } else if (e.code === 'KeyX') {
        if (this.stage === 'flight') {
          e.preventDefault();
          this.triggerImmediateEncounter(true);
        }
      } else if (e.code === 'KeyV') {
        if (this.stage === 'flight') {
          e.preventDefault();
          this.toggleMouseFollow();
        }
      } else if (e.code === 'KeyP') {
        e.preventDefault();
        this.captureSpaceSnapshot(false);
      } else if (e.code === 'KeyM') {
        this.btnAudio.click();
      } else if (e.code === 'KeyN') {
        this.btnToggleLabels.click();
      } else if (e.code === 'KeyF') {
        this.btnFullscreen.click();
      }
    });
  }

  _updateCounts() {
    this.litCountEl.textContent = String(this.litIdSet.size);
    this.totalCountEl.textContent = String(this.roster.length);
  }

  _persist() {
    this.session.litIds = [...this.litIdSet];
    this.session.finaleHotkey = this.finaleHotkey;
    this.session.difficulty = this.gameState.difficultyId;
    this.session.quality = this.quality;
    saveSessionState(this.session);
  }

  _showFinaleSubtitle(actNumber) {
    if (!this.finaleSubLayer) return;
    const copy = {
      1: {
        kicker: 'ACT I · AWAKENING OF 42 STARS',
        line: '「穿越千万光年，此刻全班星辰为你同时点亮」',
      },
      2: {
        kicker: 'ACT II · COMET OF 2027',
        line: '「双子彗星划破夜空，愿我们在星海彼岸永远重逢」',
      },
      3: {
        kicker: 'SHANNON · CLASS OF 2027',
        line: '「致 2027 · 跨越星海，终会重逢」',
      },
    }[actNumber];
    if (!copy) return;

    this.finaleSubLayer.classList.remove('hidden', 'is-visible');
    this.finaleSubLayer.classList.add('is-fading');
    clearTimeout(this._subSwitchTimer);
    this._subSwitchTimer = setTimeout(() => {
      if (this.stage !== 'finale-cutscene' && this.stage !== 'shannon') return;
      this.finaleSubKicker.textContent = copy.kicker;
      this.finaleSubLine.textContent = copy.line;
      this.finaleSubLayer.classList.remove('is-fading');
      this.finaleSubLayer.classList.add('is-visible');
    }, 140);
  }

  _hideFinaleSubtitle() {
    clearTimeout(this._subSwitchTimer);
    if (!this.finaleSubLayer) return;
    this.finaleSubLayer.classList.remove('is-visible', 'is-fading');
    this.finaleSubLayer.classList.add('hidden');
  }

  /**
   * MAKOTO SHINKAI STARLIGHT ANIME GRAND FINALE:
   * Spiral golden ribbons -> Twin Split Comet & Watercolor Aurora -> Crystal-clear 3D "SHANNON"!
   */
  triggerFinaleCelebration() {
    if (this.stage === 'finale-cutscene') return;

    this.hud.hideOverlays();
    this.hud.setHudVisible(false);
    this._hideFinaleSubtitle();
    this.hostUI.close();
    this.toastBar.classList.remove('visible');
    clearTimeout(this.toastTimer);

    this.stage = 'finale-cutscene';
    this.btnSkipCutscene.classList.add('hidden');
    this.topHud.classList.add('is-dimmed');
    this.topHud.classList.remove('is-shannon-minimal');

    const unlitIds = this.roster.filter((m) => !this.litIdSet.has(m.id)).map((m) => m.id);
    this.audio.playWarpLaunch();

    this.scene.playShannonFinale(unlitIds, {
      onAwakenStart: () => this.audio.playFinaleAwaken(),
      onActSubtitle: (actNum) => this._showFinaleSubtitle(actNum),
      onStarLit: (id) => {
        this.litIdSet.add(id);
        this._updateCounts();
        this._persist();
      },
      onCometSplit: () => this.audio.playFinaleCometSplit(),
      onShannonFormed: () => this.audio.playFinaleShannonChord(),
      onComplete: () => {
        this.stage = 'shannon';
        this.topHud.classList.remove('is-dimmed');
        this.topHud.classList.add('is-shannon-minimal');
        this.hostUI.setShannonMode(true);
      },
    });
  }

  morphBackToTree(onAfter) {
    if (this.stage === 'finale-cutscene') return;
    this.hostUI.close();
    this._hideFinaleSubtitle();
    this.stage = 'cutscene';
    this.topHud.classList.remove('is-shannon-minimal', 'is-dimmed');

    this.scene.morphBackToTree(() => {
      this.stage = 'flight';
      this.hud.setHudVisible(true);
      this.hostUI.setShannonMode(false);
      if (onAfter) onAfter();
    });
  }

  showToast(message) {
    this.toastBar.textContent = message;
    this.toastBar.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastBar.classList.remove('visible');
    }, 3200);
  }

  _startStarLabelLoop() {
    const tick = () => {
      requestAnimationFrame(tick);
      if (!this.showStarLabels || (this.stage !== 'flight' && this.stage !== 'shannon')) {
        if (this.starLabelsLayer.childElementCount > 0) {
          this.starLabelsLayer.innerHTML = '';
        }
        return;
      }
      const projected = this.scene.getProjectedLitNodes();
      this.starLabelsLayer.innerHTML = projected
        .map(
          (p) =>
            `<div class="star-tag" style="transform: translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)">✦ ${p.name}</div>`
        )
        .join('');
    };
    tick();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__astralApp = new AstralExpeditionApp();
});

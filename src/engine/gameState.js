/**
 * Starship Expedition Difficulty, Hull Integrity (HP), Multi-Planet Environmental Hazards,
 * Discovery Progression & Game Over State Machine (Batch 2).
 */
export const DIFFICULTY_PRESETS = {
  easy: {
    id: 'easy',
    label: '简单模式',
    shortLabel: '简单',
    en: 'EXPLORER · HEAVY SHIELD',
    desc: '超厚护盾 (500 HP)，容错率极高，适合轻松漫游与欣赏太阳系奇观',
    maxHp: 500,
    damageScale: 0.65,
    oneHitKill: false,
    badgeColor: '#56f0c8',
  },
  hard: {
    id: 'hard',
    label: '困难模式',
    shortLabel: '困难',
    en: 'COMMANDER · THIN HULL',
    desc: '薄护盾 (150 HP)，高危损伤，仅容许 1~2 次失误',
    maxHp: 150,
    damageScale: 1.2,
    oneHitKill: false,
    badgeColor: '#ffbf5e',
  },
  realistic: {
    id: 'realistic',
    label: '真实模式',
    shortLabel: '真实',
    en: 'REALISM · ONE-HIT LETHAL',
    desc: '硬核宇宙铁人：致命撞击一击即毁，坠入行星致命险区未在极短窗口内挣脱即解体（班会接力推荐）',
    maxHp: 100,
    damageScale: 1.0,
    oneHitKill: true,
    badgeColor: '#ff4d6a',
  },
};

export class ExpeditionGameState {
  constructor(initialDifficulty = 'realistic') {
    this.difficultyId = DIFFICULTY_PRESETS[initialDifficulty] ? initialDifficulty : 'realistic';
    this.captain = null;
    this.totalWorlds = 16; // Earth + Mars + 4 Outer Solar Giants + 9 Deep-Space Wonders + Voyager Easter Egg!
    this.resetRun();
  }

  get preset() {
    return DIFFICULTY_PRESETS[this.difficultyId];
  }

  setDifficulty(diffId) {
    if (!DIFFICULTY_PRESETS[diffId]) return;
    this.difficultyId = diffId;
    if (this.isAlive) {
      this.maxHp = this.preset.maxHp;
      this.hp = this.maxHp;
      this.criticalExposureSec = 0;
    }
  }

  setCaptain(member) {
    this.captain = member;
  }

  resetRun() {
    this.maxHp = this.preset.maxHp;
    this.hp = this.maxHp;
    this.isAlive = true;
    this.deathCause = '';
    this.criticalExposureSec = 0;
    this.hitCooldown = 0;

    // Hull thermal state (20°C nominal -> -224°C near Uranus!)
    this.hullTempC = 20;

    // Telemetry & planetary exploration stats
    this.survivalTime = 0;
    this.maxSpeedKmS = 0;
    this.closestAltitudeKm = Infinity;
    this.distanceTraveledKm = 0;
    this.slingshotCount = 0;
    this.encountersCleared = 0;
    this.aegisShields = 0; // Realism-mode one-time life-saving Quantum Deflector earned via Planetary Landing!
    this.landedWorlds = new Set();
    this.visitedBodies = new Set();
    this._wasInSlingshot = false;

    // Singularity Key Quest Progression (Stage 2 Mars Ares Key + Stage 3 Supernova Nova Key + Stage 4 Helix Eye)
    this.singularityKeys = {
      ares: false, // Key #1: Mars First-Person Quantum Resonance
      nova: false, // Key #2: Supernova Remnant Alien Arcade Battle
    };
    this.helixCalibrated = false;
  }

  claimSingularityKey(keyId) {
    if (!this.singularityKeys || !(keyId in this.singularityKeys)) return false;
    const isNew = !this.singularityKeys[keyId];
    this.singularityKeys[keyId] = true;
    return isNew;
  }

  hasSingularityKey(keyId) {
    return !!this.singularityKeys?.[keyId];
  }

  get singularityKeyCount() {
    if (!this.singularityKeys) return 0;
    return (this.singularityKeys.ares ? 1 : 0) + (this.singularityKeys.nova ? 1 : 0);
  }

  get allKeysCollected() {
    return this.singularityKeyCount >= 2;
  }

  get wormholeUnlocked() {
    return this.allKeysCollected && !!this.helixCalibrated;
  }

  markHelixCalibrated() {
    if (!this.allKeysCollected || this.helixCalibrated) return false;
    this.helixCalibrated = true;
    return true;
  }

  recordPlanetLanding(site) {
    const isFirstTime = !this.landedWorlds.has(site.siteId);
    this.landedWorlds.add(site.siteId);
    this.visitedBodies.add(site.siteId);
    this.hullTempC = 20;
    this.criticalExposureSec = 0;
    this.hp = this.maxHp;

    if (this.preset.oneHitKill) {
      const gainedNewAegis = this.aegisShields < 1;
      this.aegisShields = 1;
      return { isFirstTime, grantedAegis: true, gainedNewAegis, healedFull: true };
    }
    return { isFirstTime, grantedAegis: false, gainedNewAegis: false, healedFull: true };
  }

  healHull(amount) {
    if (!this.isAlive || amount <= 0) return;
    if (this.preset.oneHitKill) {
      this.hp = this.maxHp;
      this.criticalExposureSec = 0;
      return;
    }
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  recordEncounterCleared() {
    this.encountersCleared += 1;
  }

  computeVictoryRank() {
    let score = 0;
    if (this.difficultyId === 'realistic') score += 50;
    else if (this.difficultyId === 'hard') score += 30;
    else score += 15;

    score += this.visitedBodies.size * 7;
    score += this.landedWorlds.size * 14;
    score += this.encountersCleared * 12;
    if (this.slingshotCount > 0) score += 8;

    if (score >= 82) return { grade: 'SSS', title: '星海传奇领航员 · COSMIC LEGEND' };
    if (score >= 62) return { grade: 'SS', title: '深空先驱指挥官 · FRONTIER VANGUARD' };
    if (score >= 42) return { grade: 'S', title: '星穹王牌舰长 · ASTRAL ACE' };
    return { grade: 'A', title: '无畏远征开拓者 · STAR VOYAGER' };
  }

  /**
   * Processes one frame of telemetry, multi-planet hazards (Roche, Ring Ice, Cryo Freeze, Supersonic Storm),
   * and planetary discovery events!
   */
  step(dt, flightStats, hazardReport) {
    const events = {
      hitTriggered: false,
      aegisTriggered: false,
      slingshotTriggered: false,
      gameOverTriggered: false,
      victoryTriggered: false,
      discoveredBody: null, // { id, name, subtitle }
      damageTaken: 0,
      criticalRatio: 0,
      criticalSecondsLeft: null,
      criticalLabel: '',
      frostLevel: 0, // 0..1 visual screen frost driven by Uranus -224°C
      heatLevel: 0, // 0..1 visual thermal glare driven by Binary Hypergiant +1200°C
    };

    if (!this.isAlive) return events;

    this.survivalTime += dt;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);

    const speedKmS = flightStats.speed * 18.5;
    this.maxSpeedKmS = Math.max(this.maxSpeedKmS, speedKmS);
    this.distanceTraveledKm += flightStats.stepDistance * 120;

    // Dual Thermal Simulation: Uranus chills down to -224°C; Binary Hypergiant scorches up to +1200°C!
    const ambientCryo = hazardReport?.cryoIntensity || 0;
    const ambientHeat = hazardReport?.heatIntensity || 0;

    if (ambientHeat > 0.02) {
      const targetTemp = 20 + ambientHeat * 1180;
      this.hullTempC += (targetTemp - this.hullTempC) * Math.min(1, dt * 1.15);
    } else if (ambientCryo > 0.02) {
      const targetTemp = 20 - ambientCryo * 244;
      const coolRate = flightStats.isWarping ? 0.35 : 0.85;
      this.hullTempC += (targetTemp - this.hullTempC) * Math.min(1, dt * coolRate);
      if (flightStats.isWarping) {
        this.hullTempC = Math.min(20, this.hullTempC + 68 * dt);
      }
    } else {
      const relaxRate = hazardReport?.sanctuaryHealRate > 0 ? 2.6 : flightStats.isWarping ? 2.2 : 1.1;
      this.hullTempC += (20 - this.hullTempC) * Math.min(1, dt * relaxRate);
    }

    // Pillars Nebula Sanctuary gentle shield regeneration (Easy & Hard)
    if (hazardReport?.sanctuaryHealRate > 0 && !this.preset.oneHitKill) {
      this.hp = Math.min(this.maxHp, this.hp + hazardReport.sanctuaryHealRate * dt);
    }

    events.frostLevel = Math.max(0, Math.min(1, (-25 - this.hullTempC) / 190));
    events.heatLevel = Math.max(0, Math.min(1, (this.hullTempC - 180) / 920));

    if (hazardReport) {
      const altKm = hazardReport.altitude * 420;
      if (altKm < this.closestAltitudeKm) {
        this.closestAltitudeKm = altKm;
      }

      if (hazardReport.discoveryEligible && !this.visitedBodies.has(hazardReport.bodyId)) {
        this.visitedBodies.add(hazardReport.bodyId);
        events.discoveredBody = {
          id: hazardReport.bodyId,
          name: hazardReport.bodyName,
          subtitle: hazardReport.bodySubtitle || '',
          count: this.visitedBodies.size,
          total: this.totalWorlds,
        };
      }

      // Crossing the Omega Wormhole Gate alive triggers Expedition Victory!
      if (hazardReport.victoryTriggered) {
        events.victoryTriggered = true;
        return events;
      }

      // Slingshot boost detection
      if (hazardReport.inSlingshotZone && !this._wasInSlingshot) {
        this.slingshotCount += 1;
        events.slingshotTriggered = true;
      }
      this._wasInSlingshot = !!hazardReport.inSlingshotZone;

      // 1) Instant fatal boundary (e.g. cloud-top atmospheric crush)
      if (hazardReport.instantFatalCause) {
        this._kill(hazardReport.instantFatalCause);
        events.hitTriggered = true;
        events.gameOverTriggered = true;
        return events;
      }

      // 2) Kinetic collision hit (asteroids, Saturn ice ring chunks, moons)
      if (hazardReport.collisionHit && this.hitCooldown <= 0) {
        const hit = hazardReport.collisionHit;
        this.hitCooldown = 0.65;
        events.hitTriggered = true;

        if (this.preset.oneHitKill && hit.fatalInRealism) {
          if (this.aegisShields > 0) {
            this.aegisShields -= 1;
            this.hitCooldown = 1.85;
            this.criticalExposureSec = 0;
            events.aegisTriggered = true;
            return events;
          }
          this._kill(hit.cause);
          events.damageTaken = this.maxHp;
          events.gameOverTriggered = true;
          return events;
        }

        const dmg = Math.round(hit.damage * this.preset.damageScale);
        this.hp = Math.max(0, this.hp - dmg);
        events.damageTaken = dmg;
        if (this.hp <= 0) {
          this._kill(hit.cause);
          events.gameOverTriggered = true;
          return events;
        }
      }

      // 3) Continuous Lethal Environmental Zones (Jupiter Roche / Uranus Deep Freeze / Neptune Supersonic Storm)
      const isDeepFreezeFatal = ambientCryo > 0.45 && this.hullTempC <= -175;
      const inCriticalZone = !!hazardReport.inCriticalZone || isDeepFreezeFatal;

      if (inCriticalZone) {
        const limitSec = hazardReport.criticalLimitSec || 2.0;
        const fatalCause =
          isDeepFreezeFatal && !hazardReport.inCriticalZone
            ? '天王星 -224℃ 极寒深度冻裂 · 星舰核心推进器彻底停摆解体'
            : hazardReport.criticalFatalCause || '深空极端环境过载 · 船体结构彻底解体';
        const critLabel =
          isDeepFreezeFatal && !hazardReport.inCriticalZone
            ? '极寒脆裂倒计时'
            : hazardReport.criticalLabel || '结构解体倒计时';

        if (this.preset.oneHitKill) {
          this.criticalExposureSec += dt;
          events.criticalRatio = Math.min(1, this.criticalExposureSec / limitSec);
          events.criticalSecondsLeft = Math.max(0, limitSec - this.criticalExposureSec);
          events.criticalLabel = critLabel;
          this.hp = Math.max(1, Math.round(this.maxHp * (1 - events.criticalRatio)));

          if (this.criticalExposureSec >= limitSec) {
            if (this.aegisShields > 0) {
              this.aegisShields -= 1;
              this.criticalExposureSec = 0;
              this.hp = this.maxHp;
              this.hitCooldown = 1.85;
              events.aegisTriggered = true;
              return events;
            }
            this._kill(fatalCause);
            events.hitTriggered = true;
            events.gameOverTriggered = true;
            return events;
          }
        } else {
          const baseDps = Math.max(hazardReport.continuousDps || 0, isDeepFreezeFatal ? 42 : 0);
          const dmg = baseDps * this.preset.damageScale * dt;
          this.hp = Math.max(0, this.hp - dmg);
          events.damageTaken += dmg;
          if (this.hp <= 0) {
            this._kill(fatalCause);
            events.hitTriggered = true;
            events.gameOverTriggered = true;
            return events;
          }
        }
      } else {
        if (this.criticalExposureSec > 0) {
          this.criticalExposureSec = Math.max(0, this.criticalExposureSec - dt * 1.5);
          if (this.preset.oneHitKill && this.isAlive) {
            this.hp = Math.min(
              this.maxHp,
              Math.round(this.maxHp * (1 - this.criticalExposureSec / 2.0))
            );
          }
        }
      }
    }

    return events;
  }

  _kill(cause) {
    this.hp = 0;
    this.isAlive = false;
    this.deathCause = cause || '未知深空灾难 · 星舰信号彻底中断';
  }
}

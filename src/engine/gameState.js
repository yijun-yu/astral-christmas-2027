/**
 * Starship Expedition Difficulty, Hull Integrity (HP), Crisis Damage & Game Over State Machine.
 *
 * Three selectable tiers:
 *  - easy      (简单模式): Thick heavy quantum shield (500 HP, reduced damage, forgiving)
 *  - hard      (困难模式): Thin tactical hull (150 HP, amplified hazard damage, low margin for error)
 *  - realistic (真实模式): One-hit lethal realism (collision = instant destruction; Roche Limit breach gives 1.8s emergency escape before total structural breakup!)
 */
export const DIFFICULTY_PRESETS = {
  easy: {
    id: 'easy',
    label: '简单模式',
    shortLabel: '简单',
    en: 'EXPLORER · HEAVY SHIELD',
    desc: '超厚护盾 (500 HP)，容错率极高，适合轻松漫游与欣赏宇宙奇观',
    maxHp: 500,
    damageScale: 0.65,
    oneHitKill: false,
    rocheFatalSec: Infinity,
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
    rocheFatalSec: Infinity,
    badgeColor: '#ffbf5e',
  },
  realistic: {
    id: 'realistic',
    label: '真实模式',
    shortLabel: '真实',
    en: 'REALISM · ONE-HIT LETHAL',
    desc: '硬核宇宙铁人：致命撞击一击即毁，坠入洛希极限 1.8 秒未挣脱即解体（班会接力推荐）',
    maxHp: 100,
    damageScale: 1.0,
    oneHitKill: true,
    rocheFatalSec: 1.8,
    badgeColor: '#ff4d6a',
  },
};

export class ExpeditionGameState {
  constructor(initialDifficulty = 'realistic') {
    this.difficultyId = DIFFICULTY_PRESETS[initialDifficulty] ? initialDifficulty : 'realistic';
    this.captain = null; // { id, name } or null (自动驾驶测试态)
    this.resetRun();
  }

  get preset() {
    return DIFFICULTY_PRESETS[this.difficultyId];
  }

  setDifficulty(diffId) {
    if (!DIFFICULTY_PRESETS[diffId]) return;
    this.difficultyId = diffId;
    // Refresh HP proportionally or full if alive
    if (this.isAlive) {
      this.maxHp = this.preset.maxHp;
      this.hp = this.maxHp;
      this.rocheExposureSec = 0;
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
    this.rocheExposureSec = 0;
    this.hitCooldown = 0;

    // Telemetry stats for the current expedition run
    this.survivalTime = 0;
    this.maxSpeedKmS = 0;
    this.closestAltitudeKm = Infinity;
    this.distanceTraveledKm = 0;
    this.slingshotCount = 0;
    this._wasInSlingshot = false;
  }

  /**
   * Processes one frame of telemetry & celestial hazard physics.
   * Returns { hitTriggered, slingshotTriggered, gameOverTriggered, damageTaken, rocheCountdownRatio }
   */
  step(dt, flightStats, hazardReport) {
    const events = {
      hitTriggered: false,
      slingshotTriggered: false,
      gameOverTriggered: false,
      damageTaken: 0,
      rocheCountdownRatio: 0, // 0..1 progress toward structural failure in Realistic mode
      rocheSecondsLeft: null,
    };

    if (!this.isAlive) return events;

    this.survivalTime += dt;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);

    // Scale world units -> immersive sci-fi km/s & km readouts
    const speedKmS = flightStats.speed * 18.5;
    this.maxSpeedKmS = Math.max(this.maxSpeedKmS, speedKmS);
    this.distanceTraveledKm += flightStats.stepDistance * 120;

    if (hazardReport) {
      const altKm = hazardReport.altitude * 420;
      if (altKm < this.closestAltitudeKm) {
        this.closestAltitudeKm = altKm;
      }

      // Slingshot trigger detection
      if (hazardReport.inSlingshotZone && !this._wasInSlingshot) {
        this.slingshotCount += 1;
        events.slingshotTriggered = true;
      }
      this._wasInSlingshot = !!hazardReport.inSlingshotZone;

      // 1) Instant catastrophic fatal boundary (e.g. Jupiter cloud-top atmospheric crush)
      if (hazardReport.instantFatalCause) {
        this._kill(hazardReport.instantFatalCause);
        events.hitTriggered = true;
        events.gameOverTriggered = true;
        return events;
      }

      // 2) Kinetic collision hit (orbital boulder / moon)
      if (hazardReport.collisionHit && this.hitCooldown <= 0) {
        const hit = hazardReport.collisionHit;
        this.hitCooldown = 0.72;
        events.hitTriggered = true;

        if (this.preset.oneHitKill && hit.fatalInRealism) {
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

      // 3) Roche Limit Tidal Shear zone
      if (hazardReport.inRocheZone) {
        if (this.preset.oneHitKill) {
          this.rocheExposureSec += dt;
          const limit = this.preset.rocheFatalSec;
          events.rocheCountdownRatio = Math.min(1, this.rocheExposureSec / limit);
          events.rocheSecondsLeft = Math.max(0, limit - this.rocheExposureSec);
          // Visually drain HP bar rapidly in sync with structural failure countdown
          this.hp = Math.max(1, Math.round(this.maxHp * (1 - events.rocheCountdownRatio)));
          if (this.rocheExposureSec >= limit) {
            this._kill('深陷木星洛希极限 · 船体被极端潮汐引力撕裂解体');
            events.hitTriggered = true;
            events.gameOverTriggered = true;
            return events;
          }
        } else {
          const dps = hazardReport.continuousDps * this.preset.damageScale;
          const dmg = dps * dt;
          this.hp = Math.max(0, this.hp - dmg);
          events.damageTaken += dmg;
          if (this.hp <= 0) {
            this._kill('木星洛希极限潮汐过载 · 能量护盾耗尽解体');
            events.hitTriggered = true;
            events.gameOverTriggered = true;
            return events;
          }
        }
      } else {
        // Recover Roche stress smoothly once escaped outside the red line
        if (this.rocheExposureSec > 0) {
          this.rocheExposureSec = Math.max(0, this.rocheExposureSec - dt * 1.6);
          if (this.preset.oneHitKill && this.isAlive) {
            this.hp = Math.min(this.maxHp, Math.round(this.maxHp * (1 - this.rocheExposureSec / this.preset.rocheFatalSec)));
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

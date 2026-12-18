/**
 * Stage 3: Classic Side-Scrolling 1v1 Arcade Fighting Mini-Game (KOF / Street Fighter Style!)
 * Mounted on Supernova Remnant SN-2027 Alien Citadel — defeat the Xeno Overlord to claim Key #2 (NOVA KEY)!
 *
 * Controls:
 *  - A / D (or Left / Right) : Move left / right (Shift to dash!)
 *  - W (or Up)               : Jump
 *  - J                       : Fast Light Punch / 3-Hit Starlight Combo
 *  - K                       : Heavy Spinning Starlight Kick
 *  - L / S (or Down)         : Quantum Energy Guard (reduces damage by 85% + builds Super Meter!)
 *  - U / Space               : SUPER ART "圣诞星穹斩 · ASTRAL NOVA SLASH" (costs 50% meter!)
 */
const ARENA_W = 1280;
const ARENA_H = 720;
const GROUND_Y = 594;
const GRAVITY = 2400;

export class AlienArcadeFighter {
  constructor({ audio, onKeyClaimed, onExitToOrbit }) {
    this.audio = audio;
    this.onKeyClaimed = onKeyClaimed;
    this.onExitToOrbit = onExitToOrbit;

    this.overlay = document.getElementById('arcade-fight-overlay');
    this.canvas = document.getElementById('arcade-fight-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;

    // Arcade HUD elements
    this.p1NameEl = document.getElementById('af-p1-name');
    this.p1HpFill = document.getElementById('af-p1-hp');
    this.p1HpTrail = document.getElementById('af-p1-hp-trail');
    this.p1SuperFill = document.getElementById('af-p1-super');
    this.p1SuperReady = document.getElementById('af-p1-super-ready');

    this.p2HpFill = document.getElementById('af-p2-hp');
    this.p2HpTrail = document.getElementById('af-p2-hp-trail');
    this.p2SuperFill = document.getElementById('af-p2-super');
    this.timerEl = document.getElementById('af-timer');
    this.bannerEl = document.getElementById('af-center-banner');
    this.comboEl = document.getElementById('af-combo-pop');

    // End-of-match modals
    this.resultModal = document.getElementById('af-result-modal');
    this.resKicker = document.getElementById('af-res-kicker');
    this.resEmblem = document.getElementById('af-res-emblem');
    this.resTitle = document.getElementById('af-res-title');
    this.resSub = document.getElementById('af-res-sub');
    this.btnResPrimary = document.getElementById('btn-af-res-primary');
    this.btnResSecondary = document.getElementById('btn-af-res-secondary');
    this.btnExitTop = document.getElementById('btn-af-exit-top');

    // Background artwork
    this.bgImg = new Image();
    this.bgImg.src = './art/supernova-arena-bg.jpg';

    this.active = false;
    this.rafId = null;
    this.lastTs = 0;

    this.captainName = '自由试飞员';
    this.alreadyHadKey = false;
    this.keyJustClaimed = false;

    this.keys = {
      left: false,
      right: false,
      up: false,
      guard: false,
    };

    this._boundKeyDown = (e) => this._onKeyDown(e);
    this._boundKeyUp = (e) => this._onKeyUp(e);

    this._bindButtons();
  }

  _bindButtons() {
    this.btnExitTop?.addEventListener('click', () => {
      this.audio?.playClick();
      this.close(false);
    });

    this.btnResPrimary?.addEventListener('click', () => {
      this.audio?.playClick();
      if (this.matchOutcome === 'win') {
        this.close(true);
      } else {
        this._resetMatch();
      }
    });

    this.btnResSecondary?.addEventListener('click', () => {
      this.audio?.playClick();
      this.close(this.matchOutcome === 'win');
    });

    // Optional on-screen arcade touch/click control pads for mouse-friendly classroom play!
    document.querySelectorAll('[data-af-action]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!this.active || this.phase !== 'fighting') return;
        const act = btn.dataset.afAction;
        if (act === 'jab') this._triggerPlayerAttack('jab');
        else if (act === 'heavy') this._triggerPlayerAttack('heavy');
        else if (act === 'super') this._triggerPlayerAttack('super');
        else if (act === 'jump') this._triggerPlayerJump();
        else if (act === 'dash') this._triggerPlayerDash();
      });
    });
  }

  open({ captainName = '自由试飞员', alreadyHasKey = false } = {}) {
    if (!this.overlay || !this.canvas) return;
    this.active = true;
    this.captainName = captainName;
    this.alreadyHadKey = !!alreadyHasKey;
    this.keyJustClaimed = false;

    if (this.p1NameEl) {
      this.p1NameEl.textContent = `P1 · 舰长 ${this.captainName}`;
    }

    this.overlay.classList.remove('hidden');
    window.addEventListener('keydown', this._boundKeyDown, true);
    window.addEventListener('keyup', this._boundKeyUp, true);

    this._resetMatch();
    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  close(claimedKeyNow = false) {
    if (!this.active) return;
    this.active = false;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this._boundKeyDown, true);
    window.removeEventListener('keyup', this._boundKeyUp, true);
    this.overlay?.classList.add('hidden');
    this.resultModal?.classList.add('hidden');
    this.onExitToOrbit?.({ claimedKeyNow: !!claimedKeyNow && this.keyJustClaimed });
  }

  _makeFighter(isPlayer) {
    return {
      isPlayer,
      x: isPlayer ? 360 : 920,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: isPlayer ? 1 : -1,
      hp: isPlayer ? 100 : 115,
      maxHp: isPlayer ? 100 : 115,
      trailHp: isPlayer ? 100 : 115,
      superMeter: isPlayer ? 25 : 0, // Player starts with 25% meter for snappy action!
      state: 'idle', // 'idle'|'walk'|'jump'|'guard'|'dash'|'jab'|'heavy'|'super'|'orb'|'slam'|'hitstun'|'ko'|'win'
      stateTimer: 0,
      stateDuration: 0,
      comboStep: 0,
      comboWindow: 0,
      hitDealt: false,
      invulnTimer: 0,
      flashTimer: 0,
      animTime: 0,
      afterimages: [],
      aiDecisionTimer: 0.45,
      aiMode: 'approach',
    };
  }

  _resetMatch() {
    this.p1 = this._makeFighter(true);
    this.p2 = this._makeFighter(false);
    this.projectiles = [];
    this.sparks = [];
    this.slashes = [];
    this.dust = [];
    this.keys = { left: false, right: false, up: false, guard: false };

    this.phase = 'intro'; // 'intro' | 'fighting' | 'ko_slowmo' | 'result'
    this.phaseTimer = 0;
    this.matchTime = 99;
    this.hitstopTimer = 0;
    this.superFreezeTimer = 0;
    this.superCutinText = '';
    this.shakeMag = 0;
    this.comboCount = 0;
    this.comboDisplayTimer = 0;
    this.matchOutcome = null;

    this.resultModal?.classList.add('hidden');
    this._showBanner('ROUND 1 · READY', 'gold');
    this.audio?.playArcadeReady?.();
    this._syncHudDOM();
  }

  _showBanner(text, tone = 'gold', duration = 1.15) {
    if (!this.bannerEl) return;
    this.bannerEl.textContent = text;
    this.bannerEl.dataset.tone = tone;
    this.bannerEl.classList.remove('hidden', 'is-pop');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('is-pop');
    clearTimeout(this._bannerTimeout);
    if (duration > 0) {
      this._bannerTimeout = setTimeout(() => {
        this.bannerEl?.classList.add('hidden');
      }, duration * 1000);
    }
  }

  _onKeyDown(e) {
    if (!this.active) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.close(this.matchOutcome === 'win');
      return;
    }

    if (this.phase === 'result') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (this.matchOutcome === 'win') this.close(true);
        else this._resetMatch();
      } else if (e.code === 'KeyR' && this.matchOutcome === 'lose') {
        e.preventDefault();
        e.stopPropagation();
        this._resetMatch();
      }
      return;
    }

    const handledCodes = new Set([
      'KeyA', 'KeyD', 'KeyW', 'KeyS',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'KeyJ', 'KeyK', 'KeyL', 'KeyU', 'Space', 'ShiftLeft', 'ShiftRight',
    ]);
    if (handledCodes.has(e.code)) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.left = true;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.right = true;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'KeyL') this.keys.guard = true;
    else if ((e.code === 'KeyW' || e.code === 'ArrowUp') && !e.repeat) {
      this.keys.up = true;
      if (this.phase === 'fighting') this._triggerPlayerJump();
    } else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
      if (this.phase === 'fighting') this._triggerPlayerDash();
    } else if (e.code === 'KeyJ' && !e.repeat) {
      if (this.phase === 'fighting') this._triggerPlayerAttack('jab');
    } else if (e.code === 'KeyK' && !e.repeat) {
      if (this.phase === 'fighting') this._triggerPlayerAttack('heavy');
    } else if ((e.code === 'KeyU' || e.code === 'Space') && !e.repeat) {
      if (this.phase === 'fighting') this._triggerPlayerAttack('super');
    }
  }

  _onKeyUp(e) {
    if (!this.active) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keys.left = false;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keys.right = false;
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') this.keys.up = false;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'KeyL') this.keys.guard = false;
  }

  _canAct(f) {
    return f.state === 'idle' || f.state === 'walk' || f.state === 'guard' || f.state === 'jump';
  }

  _triggerPlayerJump() {
    const f = this.p1;
    if (f.y < GROUND_Y - 2 || !this._canAct(f)) return;
    f.vy = -880;
    f.y = GROUND_Y - 2;
    f.state = 'jump';
    this._spawnDust(f.x, GROUND_Y, 8, '#72e8ff');
    this.audio?.playArcadeWhoosh?.(false);
  }

  _triggerPlayerDash() {
    const f = this.p1;
    if (!this._canAct(f) || f.state === 'jump') return;
    const dir = this.keys.left ? -1 : this.keys.right ? 1 : f.facing;
    f.state = 'dash';
    f.stateTimer = 0;
    f.stateDuration = 0.22;
    f.vx = dir * 840;
    f.invulnTimer = 0.14;
    this._spawnDust(f.x, GROUND_Y, 10, '#62e8ff');
    this.audio?.playArcadeWhoosh?.(true);
  }

  _triggerPlayerAttack(type) {
    const f = this.p1;
    if (type === 'super') {
      if (f.superMeter < 50 || (!this._canAct(f) && f.state !== 'jab')) return;
      f.superMeter = Math.max(0, f.superMeter - 50);
      f.state = 'super';
      f.stateTimer = 0;
      f.stateDuration = 0.72;
      f.hitDealt = false;
      f.invulnTimer = 0.45;
      f.vx = f.facing * 260;
      this.superFreezeTimer = 0.42;
      this.superCutinText = '✦ 必杀 · 圣诞星穹斩 ✦';
      this.audio?.playArcadeSuper?.();
      this._showBanner('✦ 圣诞星穹斩 · ASTRAL SLASH!', 'super', 0.95);
      return;
    }

    // Allow canceling Jab -> Jab 2 -> Jab 3 or Jab -> Heavy for juicy KOF chaining!
    const canChainJab = f.state === 'jab' && f.stateTimer > 0.13 && f.comboStep < 3;
    const canChainHeavy = f.state === 'jab' && f.stateTimer > 0.14;

    if (type === 'jab' && (this._canAct(f) || canChainJab)) {
      f.comboStep = f.comboWindow > 0 ? Math.min(3, f.comboStep + 1) : 1;
      f.comboWindow = 0.52;
      f.state = 'jab';
      f.stateTimer = 0;
      f.stateDuration = f.comboStep === 3 ? 0.34 : 0.24;
      f.hitDealt = false;
      f.vx = f.facing * (f.comboStep === 3 ? 320 : 140);
      this.audio?.playArcadeWhoosh?.(false);
    } else if (type === 'heavy' && (this._canAct(f) || canChainHeavy)) {
      f.comboStep = 0;
      f.state = 'heavy';
      f.stateTimer = 0;
      f.stateDuration = 0.44;
      f.hitDealt = false;
      f.vx = f.facing * 360;
      this.audio?.playArcadeWhoosh?.(true);
    }
  }

  _spawnSparks(x, y, count, colorA, colorB) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 160 + Math.random() * 620;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        life: 0,
        maxLife: 0.18 + Math.random() * 0.28,
        size: 2.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? colorA : colorB,
      });
    }
  }

  _spawnSlashArc(x, y, facing, radius, color, thickness = 10) {
    this.slashes.push({
      x,
      y,
      facing,
      radius,
      color,
      thickness,
      life: 0,
      maxLife: 0.22,
    });
  }

  _spawnDust(x, y, count, color = '#d6c8ff') {
    for (let i = 0; i < count; i++) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y - Math.random() * 14,
        vx: (Math.random() - 0.5) * 200,
        vy: -30 - Math.random() * 90,
        r: 8 + Math.random() * 16,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        color,
      });
    }
  }

  _applyHit(attacker, defender, { damage, knockX, knockY, hitstop, isHeavy, isSuper = false }) {
    if (defender.invulnTimer > 0 || defender.state === 'ko') return false;

    const isGuarding = defender.state === 'guard' && defender.facing !== attacker.facing;
    const finalDmg = isGuarding ? Math.max(1, Math.round(damage * 0.16)) : damage;
    defender.hp = Math.max(0, defender.hp - finalDmg);
    defender.flashTimer = 0.14;

    // Build super meters on impact!
    attacker.superMeter = Math.min(100, attacker.superMeter + (isSuper ? 0 : isHeavy ? 14 : 9));
    defender.superMeter = Math.min(100, defender.superMeter + (isGuarding ? 12 : 8));

    const hitX = (attacker.x + defender.x) * 0.5 + attacker.facing * 24;
    const hitY = defender.y - 108;

    if (isGuarding) {
      defender.vx = attacker.facing * knockX * 0.45;
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.04);
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      this._spawnSparks(hitX, hitY, 12, '#7ef4ff', '#ffffff');
      this.audio?.playArcadeBlock?.();
    } else {
      defender.state = 'hitstun';
      defender.stateTimer = 0;
      defender.stateDuration = isSuper ? 0.55 : isHeavy ? 0.38 : 0.24;
      defender.vx = attacker.facing * knockX;
      if (knockY < 0) {
        defender.vy = knockY;
        defender.y = Math.min(defender.y, GROUND_Y - 2);
      }
      this.hitstopTimer = Math.max(this.hitstopTimer, hitstop);
      this.shakeMag = Math.max(this.shakeMag, isSuper ? 16 : isHeavy ? 10 : 5);
      this._spawnSparks(
        hitX,
        hitY,
        isSuper ? 34 : isHeavy ? 20 : 12,
        attacker.isPlayer ? '#ffe278' : '#ff4ea6',
        attacker.isPlayer ? '#58f0ff' : '#c066ff'
      );
      this.audio?.playArcadeHit?.(isHeavy || isSuper);

      if (attacker.isPlayer) {
        this.comboCount += 1;
        this.comboDisplayTimer = 1.6;
        if (this.comboCount >= 2 && this.comboEl) {
          this.comboEl.textContent = `${this.comboCount} HIT COMBO!`;
          this.comboEl.classList.remove('hidden', 'is-pop');
          void this.comboEl.offsetWidth;
          this.comboEl.classList.add('is-pop');
        }
      } else {
        this.comboCount = 0;
      }
    }

    // Check K.O.!
    if (defender.hp <= 0) {
      this._triggerKO(attacker.isPlayer ? 'win' : 'lose');
    }
    return true;
  }

  _triggerKO(outcome) {
    if (this.phase !== 'fighting') return;
    this.phase = 'ko_slowmo';
    this.phaseTimer = 0;
    this.matchOutcome = outcome;

    const loser = outcome === 'win' ? this.p2 : this.p1;
    const winner = outcome === 'win' ? this.p1 : this.p2;
    loser.state = 'ko';
    loser.vx = -loser.facing * 420;
    loser.vy = -460;
    winner.state = 'win';
    winner.vx = 0;

    this.hitstopTimer = 0.16;
    this.shakeMag = 20;
    this._showBanner(outcome === 'win' ? 'K.O.!!' : 'DEFEAT...', outcome === 'win' ? 'ko' : 'lose', 1.8);
    this.audio?.playArcadeKO?.(outcome === 'win');
  }

  _showMatchResultModal() {
    this.phase = 'result';
    if (!this.resultModal) return;

    if (this.matchOutcome === 'win') {
      if (!this.alreadyHadKey) {
        this.keyJustClaimed = true;
        this.alreadyHadKey = true;
        this.onKeyClaimed?.();
        this.audio?.playKeyAcquired?.();
      }
      if (this.resKicker) this.resKicker.textContent = 'ALIEN OVERLORD DEFEATED // SINGULARITY KEY ACQUIRED';
      if (this.resEmblem) this.resEmblem.textContent = '✦ 🔑 ✦';
      if (this.resTitle) this.resTitle.textContent = 'K.O. 胜出 · 获得【原初密钥 · NOVA KEY】';
      if (this.resSub) {
        this.resSub.textContent = `舰长 ${this.captainName} 在超新星外星决斗台击溃了星际领主，成功夺回第 2 枚时空奇点密钥！`;
      }
      if (this.btnResPrimary) this.btnResPrimary.querySelector('span:last-child').textContent = '🚀 携密钥返回星舰轨道';
      if (this.btnResSecondary) this.btnResSecondary.classList.add('hidden');
    } else {
      if (this.resKicker) this.resKicker.textContent = 'ARCADE CONTINUE // TRY AGAIN';
      if (this.resEmblem) this.resEmblem.textContent = '⚔ ☠ ⚔';
      if (this.resTitle) this.resTitle.textContent = '惜败于超新星外星领主';
      if (this.resSub) {
        this.resSub.textContent = '提示：看到领主紫红闪光蓄力时按 L/S 格挡或 W 跳跃，攒满 50% 气槽按 U / 空格 释放【圣诞星穹斩】！';
      }
      if (this.btnResPrimary) this.btnResPrimary.querySelector('span:last-child').textContent = '↺ 投币再战外星领主 (R)';
      if (this.btnResSecondary) {
        this.btnResSecondary.classList.remove('hidden');
        this.btnResSecondary.textContent = '← 暂撤回轨道星舰';
      }
    }
    this.resultModal.classList.remove('hidden');
  }

  _updateFighter(f, other, dt) {
    f.animTime += dt;
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
    if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);

    // Delayed white damage bar drain (iconic KOF / SF polish!)
    if (f.trailHp > f.hp) {
      f.trailHp = Math.max(f.hp, f.trailHp - 38 * dt);
    } else {
      f.trailHp = f.hp;
    }

    // Record crisp dash/super afterimages
    if ((f.state === 'dash' || f.state === 'super' || f.state === 'slam') && Math.random() < 0.6) {
      f.afterimages.push({ x: f.x, y: f.y, facing: f.facing, alpha: 0.45 });
    }
    for (let i = f.afterimages.length - 1; i >= 0; i--) {
      f.afterimages[i].alpha -= dt * 2.4;
      if (f.afterimages[i].alpha <= 0) f.afterimages.splice(i, 1);
    }

    // Auto face opponent when neutral on ground
    if (this._canAct(f) && f.y >= GROUND_Y - 1) {
      f.facing = other.x >= f.x ? 1 : -1;
    }

    // Player movement / guard input
    if (f.isPlayer && this.phase === 'fighting') {
      if (this._canAct(f)) {
        if (this.keys.guard && f.y >= GROUND_Y - 1) {
          f.state = 'guard';
          f.vx *= Math.pow(0.05, dt);
        } else {
          const moveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
          if (f.y >= GROUND_Y - 1) {
            f.state = moveDir !== 0 ? 'walk' : 'idle';
            f.vx = moveDir * 390;
          } else {
            f.vx = f.vx * 0.92 + moveDir * 340 * 0.08;
          }
        }
      }
    }

    // State timer progression & attack active hitboxes
    if (f.stateDuration > 0 && f.state !== 'ko' && f.state !== 'win') {
      f.stateTimer += dt;
      this._evaluateAttackFrame(f, other);
      if (f.stateTimer >= f.stateDuration) {
        f.state = f.y < GROUND_Y - 2 ? 'jump' : 'idle';
        f.stateTimer = 0;
        f.stateDuration = 0;
        f.hitDealt = false;
      }
    }

    // Physics integration
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.y < GROUND_Y) {
      f.vy += GRAVITY * dt;
    } else {
      if (f.vy > 180) {
        this._spawnDust(f.x, GROUND_Y, 6, f.isPlayer ? '#70e8ff' : '#ff66c4');
      }
      f.y = GROUND_Y;
      f.vy = 0;
      if (f.state === 'jump') f.state = 'idle';
    }

    // Friction on non-walking states
    if (f.state !== 'walk' && f.state !== 'jump' && f.state !== 'dash') {
      f.vx *= Math.pow(0.008, dt);
    }

    // Keep fighters inside arena walls
    f.x = Math.max(96, Math.min(ARENA_W - 96, f.x));
  }

  _evaluateAttackFrame(f, other) {
    if (f.hitDealt) return;
    const dx = (other.x - f.x) * f.facing;
    const dy = Math.abs(other.y - f.y);

    if (f.state === 'jab' && f.stateTimer >= 0.08 && f.stateTimer <= 0.17) {
      if (dx > -20 && dx < 148 && dy < 115) {
        f.hitDealt = true;
        const isFinisher = f.comboStep === 3;
        this._spawnSlashArc(f.x + f.facing * 72, f.y - 108, f.facing, isFinisher ? 82 : 56, f.isPlayer ? '#6ef4ff' : '#ff5ea8', isFinisher ? 11 : 7);
        this._applyHit(f, other, {
          damage: isFinisher ? 11 : 7,
          knockX: isFinisher ? 440 : 190,
          knockY: isFinisher ? -280 : 0,
          hitstop: isFinisher ? 0.075 : 0.042,
          isHeavy: isFinisher,
        });
      }
    } else if (f.state === 'heavy' && f.stateTimer >= 0.16 && f.stateTimer <= 0.28) {
      if (dx > -15 && dx < 178 && dy < 125) {
        f.hitDealt = true;
        this._spawnSlashArc(f.x + f.facing * 88, f.y - 105, f.facing, 102, f.isPlayer ? '#ffd86b' : '#ff3d8c', 13);
        this._applyHit(f, other, {
          damage: f.isPlayer ? 15 : 12,
          knockX: 520,
          knockY: -340,
          hitstop: 0.088,
          isHeavy: true,
        });
      }
    } else if (f.state === 'super' && f.stateTimer >= 0.18 && !f.hitDealt) {
      // Fires a monumental golden-cyan Astral Nova Slash Wave + huge close slash!
      f.hitDealt = true;
      this._spawnSlashArc(f.x + f.facing * 95, f.y - 105, f.facing, 145, '#ffe278', 18);
      this.projectiles.push({
        owner: f,
        x: f.x + f.facing * 90,
        y: f.y - 104,
        vx: f.facing * 980,
        radius: 64,
        damage: 26,
        isSuper: true,
        colorA: '#ffe57f',
        colorB: '#5ef2ff',
        life: 0,
        maxLife: 1.5,
      });
      if (dx > -25 && dx < 220 && dy < 150) {
        this._applyHit(f, other, {
          damage: 24,
          knockX: 640,
          knockY: -420,
          hitstop: 0.13,
          isHeavy: true,
          isSuper: true,
        });
      }
    } else if (f.state === 'orb' && f.stateTimer >= 0.3 && !f.hitDealt) {
      f.hitDealt = true;
      this.audio?.playArcadeWhoosh?.(true);
      this.projectiles.push({
        owner: f,
        x: f.x + f.facing * 75,
        y: f.y - 106,
        vx: f.facing * 560,
        radius: 30,
        damage: 11,
        isSuper: false,
        colorA: '#ff48a8',
        colorB: '#a84eff',
        life: 0,
        maxLife: 2.2,
      });
    } else if (f.state === 'slam' && f.stateTimer >= 0.34 && f.stateTimer <= 0.48) {
      if (Math.abs(other.x - f.x) < 220 && dy < 110) {
        f.hitDealt = true;
        this._spawnDust(f.x, GROUND_Y, 18, '#ff4ea8');
        this.shakeMag = Math.max(this.shakeMag, 14);
        this._applyHit(f, other, {
          damage: 16,
          knockX: 560,
          knockY: -380,
          hitstop: 0.095,
          isHeavy: true,
        });
      }
    }
  }

  _updateBossAI(dt) {
    const boss = this.p2;
    const player = this.p1;
    if (this.phase !== 'fighting' || !this._canAct(boss)) return;

    const dist = Math.abs(player.x - boss.x);
    boss.aiDecisionTimer -= dt;

    if (boss.aiDecisionTimer <= 0) {
      boss.aiDecisionTimer = 0.28 + Math.random() * 0.34;
      const r = Math.random();

      // React defensively if player is swinging up close occasionally
      if (dist < 185 && (player.state === 'jab' || player.state === 'heavy') && r < 0.34) {
        boss.state = 'guard';
        boss.stateTimer = 0;
        boss.stateDuration = 0.36;
        boss.vx = 0;
        return;
      }

      if (dist < 155) {
        if (r < 0.46) {
          boss.state = 'jab';
          boss.stateTimer = 0;
          boss.stateDuration = 0.34;
          boss.hitDealt = false;
          boss.vx = boss.facing * 120;
          this.audio?.playArcadeWhoosh?.(false);
        } else if (r < 0.76) {
          boss.state = 'heavy';
          boss.stateTimer = 0;
          boss.stateDuration = 0.56; // Clearly telegraphed heavy strike!
          boss.hitDealt = false;
          boss.vx = boss.facing * 240;
          this.audio?.playArcadeWhoosh?.(true);
        } else if (boss.superMeter >= 60 && r < 0.92) {
          boss.superMeter -= 60;
          boss.state = 'slam';
          boss.stateTimer = 0;
          boss.stateDuration = 0.64;
          boss.hitDealt = false;
          boss.vx = boss.facing * 320;
          boss.vy = -420;
          this.audio?.playArcadeWhoosh?.(true);
        } else {
          boss.aiMode = 'retreat';
        }
      } else if (dist > 340 && r < 0.42) {
        // Fire telegraphed Void Plasma Orb across the arena (player can jump over or guard!)
        boss.state = 'orb';
        boss.stateTimer = 0;
        boss.stateDuration = 0.58;
        boss.hitDealt = false;
        boss.vx = 0;
      } else {
        boss.aiMode = r < 0.8 ? 'approach' : 'idle';
      }
    }

    if (boss.state === 'idle' || boss.state === 'walk') {
      if (boss.aiMode === 'approach' && dist > 125) {
        boss.state = 'walk';
        boss.vx = boss.facing * 275;
      } else if (boss.aiMode === 'retreat' && dist < 320) {
        boss.state = 'walk';
        boss.vx = -boss.facing * 235;
      } else {
        boss.state = 'idle';
        boss.vx *= 0.85;
      }
    }
  }

  _updateProjectilesAndFX(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life += dt;
      pr.x += pr.vx * dt;
      if (pr.life >= pr.maxLife || pr.x < -80 || pr.x > ARENA_W + 80) {
        this.projectiles.splice(i, 1);
        continue;
      }
      const target = pr.owner.isPlayer ? this.p2 : this.p1;
      const dist = Math.hypot(pr.x - target.x, pr.y - (target.y - 102));
      if (dist < pr.radius + 42) {
        const hit = this._applyHit(pr.owner, target, {
          damage: pr.damage,
          knockX: pr.isSuper ? 600 : 320,
          knockY: pr.isSuper ? -360 : -140,
          hitstop: pr.isSuper ? 0.11 : 0.055,
          isHeavy: true,
          isSuper: pr.isSuper,
        });
        if (hit) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 900 * dt;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life += dt;
      if (this.slashes[i].life >= this.slashes[i].maxLife) this.slashes.splice(i, 1);
    }

    for (let i = this.dust.length - 1; i >= 0; i--) {
      const d = this.dust[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        this.dust.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.r += 24 * dt;
    }
  }

  _syncHudDOM() {
    if (this.p1HpFill) this.p1HpFill.style.width = `${(this.p1.hp / this.p1.maxHp) * 100}%`;
    if (this.p1HpTrail) this.p1HpTrail.style.width = `${(this.p1.trailHp / this.p1.maxHp) * 100}%`;
    if (this.p1SuperFill) this.p1SuperFill.style.width = `${this.p1.superMeter}%`;
    if (this.p1SuperReady) this.p1SuperReady.classList.toggle('is-ready', this.p1.superMeter >= 50);

    if (this.p2HpFill) this.p2HpFill.style.width = `${(this.p2.hp / this.p2.maxHp) * 100}%`;
    if (this.p2HpTrail) this.p2HpTrail.style.width = `${(this.p2.trailHp / this.p2.maxHp) * 100}%`;
    if (this.p2SuperFill) this.p2SuperFill.style.width = `${this.p2.superMeter}%`;
    if (this.timerEl) this.timerEl.textContent = String(Math.ceil(this.matchTime)).padStart(2, '0');
  }

  /**
   * Renders sleek articulated anime-mecha fighters (Shannon Knight vs Xeno Overlord) with weapon glow & guard shields!
   */
  _drawFighter(ctx, f) {
    // Draw fading dash/super afterimages first
    for (const ghost of f.afterimages) {
      ctx.save();
      ctx.globalAlpha = ghost.alpha * 0.45;
      this._renderFighterBody(ctx, f, ghost.x, ghost.y, ghost.facing, true);
      ctx.restore();
    }
    this._renderFighterBody(ctx, f, f.x, f.y, f.facing, false);
  }

  _renderFighterBody(ctx, f, x, y, facing, isGhost) {
    const isP1 = f.isPlayer;
    const scale = isP1 ? 1.0 : 1.13; // Towering alien overlord boss presence!

    // Ground shadow
    if (!isGhost) {
      const airRatio = Math.max(0.35, 1 - (GROUND_Y - y) / 420);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y + 8, 52 * scale * airRatio, 13 * airRatio, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing * scale, scale);

    // Dynamic fighting pose offsets
    const t = f.animTime;
    const breathe = Math.sin(t * 5.2) * 3.5;
    let bodyTilt = 0.08;
    let bodyDrop = 0;
    let frontArmAngle = -0.35;
    let backArmAngle = 0.55;
    let frontLegAngle = 0.22;
    let backLegAngle = -0.28;
    let weaponGlow = 0;

    if (f.state === 'walk') {
      const w = Math.sin(t * 14);
      frontLegAngle = w * 0.52;
      backLegAngle = -w * 0.52;
      frontArmAngle = -0.4 - w * 0.35;
      bodyTilt = 0.16;
    } else if (f.state === 'jump') {
      frontLegAngle = -0.55;
      backLegAngle = 0.45;
      frontArmAngle = -0.9;
      bodyTilt = 0.22;
    } else if (f.state === 'guard') {
      bodyDrop = 14;
      bodyTilt = -0.08;
      frontArmAngle = -1.15;
      backArmAngle = -0.85;
    } else if (f.state === 'dash') {
      bodyTilt = 0.38;
      bodyDrop = 10;
      frontArmAngle = 0.65;
    } else if (f.state === 'jab') {
      bodyTilt = 0.26;
      frontArmAngle = -1.55; // Snapping straight punch!
      weaponGlow = 1.0;
    } else if (f.state === 'heavy') {
      const windup = f.stateTimer < 0.15;
      bodyTilt = windup ? -0.28 : 0.34;
      frontLegAngle = windup ? 0.2 : -1.42; // High blazing spinning kick!
      frontArmAngle = windup ? 0.85 : -1.1;
      weaponGlow = windup ? 0.5 : 1.3;
    } else if (f.state === 'super' || f.state === 'slam') {
      const windup = f.stateTimer < 0.18;
      bodyTilt = windup ? -0.35 : 0.42;
      frontArmAngle = windup ? -2.4 : -1.35;
      weaponGlow = 1.8;
    } else if (f.state === 'orb') {
      bodyTilt = -0.12;
      frontArmAngle = -1.48;
      backArmAngle = -1.3;
      weaponGlow = 1.4;
    } else if (f.state === 'hitstun') {
      bodyTilt = -0.35;
      frontArmAngle = 0.9;
      backArmAngle = 1.2;
    } else if (f.state === 'ko') {
      ctx.translate(0, -24);
      ctx.rotate(-Math.PI * 0.48);
    } else if (f.state === 'win') {
      frontArmAngle = -2.55;
      weaponGlow = 1.2;
    }

    const primary = f.flashTimer > 0 ? '#ffffff' : isP1 ? '#eef6ff' : '#2a163c';
    const armor = f.flashTimer > 0 ? '#ffffff' : isP1 ? '#1e355c' : '#140a24';
    const accent = isP1 ? '#5cecff' : '#ff46a6';
    const gold = isP1 ? '#ffd86e' : '#c068ff';

    ctx.translate(0, bodyDrop);

    // Flowing cosmic energy scarf (P1) or floating plasma cloak tendrils (Boss)
    ctx.save();
    ctx.strokeStyle = isP1 ? 'rgba(255, 214, 110, 0.85)' : 'rgba(255, 62, 160, 0.78)';
    ctx.lineWidth = isP1 ? 10 : 12;
    ctx.lineCap = 'round';
    ctx.shadowBlur = 16;
    ctx.shadowColor = gold;
    const wave1 = Math.sin(t * 8.5) * 16;
    const wave2 = Math.cos(t * 7.2) * 14;
    ctx.beginPath();
    ctx.moveTo(-12, -138 + breathe);
    ctx.quadraticCurveTo(-52, -148 + wave1, -92, -112 + wave2);
    ctx.stroke();
    ctx.restore();

    // Helper for crisp armored limb segment
    const drawLimb = (ox, oy, ang, len, thick, col, tipCol = null) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(-thick * 0.5, 0, thick, len, thick * 0.45);
      ctx.fill();
      if (tipCol) {
        ctx.fillStyle = tipCol;
        ctx.beginPath();
        ctx.roundRect(-thick * 0.56, len * 0.55, thick * 1.12, len * 0.48, thick * 0.4);
        ctx.fill();
      }
      ctx.restore();
    };

    // Back Leg & Back Arm
    drawLimb(-10, -76, backLegAngle, 74, 21, armor, primary);
    drawLimb(-10, -134 + breathe, backArmAngle, 58, 17, armor, accent);

    // Armored Torso
    ctx.save();
    ctx.translate(0, -112 + breathe);
    ctx.rotate(bodyTilt);

    ctx.fillStyle = armor;
    ctx.beginPath();
    ctx.moveTo(-24, -36);
    ctx.lineTo(26, -36);
    ctx.lineTo(18, 36);
    ctx.lineTo(-18, 36);
    ctx.closePath();
    ctx.fill();

    // Chestplate highlight + glowing reactor core
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-20, -32);
    ctx.lineTo(24, -32);
    ctx.lineTo(14, 6);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.fillStyle = accent;
    ctx.shadowBlur = 18;
    ctx.shadowColor = accent;
    ctx.beginPath();
    ctx.arc(4, -14, isP1 ? 7 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head / Helmet
    ctx.save();
    ctx.translate(2, -56);
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Visor / Alien Triple-Eyes + Horns
    ctx.fillStyle = accent;
    ctx.shadowBlur = 16;
    ctx.shadowColor = accent;
    if (isP1) {
      // Sleek space knight visor + golden Christmas starlight crest!
      ctx.beginPath();
      ctx.roundRect(2, -7, 19, 10, 4);
      ctx.fill();
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(6, -18);
      ctx.lineTo(-6, -18);
      ctx.closePath();
      ctx.fill();
    } else {
      // Menacing Alien Overlord Horns + Glowing Crimson Eyes!
      ctx.fillStyle = '#ff3878';
      ctx.beginPath();
      ctx.ellipse(9, -4, 7, 3.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(12, -11, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ff52b8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-8, -14);
      ctx.quadraticCurveTo(-24, -34, -10, -48);
      ctx.moveTo(4, -16);
      ctx.quadraticCurveTo(18, -36, 30, -42);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // Front Leg (blazes during Heavy Kick!)
    ctx.save();
    if (f.state === 'heavy' && weaponGlow > 0.4) {
      ctx.shadowBlur = 24;
      ctx.shadowColor = gold;
    }
    drawLimb(8, -76, frontLegAngle, 76, 22, primary, f.state === 'heavy' ? gold : armor);
    ctx.restore();

    // Front Weapon Arm + Glowing Energy Blade / Alien Plasma Talon!
    ctx.save();
    ctx.translate(10, -134 + breathe);
    ctx.rotate(frontArmAngle);
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.roundRect(-9, 0, 18, 60, 8);
    ctx.fill();

    // Energy Blade / Plasma Claw extending smoothly from gauntlet!
    const bladeLen = weaponGlow > 0.2 ? 56 + weaponGlow * 32 : 34;
    ctx.fillStyle = isP1 ? '#8af6ff' : '#ff4ea6';
    ctx.shadowBlur = 22 + weaponGlow * 14;
    ctx.shadowColor = isP1 ? '#5cecff' : '#ff2e92';
    ctx.beginPath();
    ctx.moveTo(-4, 52);
    ctx.lineTo(4, 52);
    ctx.lineTo(0, 52 + bladeLen);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Boss telegraph crimson warning ring right before Heavy / Orb / Slam!
    if (
      !isP1 &&
      ((f.state === 'heavy' && f.stateTimer < 0.16) ||
        (f.state === 'orb' && f.stateTimer < 0.28) ||
        (f.state === 'slam' && f.stateTimer < 0.3))
    ) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 62, 128, 0.9)';
      ctx.lineWidth = 4;
      ctx.shadowBlur = 22;
      ctx.shadowColor = '#ff2a70';
      ctx.beginPath();
      ctx.arc(8, -116, 48 + Math.sin(t * 40) * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Translucent Hexagonal Quantum Shield Dome when Guarding (L / S)!
    if (f.state === 'guard' && !isGhost) {
      ctx.save();
      ctx.strokeStyle = isP1 ? '#62f2ff' : '#d268ff';
      ctx.fillStyle = isP1 ? 'rgba(98, 242, 255, 0.18)' : 'rgba(210, 104, 255, 0.18)';
      ctx.lineWidth = 3.5;
      ctx.shadowBlur = 22;
      ctx.shadowColor = accent;
      ctx.beginPath();
      ctx.arc(28, -96, 72, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  _render() {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, ARENA_W, ARENA_H);

    // Dynamic camera shake
    const sx = (Math.random() - 0.5) * this.shakeMag * 2;
    const sy = (Math.random() - 0.5) * this.shakeMag * 2;
    ctx.translate(sx, sy);

    // Subtle fighting camera parallax tracking midpoint between fighters
    const midX = (this.p1.x + this.p2.x) * 0.5;
    const camShiftX = (ARENA_W * 0.5 - midX) * 0.08;

    // 1) Vivid Supernova Alien Citadel Stage Background!
    if (this.bgImg.complete && this.bgImg.naturalWidth) {
      ctx.drawImage(this.bgImg, -46 + camShiftX, -18, ARENA_W + 92, ARENA_H + 36);
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
      bgGrad.addColorStop(0, '#090618');
      bgGrad.addColorStop(0.7, '#220c2c');
      bgGrad.addColorStop(1, '#100c1e');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // Dramatic Super Freeze dark spotlight backdrop!
    if (this.superFreezeTimer > 0) {
      ctx.fillStyle = 'rgba(4, 8, 22, 0.62)';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // Subtle neon deck horizon accent line right under the fighters' feet
    ctx.save();
    const deckGlow = ctx.createLinearGradient(0, GROUND_Y, ARENA_W, GROUND_Y);
    deckGlow.addColorStop(0, 'rgba(92, 236, 255, 0.08)');
    deckGlow.addColorStop(0.5, 'rgba(255, 92, 178, 0.45)');
    deckGlow.addColorStop(1, 'rgba(92, 236, 255, 0.08)');
    ctx.strokeStyle = deckGlow;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(40, GROUND_Y + 6);
    ctx.lineTo(ARENA_W - 40, GROUND_Y + 6);
    ctx.stroke();
    ctx.restore();

    // 2) Floor dust puffs
    for (const d of this.dust) {
      const a = (1 - d.life / d.maxLife) * 0.48;
      ctx.save();
      ctx.fillStyle = d.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3) Both Articulated Fighters!
    this._drawFighter(ctx, this.p2);
    this._drawFighter(ctx, this.p1);

    // 4) Glowing Sword/Kick Slash Arcs
    for (const sl of this.slashes) {
      const p = sl.life / sl.maxLife;
      ctx.save();
      ctx.translate(sl.x, sl.y);
      ctx.scale(sl.facing, 1);
      ctx.strokeStyle = sl.color;
      ctx.globalAlpha = 1 - p;
      ctx.lineWidth = sl.thickness * (1 - p * 0.6);
      ctx.shadowBlur = 24;
      ctx.shadowColor = sl.color;
      ctx.beginPath();
      ctx.arc(0, 0, sl.radius * (0.85 + p * 0.25), -Math.PI * 0.42, Math.PI * 0.38);
      ctx.stroke();
      ctx.restore();
    }

    // 5) Plasma Projectiles & Astral Nova Slash Wave!
    for (const pr of this.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, pr.radius * 1.4);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, pr.colorA);
      g.addColorStop(0.75, pr.colorB);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      if (pr.isSuper) {
        // Giant crescent starlight blade wave!
        ctx.scale(pr.vx > 0 ? 1 : -1, 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, pr.radius * 0.72, pr.radius * 1.65, 0, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6) Explosive Impact Sparks
    for (const s of this.sparks) {
      const a = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.fillStyle = s.color;
      ctx.globalAlpha = a;
      ctx.shadowBlur = 12;
      ctx.shadowColor = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  _loop(ts) {
    if (!this.active) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;

    this.shakeMag = Math.max(0, this.shakeMag - rawDt * 42);

    if (this.comboDisplayTimer > 0) {
      this.comboDisplayTimer = Math.max(0, this.comboDisplayTimer - rawDt);
      if (this.comboDisplayTimer <= 0) {
        this.comboCount = 0;
        this.comboEl?.classList.add('hidden');
      }
    }

    // Super Art Dramatic Freeze-Frame!
    if (this.superFreezeTimer > 0) {
      this.superFreezeTimer = Math.max(0, this.superFreezeTimer - rawDt);
      this._render();
      this._syncHudDOM();
      this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
      return;
    }

    // Tactile Arcade Hitstop Freeze!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      this._render();
      this._syncHudDOM();
      this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
      return;
    }

    const dt = this.phase === 'ko_slowmo' ? rawDt * 0.28 : rawDt;

    if (this.phase === 'intro') {
      this.phaseTimer += rawDt;
      if (this.phaseTimer >= 1.15) {
        this.phase = 'fighting';
        this._showBanner('FIGHT!!', 'fight', 0.85);
        this.audio?.playArcadeFight?.();
      }
    } else if (this.phase === 'fighting') {
      this.matchTime = Math.max(0, this.matchTime - rawDt);
      if (this.matchTime <= 0) {
        this._triggerKO(this.p1.hp >= this.p2.hp ? 'win' : 'lose');
      }
      this._updateBossAI(dt);
    } else if (this.phase === 'ko_slowmo') {
      this.phaseTimer += rawDt;
      if (this.phaseTimer >= 1.55) {
        this._showMatchResultModal();
      }
    }

    if (this.phase !== 'result') {
      this._updateFighter(this.p1, this.p2, dt);
      this._updateFighter(this.p2, this.p1, dt);

      // Soft body pushbox separation so fighters don't overlap on the ground
      const minGap = 76;
      const dx = this.p2.x - this.p1.x;
      if (Math.abs(dx) < minGap && Math.abs(this.p1.y - this.p2.y) < 110) {
        const push = (minGap - Math.abs(dx)) * 0.5;
        const dir = dx >= 0 ? 1 : -1;
        this.p1.x -= dir * push;
        this.p2.x += dir * push;
      }

      this._updateProjectilesAndFX(dt);
    }

    this._render();
    this._syncHudDOM();
    this.rafId = requestAnimationFrame((nextTs) => this._loop(nextTs));
  }
}

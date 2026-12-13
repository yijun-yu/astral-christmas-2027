import { MASTER_THEME } from './data/themes.js';
import {
  loadRoster,
  parseRosterText,
  saveRosterText,
  loadSessionState,
  saveSessionState,
} from './data/roster.js';
import { rollThreeFateCards } from './data/cards.js';
import { AstralTreeScene } from './engine/scene3d.js';
import { AstralAudioEngine } from './engine/audio.js';
import { exportFortuneCardPNG } from './engine/exporter.js';
import { DrawStageUI } from './ui/drawStage.js';
import { HostPanelUI, DEFAULT_FINALE_HOTKEY, matchesHotkey } from './ui/hostPanel.js';

/**
 * Main Application Orchestrator — ASTRAL EVE · 2027 Christmas Star-Wish Showcase
 */
class AstralChristmasApp {
  constructor() {
    this.roster = loadRoster();
    this.session = loadSessionState();
    this.litIdSet = new Set(this.session.litIds || []);
    this.finaleHotkey = this.session.finaleHotkey || { ...DEFAULT_FINALE_HOTKEY };
    this.stage = 'idle'; // 'idle' | 'cutscene' | 'person-reveal' | 'tri-select' | 'fortune-reveal' | 'finale-cutscene' | 'shannon'
    this.showStarLabels = false;
    this.toastTimer = null;

    // DOM references
    this.canvas = document.getElementById('webgl-canvas');
    this.idleStage = document.getElementById('idle-stage');
    this.topHud = document.getElementById('top-hud');
    this.classTitleDisplay = document.getElementById('class-title-display');
    this.litCountEl = document.getElementById('lit-count');
    this.totalCountEl = document.getElementById('total-count');
    this.btnWishPerson = document.getElementById('btn-wish-person');
    this.btnSkipCutscene = document.getElementById('btn-skip-cutscene');
    this.btnToggleLabels = document.getElementById('btn-toggle-labels');
    this.btnAudio = document.getElementById('btn-audio');
    this.iconAudioOn = document.getElementById('icon-audio-on');
    this.iconAudioOff = document.getElementById('icon-audio-off');
    this.btnFullscreen = document.getElementById('btn-fullscreen');
    this.btnHostPanel = document.getElementById('btn-host-panel');
    this.starLabelsLayer = document.getElementById('star-labels-layer');
    this.toastBar = document.getElementById('toast-bar');

    // Initialize Engines with Unified Signature Master Theme (方案 A)
    this.audio = new AstralAudioEngine();
    this.scene = new AstralTreeScene(this.canvas, MASTER_THEME.id);
    this.scene.rebuildStarNodes(this.roster, this.litIdSet);

    // Initialize Draw Stages UI
    this.drawUI = new DrawStageUI({
      audio: this.audio,
      scene: this.scene,
      onSummonThree: (member) => this.enterTriSelectStage(member),
      onCardChosen: (member, card) => this.recordCardDrawn(member, card),
      onReturnToTree: () => this.returnToIdleTree(),
      onExportCard: (member, card) => this.handleExportCard(member, card),
    });

    // Initialize Discreet Director Console
    this.hostUI = new HostPanelUI({
      onSaveTitle: (title) => {
        this.session.classTitle = title;
        this.classTitleDisplay.textContent = title;
        this._persist();
        this.showToast(`班级标题已更新为「${title}」`);
      },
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
      onCaptureSnapshot: () => this.captureSnapshot(),
      onUpdateFinaleHotkey: (hk) => {
        this.finaleHotkey = hk;
        this.session.finaleHotkey = hk;
        this._persist();
        this.showToast(`终章快捷键已设置为 ${hk.label}`);
      },
      onResetSession: () => {
        this.litIdSet.clear();
        this.session.litIds = [];
        this.session.history = [];
        if (this.scene.isShannonMode) {
          this.morphBackToTree(() => {
            this.scene.rebuildStarNodes(this.roster, this.litIdSet);
          });
        } else {
          this.scene.rebuildStarNodes(this.roster, this.litIdSet);
        }
        this._updateCounts();
        this.hostUI.renderGallery([]);
        this._persist();
        this.showToast('本场抽卡记录已重置，全班星饰回归待点亮状态');
      },
      onDownloadHistoryItem: (item) => this.handleExportCard(item.member, item.card),
    });

    this.classTitleDisplay.textContent = this.session.classTitle || '星海圣诞树 · 2027';
    this._updateCounts();
    this._syncHostPanel();

    this._bindControls();
    this._startStarLabelLoop();
  }

  _syncHostPanel() {
    this.hostUI.syncState({
      classTitle: this.classTitleDisplay.textContent,
      roster: this.roster,
      history: this.session.history || [],
      finaleHotkey: this.finaleHotkey,
      isShannonMode: this.stage === 'shannon' || this.scene.isShannonMode,
    });
  }

  _bindControls() {
    this.btnWishPerson.addEventListener('click', () => this.startPersonWish());
    this.btnWishPerson.addEventListener('mouseenter', () => {
      if (this.stage === 'idle') this.audio.playHover(1);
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

    // Presentation-friendly keyboard shortcuts (works cleanly with classroom clickers too!)
    window.addEventListener('keydown', (e) => {
      if (this.hostUI.isRecordingHotkey()) return;

      // Ignore shortcuts while typing in inputs/textareas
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
        } else if (this.stage === 'person-reveal' || this.stage === 'fortune-reveal') {
          this.drawUI.hideAll();
          this.returnToIdleTree();
        }
        return;
      }

      if (this.hostUI.isOpen()) return;

      // Customizable Grand Finale Hotkey (default Shift + F) — triggers anytime!
      if (matchesHotkey(e, this.finaleHotkey)) {
        e.preventDefault();
        this.triggerFinaleCelebration();
        return;
      }

      const noMods = !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey;
      if (noMods && e.code === 'Space') {
        e.preventDefault();
        if (this.stage === 'idle') {
          this.startPersonWish();
        } else if (this.stage === 'cutscene') {
          this.scene.skipCutscene();
        }
      } else if (noMods && e.code === 'KeyM') {
        this.btnAudio.click();
      } else if (noMods && e.code === 'KeyN') {
        this.btnToggleLabels.click();
      } else if (noMods && e.code === 'KeyF') {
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
    saveSessionState(this.session);
  }

  _pickNextMember() {
    const unlit = this.roster.filter((m) => !this.litIdSet.has(m.id));
    const pool = unlit.length > 0 ? unlit : this.roster;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * STAGE 1: Single-Pull Student Warp Cutscene!
   */
  startPersonWish() {
    if (this.stage !== 'idle') return;
    if (this.roster.length === 0) {
      this.showToast('名单为空，请先按 Shift + H 添加班级成员');
      return;
    }

    const member = this._pickNextMember();
    const isAllAlreadyLit = this.litIdSet.size >= this.roster.length;
    if (isAllAlreadyLit) {
      this.showToast('全班星饰已全部点亮！本轮开启返场自由祈愿 ✦');
    }

    this.stage = 'cutscene';
    this.idleStage.classList.add('hidden');
    this.topHud.classList.add('is-dimmed');
    this.btnSkipCutscene.classList.remove('hidden');

    this.audio.playClick();
    this.audio.playWarpLaunch();

    const warpTier = 'wealth';

    this.scene.playPersonWarpCutscene(warpTier, {
      onTell: (tier) => {
        this.audio.playRarityTell(tier);
      },
      onImpact: (tier) => {
        this.audio.playImpactReveal(tier);
        this.drawUI.triggerScreenFlash(tier);
        this.litIdSet.add(member.id);
        this.scene.illuminateMember(member.id, true);
        this._updateCounts();
        this._persist();
      },
      onComplete: () => {
        this.btnSkipCutscene.classList.add('hidden');
        this.topHud.classList.remove('is-dimmed');
        this.stage = 'person-reveal';
        this.drawUI.showPersonReveal(member);
      },
    });
  }

  /**
   * STAGE 2-A: Invite chosen classmate to stage -> Deal 3 Mystery Fate Cards
   */
  enterTriSelectStage(member) {
    this.stage = 'tri-select';
    const usedCardIds = new Set((this.session.history || []).map((h) => h.card?.id).filter(Boolean));
    const trio = rollThreeFateCards(usedCardIds);
    this.drawUI.showTriSummonStage(member, trio);
  }

  recordCardDrawn(member, card) {
    this.stage = 'fortune-reveal';
    this.session.history = this.session.history || [];
    this.session.history.push({
      member,
      card,
      timestamp: Date.now(),
    });
    this._persist();
    this.hostUI.renderGallery(this.session.history);
  }

  returnToIdleTree() {
    this.stage = 'idle';
    this.idleStage.classList.remove('hidden');
    this.topHud.classList.remove('is-dimmed');
    this.topHud.classList.remove('is-shannon-minimal');
    this.scene.resetCameraToIdle();
  }

  async handleExportCard(member, card) {
    try {
      await exportFortuneCardPNG({
        member,
        card,
        classTitle: this.classTitleDisplay.textContent,
      });
      this.showToast(`已保存《${member.name} · ${card.title}》高清星卡 ✦`);
    } catch {
      this.showToast('保存星卡失败，请稍后重试');
    }
  }

  /**
   * GRAND FINALE: Light all 42 classmates -> Collapse & Supernova -> Pure 3D "SHANNON" (Zero captions/text!)
   */
  triggerFinaleCelebration() {
    if (this.stage === 'finale-cutscene') return;

    this.drawUI.hideAll();
    this.hostUI.close();
    this.toastBar.classList.remove('visible');
    clearTimeout(this.toastTimer);

    this.stage = 'finale-cutscene';
    this.idleStage.classList.add('hidden');
    this.btnSkipCutscene.classList.add('hidden');
    this.topHud.classList.add('is-dimmed');
    this.topHud.classList.remove('is-shannon-minimal');

    const unlitIds = this.roster.filter((m) => !this.litIdSet.has(m.id)).map((m) => m.id);

    this.scene.playShannonFinale(unlitIds, {
      onAwakenStart: () => {
        this.audio.playFinaleAwaken();
      },
      onStarLit: (id) => {
        this.litIdSet.add(id);
        this._updateCounts();
        this._persist();
      },
      onImplosionStart: () => {
        this.audio.playFinaleImplosion();
      },
      onDetonate: () => {
        this.drawUI.triggerScreenFlash('wealth');
      },
      onShannonFormed: () => {
        this.audio.playFinaleShannonChord();
      },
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
    this.stage = 'cutscene';
    this.topHud.classList.remove('is-shannon-minimal');
    this.topHud.classList.remove('is-dimmed');

    this.scene.morphBackToTree(() => {
      this.stage = 'idle';
      this.idleStage.classList.remove('hidden');
      this.hostUI.setShannonMode(false);
      if (onAfter) onAfter();
    });
  }

  captureSnapshot() {
    requestAnimationFrame(() => {
      try {
        const dataUrl = this.scene.captureSnapshotDataURL();
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = this.stage === 'shannon' ? 'SHANNON_2027_星海纪念.png' : '星海圣诞树_2027.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        this.showToast('已导出 16:9 纯净星海高清 PNG ✦');
      } catch {
        this.showToast('导出画面失败，请稍后重试');
      }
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
      if (!this.showStarLabels || (this.stage !== 'idle' && this.stage !== 'shannon')) {
        if (this.starLabelsLayer.childElementCount > 0) {
          this.starLabelsLayer.innerHTML = '';
        }
        return;
      }
      const projected = this.scene.getProjectedLitNodes();
      const html = projected
        .map(
          (p) =>
            `<div class="star-tag" style="transform: translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)">✦ ${p.name}</div>`
        )
        .join('');
      this.starLabelsLayer.innerHTML = html;
    };
    tick();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__astralApp = new AstralChristmasApp();
});

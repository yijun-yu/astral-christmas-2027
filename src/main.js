import { THEMES } from './data/themes.js';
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
import { HostPanelUI } from './ui/hostPanel.js';

/**
 * Main Application Orchestrator — ASTRAL EVE · 2027 Christmas Star-Wish Showcase
 */
class AstralChristmasApp {
  constructor() {
    this.roster = loadRoster();
    this.session = loadSessionState();
    this.litIdSet = new Set(this.session.litIds || []);
    this.demoMode = 'natural'; // 'natural' | 'force-gold' | 'force-prank' | 'force-purple' | 'force-teacher'
    this.stage = 'idle'; // 'idle' | 'cutscene' | 'person-reveal' | 'tri-select' | 'fortune-reveal'
    this.showStarLabels = false;
    this.toastTimer = null;

    // DOM references
    this.canvas = document.getElementById('webgl-canvas');
    this.idleStage = document.getElementById('idle-stage');
    this.idleTagline = document.getElementById('idle-theme-tagline');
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
    this.themeButtons = Array.from(document.querySelectorAll('.theme-btn'));
    this.starLabelsLayer = document.getElementById('star-labels-layer');
    this.toastBar = document.getElementById('toast-bar');

    // Initialize Engines
    const initialTheme = THEMES[this.session.themeId] ? this.session.themeId : 'astral';
    this.audio = new AstralAudioEngine();
    this.scene = new AstralTreeScene(this.canvas, initialTheme);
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
      onDemoModeChange: (mode) => {
        this.demoMode = mode;
        const labels = {
          natural: '已切换为正常随机模式',
          'force-gold': '演示模式：下次必出 ★★★★★ 欧皇金光',
          'force-prank': '演示模式：下次必出 ★★★★★ 导员歪卡彩蛋',
          'force-purple': '演示模式：下次必出 ★★★★ 日常玄学紫',
          'force-teacher': '演示模式：下次直接召唤 老师 / 辅导员彩金星轨',
        };
        this.showToast(labels[mode] || '演示模式已更新');
      },
      onApplyRoster: (rawText) => {
        const parsed = parseRosterText(rawText);
        if (parsed.length === 0) {
          this.showToast('名单不能为空，请至少输入一位同学姓名');
          return;
        }
        saveRosterText(rawText);
        this.roster = parsed;
        // Keep only lit IDs that still exist
        const validIds = new Set(parsed.map((m) => m.id));
        this.litIdSet = new Set([...this.litIdSet].filter((id) => validIds.has(id)));
        this.scene.rebuildStarNodes(this.roster, this.litIdSet);
        this._updateCounts();
        this._persist();
        this.showToast(`名单已更新（共 ${parsed.length} 位成员），圣树星饰已重新排布 ✦`);
      },
      onFinaleLightAll: () => this.triggerFinaleCelebration(),
      onResetSession: () => {
        this.litIdSet.clear();
        this.session.litIds = [];
        this.session.history = [];
        this.scene.rebuildStarNodes(this.roster, this.litIdSet);
        this._updateCounts();
        this.hostUI.renderGallery([]);
        this._persist();
        this.showToast('本场抽卡记录已重置，全班星饰回归待点亮状态');
      },
      onDownloadHistoryItem: (item) => this.handleExportCard(item.member, item.card),
    });

    this._applyTheme(initialTheme, false);
    this.classTitleDisplay.textContent = this.session.classTitle || '星穹圣树 · 班会祈愿台';
    this._updateCounts();
    this.hostUI.syncState({
      classTitle: this.classTitleDisplay.textContent,
      roster: this.roster,
      history: this.session.history || [],
      demoMode: this.demoMode,
    });

    this._bindControls();
    this._startStarLabelLoop();
  }

  _bindControls() {
    this.btnWishPerson.addEventListener('click', () => this.startPersonWish());
    this.btnSkipCutscene.addEventListener('click', () => this.scene.skipCutscene());

    this.themeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this._applyTheme(btn.dataset.themeId, true);
      });
    });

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
      this.hostUI.syncState({
        classTitle: this.classTitleDisplay.textContent,
        roster: this.roster,
        history: this.session.history || [],
        demoMode: this.demoMode,
      });
      this.hostUI.toggle();
    });

    // Presentation-friendly keyboard shortcuts (works cleanly with classroom clickers too!)
    window.addEventListener('keydown', (e) => {
      // Ignore shortcuts while typing in inputs/textareas
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') this.hostUI.close();
        return;
      }

      if (e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        this.hostUI.syncState({
          classTitle: this.classTitleDisplay.textContent,
          roster: this.roster,
          history: this.session.history || [],
          demoMode: this.demoMode,
        });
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

      if (e.code === 'Space') {
        e.preventDefault();
        if (this.stage === 'idle') {
          this.startPersonWish();
        } else if (this.stage === 'cutscene') {
          this.scene.skipCutscene();
        }
      } else if (e.key.toLowerCase() === 'm') {
        this.btnAudio.click();
      } else if (e.key.toLowerCase() === 'n') {
        this.btnToggleLabels.click();
      } else if (e.key.toLowerCase() === 'f') {
        this.btnFullscreen.click();
      }
    });
  }

  _applyTheme(themeId, animate = true) {
    const theme = THEMES[themeId];
    if (!theme) return;
    document.documentElement.setAttribute('data-theme', themeId);
    this.idleTagline.textContent = theme.tagline;
    this.themeButtons.forEach((b) => b.classList.toggle('active', b.dataset.themeId === themeId));
    this.scene.applyTheme(themeId, animate);
    this.session.themeId = themeId;
    this._persist();
  }

  _updateCounts() {
    this.litCountEl.textContent = String(this.litIdSet.size);
    this.totalCountEl.textContent = String(this.roster.length);
  }

  _persist() {
    this.session.litIds = [...this.litIdSet];
    saveSessionState(this.session);
  }

  _pickNextMember() {
    const unlit = this.roster.filter((m) => !this.litIdSet.has(m.id));
    const pool = unlit.length > 0 ? unlit : this.roster;

    // Demo override: pick a teacher or counselor immediately so user can test the prismatic cutscene!
    if (this.demoMode === 'force-teacher') {
      const specialsUnlit = pool.filter((m) => m.role !== 'student');
      const specialsAll = this.roster.filter((m) => m.role !== 'student');
      const targetPool = specialsUnlit.length > 0 ? specialsUnlit : specialsAll;
      if (targetPool.length > 0) {
        return targetPool[Math.floor(Math.random() * targetPool.length)];
      }
    }

    // If demo override is forcing a student card rarity, avoid picking teacher on that test pull
    if (this.demoMode.startsWith('force-') && this.demoMode !== 'force-teacher') {
      const students = pool.filter((m) => m.role === 'student');
      if (students.length > 0) {
        return students[Math.floor(Math.random() * students.length)];
      }
    }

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

    const warpTier = member.role !== 'student' ? 'teacher' : '5star';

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
    const trio = rollThreeFateCards(member, this.demoMode);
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

  triggerFinaleCelebration() {
    this.drawUI.hideAll();
    this.returnToIdleTree();
    const unlitIds = this.roster.filter((m) => !this.litIdSet.has(m.id)).map((m) => m.id);
    if (unlitIds.length === 0) {
      this.showToast('全班星饰均已璀璨点亮 ✦');
      this.audio.playFinaleChime();
      return;
    }
    this.audio.playFinaleChime();
    this.showToast('✦ 星海齐鸣 · 正在为全班点亮所有圣诞星饰 ✦');
    this.scene.playFinaleCelebration(unlitIds, (id) => {
      this.litIdSet.add(id);
      this._updateCounts();
      this._persist();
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
      if (!this.showStarLabels || this.stage !== 'idle') {
        if (this.starLabelsLayer.childElementCount > 0) {
          this.starLabelsLayer.innerHTML = '';
        }
        return;
      }
      const projected = this.scene.getProjectedLitNodes();
      // Keep DOM crisp by syncing label elements
      const html = projected
        .map(
          (p) =>
            `<div class="star-tag ${p.role !== 'student' ? 'is-special' : ''}" style="transform: translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)">✦ ${p.name}</div>`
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

import { RARITY_META } from '../data/cards.js';
import { DEFAULT_ROSTER_TEXT, formatRosterToText } from '../data/roster.js';

/**
 * Discreet Director / Host Control Panel (Shift + H or top-right gear button).
 * Allows editing the university class roster, triggering Demo Override modes so the user
 * can test every animation rarity immediately, lighting up the whole tree for the finale,
 * and re-downloading any previously drawn 2027 Fate Cards.
 */
export class HostPanelUI {
  constructor({
    onSaveTitle,
    onDemoModeChange,
    onApplyRoster,
    onFinaleLightAll,
    onResetSession,
    onDownloadHistoryItem,
  }) {
    this.modal = document.getElementById('host-modal');
    this.backdrop = document.getElementById('host-backdrop');
    this.btnClose = document.getElementById('btn-close-host');
    this.tabs = Array.from(document.querySelectorAll('.host-tab'));
    this.panes = Array.from(document.querySelectorAll('.host-tab-pane'));

    this.inputTitle = document.getElementById('input-class-title');
    this.btnSaveTitle = document.getElementById('btn-save-title');
    this.demoChips = Array.from(document.querySelectorAll('.demo-chip'));
    this.btnFinaleLightAll = document.getElementById('btn-finale-light-all');
    this.btnResetSession = document.getElementById('btn-reset-session');

    this.textareaRoster = document.getElementById('textarea-roster');
    this.btnApplyRoster = document.getElementById('btn-apply-roster');
    this.btnRestoreRoster = document.getElementById('btn-restore-default-roster');

    this.galleryCount = document.getElementById('gallery-count');
    this.galleryList = document.getElementById('gallery-list');

    this.callbacks = {
      onSaveTitle,
      onDemoModeChange,
      onApplyRoster,
      onFinaleLightAll,
      onResetSession,
      onDownloadHistoryItem,
    };

    this._bindEvents();
  }

  _bindEvents() {
    this.btnClose.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', () => this.close());

    this.tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        this.tabs.forEach((t) => t.classList.toggle('active', t === tab));
        this.panes.forEach((p) => p.classList.toggle('active', p.dataset.pane === target));
      });
    });

    this.btnSaveTitle.addEventListener('click', () => {
      const val = this.inputTitle.value.trim() || '星穹圣树 · 班会祈愿台';
      if (this.callbacks.onSaveTitle) this.callbacks.onSaveTitle(val);
    });

    this.demoChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        this.setDemoModeUI(chip.dataset.mode);
        if (this.callbacks.onDemoModeChange) this.callbacks.onDemoModeChange(chip.dataset.mode);
      });
    });

    this.btnFinaleLightAll.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onFinaleLightAll) this.callbacks.onFinaleLightAll();
    });

    this.btnResetSession.addEventListener('click', () => {
      if (this.callbacks.onResetSession) this.callbacks.onResetSession();
    });

    this.btnApplyRoster.addEventListener('click', () => {
      if (this.callbacks.onApplyRoster) this.callbacks.onApplyRoster(this.textareaRoster.value);
    });

    this.btnRestoreRoster.addEventListener('click', () => {
      this.textareaRoster.value = DEFAULT_ROSTER_TEXT;
      if (this.callbacks.onApplyRoster) this.callbacks.onApplyRoster(DEFAULT_ROSTER_TEXT);
    });
  }

  setDemoModeUI(mode) {
    this.demoChips.forEach((c) => c.classList.toggle('active', c.dataset.mode === mode));
  }

  syncState({ classTitle, roster, history, demoMode }) {
    this.inputTitle.value = classTitle;
    this.textareaRoster.value = formatRosterToText(roster);
    this.setDemoModeUI(demoMode);
    this.renderGallery(history);
  }

  renderGallery(history = []) {
    this.galleryCount.textContent = String(history.length);
    if (history.length === 0) {
      this.galleryList.innerHTML =
        '<div class="gallery-empty">尚未开启任何 2027 命定星卡，快去抽第一发吧 ✦</div>';
      return;
    }

    this.galleryList.innerHTML = history
      .slice()
      .reverse()
      .map((item, revIdx) => {
        const origIdx = history.length - 1 - revIdx;
        const meta = RARITY_META[item.card.rarity] || RARITY_META.gold;
        return `
          <div class="gallery-item ${meta.cssClass}">
            <img class="gallery-thumb" src="${item.card.art}" alt="${item.card.title}" />
            <div class="gallery-info">
              <div class="gallery-name">${item.member.name} <span class="gallery-role">${item.member.roleLabel}</span></div>
              <div class="gallery-card-title">《${item.card.title}》</div>
              <div class="gallery-meta">${meta.shortLabel} · ${item.card.pathCn}</div>
            </div>
            <button class="host-btn-sm gallery-dl-btn" data-idx="${origIdx}">导出 PNG</button>
          </div>
        `;
      })
      .join('');

    this.galleryList.querySelectorAll('.gallery-dl-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const item = history[idx];
        if (item && this.callbacks.onDownloadHistoryItem) {
          this.callbacks.onDownloadHistoryItem(item);
        }
      });
    });
  }

  isOpen() {
    return !this.modal.classList.contains('hidden');
  }

  open() {
    this.modal.classList.remove('hidden');
  }

  close() {
    this.modal.classList.add('hidden');
  }

  toggle() {
    if (this.isOpen()) this.close();
    else this.open();
  }
}

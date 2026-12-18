import { DEFAULT_ROSTER_TEXT, formatRosterToText } from '../data/roster.js';

export const DEFAULT_FINALE_HOTKEY = {
  code: 'KeyF',
  key: 'f',
  shiftKey: true,
  ctrlKey: false,
  altKey: false,
  label: 'Shift + F',
};

const MODIFIER_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
]);

function formatKeyCodeName(code, key) {
  if (code?.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code?.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code?.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  if (code === 'Space') return 'Space';
  if (code === 'Enter') return 'Enter';
  if (code === 'Backquote') return '`';
  if (code === 'Minus') return '-';
  if (code === 'Equal') return '=';
  if (code === 'BracketLeft') return '[';
  if (code === 'BracketRight') return ']';
  if (code === 'Semicolon') return ';';
  if (code === 'Quote') return "'";
  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  if (code === 'Slash') return '/';
  if (/^F\d{1,2}$/.test(code || '')) return code;
  if (key && key.length === 1) return key.toUpperCase();
  return key || code || '';
}

export function hotkeyFromEvent(e) {
  if (!e || MODIFIER_CODES.has(e.code)) return null;
  const parts = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  const mainName = formatKeyCodeName(e.code, e.key);
  if (!mainName) return null;
  parts.push(mainName);
  return {
    code: e.code || '',
    key: (e.key || '').toLowerCase(),
    shiftKey: !!e.shiftKey,
    ctrlKey: !!e.ctrlKey,
    altKey: !!e.altKey,
    label: parts.join(' + '),
  };
}

export function matchesHotkey(e, hk) {
  if (!hk) return false;
  if (!!e.shiftKey !== !!hk.shiftKey) return false;
  if (!!e.ctrlKey !== !!hk.ctrlKey) return false;
  if (!!e.altKey !== !!hk.altKey) return false;
  if (hk.code && e.code) return e.code === hk.code;
  return (e.key || '').toLowerCase() === (hk.key || '').toLowerCase();
}

/**
 * Discreet Director / Host Control Panel (Shift + H or top-right gear button).
 * Manages Difficulty Tiers, Classroom Big-Screen Quality Preset, Ship Respawn, Roster, and SHANNON Finale!
 */
export class HostPanelUI {
  constructor({
    onSaveTitle,
    onSelectDifficulty,
    onSelectQuality,
    onSnapPostcard,
    onSnapRaw,
    onTriggerEncounter,
    onTriggerExtreme,
    onWarpMars,
    onWarpSupernova,
    onWarpHelix,
    onResetShip,
    onApplyRoster,
    onFinaleLightAll,
    onMorphToTree,
    onUpdateFinaleHotkey,
    onResetSession,
    onOpenChange,
  }) {
    this.modal = document.getElementById('host-modal');
    this.backdrop = document.getElementById('host-backdrop');
    this.btnClose = document.getElementById('btn-close-host');
    this.tabs = Array.from(document.querySelectorAll('.host-tab'));
    this.panes = Array.from(document.querySelectorAll('.host-tab-pane'));

    this.inputTitle = document.getElementById('input-class-title');
    this.btnSaveTitle = document.getElementById('btn-save-title');
    this.diffChips = Array.from(document.querySelectorAll('.host-diff-chip'));
    this.qualityChips = Array.from(document.querySelectorAll('.host-quality-chip'));
    this.btnSnapPostcard = document.getElementById('btn-host-snap-postcard');
    this.btnSnapRaw = document.getElementById('btn-host-snap-raw');
    this.btnTriggerEvent = document.getElementById('btn-host-trigger-event');
    this.btnTriggerExtreme = document.getElementById('btn-host-trigger-extreme');
    this.btnWarpMars = document.getElementById('btn-host-warp-mars');
    this.btnWarpSupernova = document.getElementById('btn-host-warp-supernova');
    this.btnWarpHelix = document.getElementById('btn-host-warp-helix');
    this.btnResetShip = document.getElementById('btn-host-reset-ship');
    this.btnFinaleLightAll = document.getElementById('btn-finale-light-all');
    this.btnMorphToTree = document.getElementById('btn-morph-to-tree');
    this.btnResetSession = document.getElementById('btn-reset-session');

    this.finaleHotkeyDisplay = document.getElementById('finale-hotkey-display');
    this.helpFinaleKey = document.getElementById('help-finale-key');
    this.btnRecordFinaleKey = document.getElementById('btn-record-finale-key');
    this.btnResetFinaleKey = document.getElementById('btn-reset-finale-key');

    this.textareaRoster = document.getElementById('textarea-roster');
    this.btnApplyRoster = document.getElementById('btn-apply-roster');
    this.btnRestoreRoster = document.getElementById('btn-restore-default-roster');

    this.recordingHotkey = false;
    this._recordKeyHandler = null;

    this.callbacks = {
      onSaveTitle,
      onSelectDifficulty,
      onSelectQuality,
      onSnapPostcard,
      onSnapRaw,
      onTriggerEncounter,
      onTriggerExtreme,
      onWarpMars,
      onWarpSupernova,
      onWarpHelix,
      onResetShip,
      onApplyRoster,
      onFinaleLightAll,
      onMorphToTree,
      onUpdateFinaleHotkey,
      onResetSession,
      onOpenChange,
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
      const val = this.inputTitle.value.trim() || '流浪星海圣诞树 · 2027';
      if (this.callbacks.onSaveTitle) this.callbacks.onSaveTitle(val);
    });

    this.diffChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const diff = chip.dataset.diff;
        this._highlightDifficulty(diff);
        if (this.callbacks.onSelectDifficulty) this.callbacks.onSelectDifficulty(diff);
      });
    });

    this.qualityChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const q = chip.dataset.quality;
        this._highlightQuality(q);
        if (this.callbacks.onSelectQuality) this.callbacks.onSelectQuality(q);
      });
    });

    this.btnSnapPostcard?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onSnapPostcard) this.callbacks.onSnapPostcard();
    });

    this.btnSnapRaw?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onSnapRaw) this.callbacks.onSnapRaw();
    });

    this.btnTriggerEvent?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onTriggerEncounter) this.callbacks.onTriggerEncounter();
    });

    this.btnTriggerExtreme?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onTriggerExtreme) this.callbacks.onTriggerExtreme();
    });

    this.btnWarpMars?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onWarpMars) this.callbacks.onWarpMars();
    });

    this.btnWarpSupernova?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onWarpSupernova) this.callbacks.onWarpSupernova();
    });

    this.btnWarpHelix?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onWarpHelix) this.callbacks.onWarpHelix();
    });

    this.btnResetShip?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onResetShip) this.callbacks.onResetShip();
    });

    this.btnFinaleLightAll.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onFinaleLightAll) this.callbacks.onFinaleLightAll();
    });

    this.btnMorphToTree?.addEventListener('click', () => {
      this.close();
      if (this.callbacks.onMorphToTree) this.callbacks.onMorphToTree();
    });

    this.btnRecordFinaleKey?.addEventListener('click', () => {
      if (this.recordingHotkey) this._stopRecordingHotkey();
      else this._startRecordingHotkey();
    });

    this.btnResetFinaleKey?.addEventListener('click', () => {
      this._stopRecordingHotkey();
      const def = { ...DEFAULT_FINALE_HOTKEY };
      this._renderHotkey(def);
      if (this.callbacks.onUpdateFinaleHotkey) this.callbacks.onUpdateFinaleHotkey(def);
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

  _highlightDifficulty(diff) {
    this.diffChips.forEach((c) => c.classList.toggle('active', c.dataset.diff === diff));
  }

  _highlightQuality(q) {
    this.qualityChips.forEach((c) => c.classList.toggle('active', c.dataset.quality === q));
  }

  _startRecordingHotkey() {
    this._stopRecordingHotkey();
    this.recordingHotkey = true;
    this.btnRecordFinaleKey.classList.add('is-recording');
    this.btnRecordFinaleKey.textContent = '请按下新按键…';

    this._recordKeyHandler = (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        this._stopRecordingHotkey();
        return;
      }

      const hk = hotkeyFromEvent(e);
      if (!hk) return;

      if (hk.shiftKey && !hk.ctrlKey && !hk.altKey && hk.code === 'KeyH') {
        this.btnRecordFinaleKey.textContent = 'Shift+H 已保留，请换一键';
        return;
      }

      this._stopRecordingHotkey();
      this._renderHotkey(hk);
      if (this.callbacks.onUpdateFinaleHotkey) this.callbacks.onUpdateFinaleHotkey(hk);
    };

    window.addEventListener('keydown', this._recordKeyHandler, true);
  }

  _stopRecordingHotkey() {
    if (this._recordKeyHandler) {
      window.removeEventListener('keydown', this._recordKeyHandler, true);
      this._recordKeyHandler = null;
    }
    this.recordingHotkey = false;
    if (this.btnRecordFinaleKey) {
      this.btnRecordFinaleKey.classList.remove('is-recording');
      this.btnRecordFinaleKey.textContent = '设置快捷键';
    }
  }

  isRecordingHotkey() {
    return this.recordingHotkey;
  }

  _renderHotkey(hk) {
    const label = hk?.label || DEFAULT_FINALE_HOTKEY.label;
    if (this.finaleHotkeyDisplay) this.finaleHotkeyDisplay.textContent = label;
    if (this.helpFinaleKey) this.helpFinaleKey.textContent = label;
  }

  setShannonMode(isShannon) {
    if (this.btnMorphToTree) {
      this.btnMorphToTree.classList.toggle('hidden', !isShannon);
    }
  }

  syncState({ classTitle, roster, difficulty, quality, finaleHotkey, isShannonMode }) {
    this.inputTitle.value = classTitle;
    this.textareaRoster.value = formatRosterToText(roster);
    this._highlightDifficulty(difficulty);
    this._highlightQuality(quality);
    this._renderHotkey(finaleHotkey || DEFAULT_FINALE_HOTKEY);
    this.setShannonMode(!!isShannonMode);
  }

  isOpen() {
    return !this.modal.classList.contains('hidden');
  }

  open() {
    this.modal.classList.remove('hidden');
    if (this.callbacks.onOpenChange) this.callbacks.onOpenChange(true);
  }

  close() {
    this._stopRecordingHotkey();
    this.modal.classList.add('hidden');
    if (this.callbacks.onOpenChange) this.callbacks.onOpenChange(false);
  }

  toggle() {
    if (this.isOpen()) this.close();
    else this.open();
  }
}

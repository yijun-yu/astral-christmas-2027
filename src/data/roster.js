const STORAGE_KEY_ROSTER = 'astral_eve_2027_roster_v2';
const STORAGE_KEY_STATE = 'astral_eve_2027_session_v2';

/**
 * Class roster (44 members). Easily editable anytime in the Director Console (Shift + H).
 */
export const DEFAULT_ROSTER_TEXT = `段景瑞
张晗
唐潇然
丁梦琪
平薇祺
李根
李东城
汤汉林
杨洪睿
侯沛田
zero.
苏畅
徐晗偲
刘子薇
陈以诺
林江南
叶启睿
孟颖潞
汪知遥
林熙岱
刘逸辉
朱袁铭
徐胡凯
方孜
王嘉铭
李思治
余奕郡
董子墨
刘卓彦
王钊熙
杨海川
骆昱成
吴子妍
管云哲
安祯
魏翰林
姚扬
胡俊飞
徐书艺
陈源
方楚天
桑诺
李旻老师
赵天宇`;

export function parseRosterText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const seen = new Set();
  const roster = [];

  for (const name of lines) {
    if (!name || seen.has(name)) continue;
    seen.add(name);

    roster.push({
      id: `member_${roster.length}_${name}`,
      name,
    });
  }

  return roster;
}

export function formatRosterToText(roster) {
  return roster.map((m) => m.name).join('\n');
}

export function loadRoster() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_ROSTER);
    if (saved) {
      const parsed = parseRosterText(saved);
      if (parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return parseRosterText(DEFAULT_ROSTER_TEXT);
}

export function saveRosterText(rawText) {
  try {
    localStorage.setItem(STORAGE_KEY_ROSTER, rawText);
  } catch {
    // Ignore storage errors
  }
}

export function loadSessionState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STATE);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return {
    litIds: [],
    history: [],
    classTitle: '星穹圣树 · 班会祈愿台',
    themeId: 'astral',
  };
}

export function saveSessionState(state) {
  try {
    localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

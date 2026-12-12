const STORAGE_KEY_ROSTER = 'astral_eve_2027_roster_v1';
const STORAGE_KEY_STATE = 'astral_eve_2027_session_v1';

/**
 * Default sample university class roster (32 classmates + 1 辅导员 + 1 班主任).
 * Easily replaceable via the Director Console (Shift + H).
 */
export const DEFAULT_ROSTER_TEXT = `陈明远 [老师]
苏婉清 [辅导员]
林知夏
沈星河
周屿白
陆清晏
许嘉禾
温叙言
顾景行
江晚吟
宋祈安
程砚秋
谢辞盈
叶舒窈
唐子衿
秦墨轩
白露薇
傅时宴
苏念慈
纪明澈
夏知微
梁予安
徐青崖
何映雪
赵云舒
韩书瑶
吴承宇
郑思齐
冯锦年
蒋依依
高慕白
孙乐天
杨星眠
罗景川`;

export function parseRosterText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const seen = new Set();
  const roster = [];

  for (const line of lines) {
    let role = 'student';
    let roleLabel = '2027 幸运星';
    let name = line;

    if (/[\[【(（]\s*辅导员\s*[\]】)）]/.test(line)) {
      role = 'counselor';
      roleLabel = '特邀星使 · 辅导员';
      name = line.replace(/[\[【(（]\s*辅导员\s*[\]】)）]/g, '').trim();
    } else if (/[\[【(（]\s*(老师|班主任|导师)\s*[\]】)）]/.test(line)) {
      role = 'teacher';
      roleLabel = '特邀星使 · 老师';
      name = line.replace(/[\[【(（]\s*(老师|班主任|导师)\s*[\]】)）]/g, '').trim();
    }

    if (!name || seen.has(name)) continue;
    seen.add(name);

    roster.push({
      id: `member_${roster.length}_${name}`,
      name,
      role, // 'student' | 'counselor' | 'teacher'
      roleLabel,
    });
  }

  return roster;
}

export function formatRosterToText(roster) {
  return roster
    .map((m) => {
      if (m.role === 'counselor') return `${m.name} [辅导员]`;
      if (m.role === 'teacher') return `${m.name} [老师]`;
      return m.name;
    })
    .join('\n');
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

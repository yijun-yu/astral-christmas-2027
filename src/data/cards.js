/**
 * 2027 University Starlight Fortune Cards — 4 Equal-Prestige Celestial Domains.
 * Every classmate receives a full-prestige ceremonial 2027 Oracle Card;
 * domains differ by theme, humor, artwork, and warp light signature (zero "low-rarity" feel!).
 */

export const DOMAIN_META = {
  wisdom: {
    id: 'wisdom',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '✦ 学业星谕 · 智识命途',
    shortLabel: '学业星谕',
    cssClass: 'domain-wisdom',
    warpTier: 'wisdom',
    accentHex: '#8ce3ff',
    glowHex: 'rgba(125, 211, 252, 0.54)',
  },
  wealth: {
    id: 'wealth',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '✦ 财运星谕 · 丰饶命途',
    shortLabel: '财运星谕',
    cssClass: 'domain-wealth',
    warpTier: 'wealth',
    accentHex: '#ffd770',
    glowHex: 'rgba(255, 212, 102, 0.58)',
  },
  romance: {
    id: 'romance',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '✦ 奇遇星谕 · 同谐命途',
    shortLabel: '奇遇星谕',
    cssClass: 'domain-romance',
    warpTier: 'romance',
    accentHex: '#ffa3cf',
    glowHex: 'rgba(255, 163, 207, 0.54)',
  },
  elation: {
    id: 'elation',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '✦ 欢愉反转 · 特别彩蛋',
    shortLabel: '欢愉反转',
    cssClass: 'domain-elation',
    warpTier: 'elation',
    accentHex: '#ffa06b',
    glowHex: 'rgba(255, 148, 92, 0.56)',
  },
};

export const FORTUNE_CARDS = [
  // ============== 学业星谕 (Wisdom · Astral Sapphire-Gold) ==============
  {
    id: 'wisdom-exam-oracle',
    domain: 'wisdom',
    pathCn: '智识命途 · 学业',
    pathEn: 'ORACLE OF ERUDITION',
    title: '期末押题之神',
    hook: '“考前随手翻过的一页，次日原题重现”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '学业欧气', value: 99 },
      { name: '财运指数', value: 82 },
      { name: '奇遇心动', value: 76 },
      { name: '精力护盾', value: 91 },
    ],
    oracle:
      '2027 年的星轨将在考场为你打开「直觉外挂」。你随便划的那两道大题、睡前瞄了一眼的概念，大概率会原封不动端上试卷。别人靠死背，你靠和出题老师脑电波同频。',
    doText: '考前把笔记借给同桌共享一口好运',
    dontText: '考完谦虚地说“我好像全都不会”',
    special: null,
  },
  {
    id: 'wisdom-gpa-ascend',
    domain: 'wisdom',
    pathCn: '智识命途 · 学业',
    pathEn: 'ORACLE OF ERUDITION',
    title: '绩点暴走·星神眷顾',
    hook: '“平时分神秘拉满，查分瞬间灵魂升空”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '学业欧气', value: 98 },
      { name: '财运指数', value: 88 },
      { name: '奇遇心动', value: 78 },
      { name: '精力护盾', value: 86 },
    ],
    oracle:
      '教务系统刷新那一刻，你的 2027 成绩单将自带圣光滤镜。所有卡在 89 分边缘的课程都会触发隐藏向上取整机制，奖学金与深造红利正向你精准奔赴。',
    doText: '给过去一年努力的自己点一杯顶级奶茶',
    dontText: '在成绩公布前疯狂刷教务网制造焦虑',
    special: null,
  },
  {
    id: 'wisdom-ddl-escape',
    domain: 'wisdom',
    pathCn: '巡猎命途 · 学业',
    pathEn: 'ORACLE OF THE HUNT',
    title: 'DDL 死线逃生大师',
    hook: '“截止前 3 分钟完成史诗级输出，分数居然全班前十”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 93 },
      { name: '财运指数', value: 80 },
      { name: '奇遇心动', value: 77 },
      { name: '精力护盾', value: 97 },
    ],
    oracle:
      '拖延症在你身上不是缺点，而是终结技蓄力条！2027 年每当截稿倒计时进入最后两小时，你的大脑就会自动超频进入“心流态”，交出的成品连你自己回头看都忍不住惊叹。',
    doText: '写论文和 PPT 时每隔五分钟顺手 Ctrl+S',
    dontText: '距离 DDL 只剩 10 分钟才开始找参考文献',
    special: null,
  },
  {
    id: 'wisdom-library-throne',
    domain: 'wisdom',
    pathCn: '记忆命途 · 学业',
    pathEn: 'ORACLE OF REMEMBRANCE',
    title: '图书馆玄学占座王',
    hook: '“期末周人山人海，靠窗带插座的宝座永远为你留着”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 95 },
      { name: '财运指数', value: 81 },
      { name: '奇遇心动', value: 83 },
      { name: '精力护盾', value: 89 },
    ],
    oracle:
      '2027 年你将掌控「空间亲和力」：去图书馆正好有人起身让出靠窗插座座，自习室空调永远不冷不热，专注力一旦启动，效率直接翻倍。',
    doText: '带一瓶温水和一副好耳机，享受沉浸式学习',
    dontText: '刚找到黄金宝座就忍不住先刷四十分钟短视频',
    special: null,
  },
  {
    id: 'wisdom-dream-team',
    domain: 'wisdom',
    pathCn: '同谐命途 · 学业',
    pathEn: 'ORACLE OF HARMONY',
    title: '天选小组队友召唤术',
    hook: '“2027 所有小组作业远离摆烂，全员卷王默契带飞”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '学业欧气', value: 96 },
      { name: '财运指数', value: 84 },
      { name: '奇遇心动', value: 88 },
      { name: '精力护盾', value: 88 },
    ],
    oracle:
      '大学里最顶级的奢侈品不是豪车，而是靠谱的小组队友！2027 年无论随机分组还是自由组队，你遇到的都是消息秒回、PPT 做得像发布会、上台展示稳如泰山的神仙伙伴。',
    doText: '组队完成后夸一夸认真干活的队友们',
    dontText: '独自扛下所有工作却不好意思开口分工',
    special: null,
  },

  // ============== 财运星谕 (Wealth · Imperial Molten Gold) ==============
  {
    id: 'wealth-golden-koi',
    domain: 'wealth',
    pathCn: '丰饶命途 · 财运',
    pathEn: 'ORACLE OF ABUNDANCE',
    title: '暴富锦鲤·横财预备役',
    hook: '“抽奖必中、闲鱼秒出、钱包神秘增厚”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '学业欧气', value: 86 },
      { name: '财运指数', value: 100 },
      { name: '奇遇心动', value: 81 },
      { name: '精力护盾', value: 87 },
    ],
    oracle:
      '2027 财运星穹向你倾斜！从抢红包永远最佳手气，到竞赛奖金/兼职/实习津贴一路飙升，甚至连凑单满减都能精准卡到最低价。别问，问就是今年财神爷偏心你。',
    doText: '多参加转发抽奖、竞赛与一切有奖金的活动',
    dontText: '凌晨两点在购物软件里冲动清空购物车',
    special: '锦鲤光环：今晚坐你左右两边的同学，2027 财运同步 +15%！',
  },
  {
    id: 'wealth-zero-latency',
    domain: 'wealth',
    pathCn: '巡猎命途 · 财运',
    pathEn: 'ORACLE OF THE HUNT',
    title: '抢课抢票·零延迟之手',
    hook: '“热门公选课、演唱会前排与返乡高铁，点即所得”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '学业欧气', value: 91 },
      { name: '财运指数', value: 96 },
      { name: '奇遇心动', value: 84 },
      { name: '精力护盾', value: 90 },
    ],
    oracle:
      '当全校校园网在选课前 10 秒集体崩溃时，只有你的界面丝滑如星轨跃迁。2027 年所有限量席位、绝版周边、热门讲座和黄金时段车票，统统对你开启绿色通道。',
    doText: '主动帮好朋友抢一次演唱会或返乡车票',
    dontText: '明明秒抢成功却忘记在 15 分钟内付款',
    special: null,
  },
  {
    id: 'wealth-canteen-blessing',
    domain: 'wealth',
    pathCn: '丰饶命途 · 美食运',
    pathEn: 'ORACLE OF ABUNDANCE',
    title: '食堂手抖免疫体',
    hook: '“每一勺肉稳如磐石，隐藏加餐触发率 +88%”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '学业欧气', value: 85 },
      { name: '财运指数', value: 94 },
      { name: '奇遇心动', value: 84 },
      { name: '精力护盾', value: 92 },
    ],
    oracle:
      '2027 年你将被校园美食之神温柔偏爱：排队永远最快轮到你、最后一份招牌菜刚好留给你、外卖红包天天满额、聚餐永远不踩雷，每一顿都能吃出幸福感！',
    doText: '带室友去探索学校周边一家没吃过的新馆子',
    dontText: '晚上十一点半刷美食探店视频折磨自己',
    special: null,
  },

  // ============== 奇遇星谕 (Romance & Serendipity · Aurora Rose-Gold) ==============
  {
    id: 'romance-aurora-bridge',
    domain: 'romance',
    pathCn: '同谐命途 · 奇遇',
    pathEn: 'ORACLE OF HARMONY',
    title: '星河鹊桥·桃花预警',
    hook: '“2027 某场不期而遇，将在晚风或书香里悄然发生”',
    art: './art/art-gold-romance.jpg',
    stats: [
      { name: '学业欧气', value: 86 },
      { name: '财运指数', value: 84 },
      { name: '奇遇心动', value: 100 },
      { name: '精力护盾', value: 85 },
    ],
    oracle:
      '极光与玫瑰星尘正在你的 2027 命盘交汇！无论你现在期待脱单、还是希望身边的缘分持续升温，明年都会迎来高甜剧情。一次不经意的对视或拼桌，可能就是故事的开篇。',
    doText: '多去社团活动、操场夜跑和线下聚会露露脸',
    dontText: '面对心动信号却用“哈哈哈嗯嗯”终结聊天',
    special: '现场起哄提示：抽到此卡者，2027 脱单或发糖记得请全班喝饮料！',
  },
  {
    id: 'romance-luck-herald',
    domain: 'romance',
    pathCn: '存护命途 · 奇遇',
    pathEn: 'ORACLE OF PRESERVATION',
    title: '好运传递·星愿钦点官',
    hook: '“你不仅自带幸运光环，还能把 2027 好运亲自传给下一位”',
    art: './art/art-gold-romance.jpg',
    stats: [
      { name: '学业欧气', value: 93 },
      { name: '财运指数', value: 92 },
      { name: '奇遇心动', value: 95 },
      { name: '精力护盾', value: 94 },
    ],
    oracle:
      '你是 2027 年全班的「人型幸运图腾」。凡是和你一起组队、逛街、赶作业的人都会沾染顺风 Buff，你自己更是在关键节点总能逢凶化吉、贵人相助。',
    doText: '此刻大声送给台下某位好友一句 2027 祝福',
    dontText: '把这么顶的好运气藏着掖着不分享',
    special: '互动特权：你可以当场把「2027 逢考必过 Buff」隔空送给台下任意一位好友！',
  },
  {
    id: 'romance-midnight-muse',
    domain: 'romance',
    pathCn: '虚无命途 · 状态运',
    pathEn: 'ORACLE OF NIHILITY',
    title: '午夜灵感·发量守护者',
    hook: '“凌晨两点文思泉涌，且次日不长痘、黑眼圈免疫”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 89 },
      { name: '财运指数', value: 83 },
      { name: '奇遇心动', value: 91 },
      { name: '精力护盾', value: 100 },
    ],
    oracle:
      '别人通宵靠咖啡续命，你 2027 年自带夜间星光护盾：灵感总在夜深人静时精准降临，更令人羡慕的是你的状态与发量依然坚挺如初，早起气色依然在线。',
    doText: '偶尔尝试十一点半关灯睡觉，给自己一次惊喜',
    dontText: '边敷面膜边刷手机刷到凌晨三点',
    special: null,
  },

  // ============== 欢愉反转 (Elation · Playful Amber-Crimson Plot Twist) ==============
  {
    id: 'elation-reverse-jinx',
    domain: 'elation',
    pathCn: '欢愉命途 · 反转',
    pathEn: 'ORACLE OF ELATION',
    title: '水逆清零·反向毒奶契约',
    hook: '“这张欢愉星牌，替你把 2027 全年的小插曲一次性提前抵消完毕”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '学业欧气', value: 94 },
      { name: '财运指数', value: 91 },
      { name: '奇遇心动', value: 89 },
      { name: '精力护盾', value: 99 },
    ],
    oracle:
      '按宇宙守恒定律，今晚抽中「欢愉反转」的人，明年将彻底免疫所有外卖撒汤、忘带校园卡、踩点没赶上电梯与断网崩文档。2027 剩下的 365 天，全是顺风局！',
    doText: '潇洒接受全班的欢呼与掌声，好运守恒已生效',
    dontText: '再怀疑自己运气不好，你已经把小烦恼一次性清仓了',
    special: '欢愉赐福：2027 所有“差一点点”的瞬间，都将自动修正为刚刚好！',
  },
  {
    id: 'elation-morning-fold',
    domain: 'elation',
    pathCn: '欢愉命途 · 反转',
    pathEn: 'ORACLE OF ELATION',
    title: '早八时空折叠者',
    hook: '“以为抽中了免早八券？不，是 7:58 起床 8:00 优雅落座的神技”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '学业欧气', value: 90 },
      { name: '财运指数', value: 84 },
      { name: '奇遇心动', value: 82 },
      { name: '精力护盾', value: 100 },
    ],
    oracle:
      '你的 2027 闹钟将觉醒自我意识，虽然你依旧会在第 4 次贪睡后才睁眼，但每次冲出宿舍都能精准撞上绿灯、空电梯与老师刚转身写板书的完美一秒。',
    doText: '提前一晚把明天早八要穿的外套放在床头',
    dontText: '自信地把最后一个闹钟定在 7:59',
    special: '时空彩蛋：全年早八全勤达成率 +99.9%，且每次进门发型依然在线！',
  },
  {
    id: 'elation-spotlight-aura',
    domain: 'elation',
    pathCn: '秩序命途 · 反转',
    pathEn: 'ORACLE OF ORDER',
    title: '课堂点名·焦点光环',
    hook: '“以为躲在后排就能隐身？2027 你自带主角追光灯”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '学业欧气', value: 95 },
      { name: '财运指数', value: 85 },
      { name: '奇遇心动', value: 86 },
      { name: '精力护盾', value: 96 },
    ],
    oracle:
      '恭喜触发全班最欢乐的「主角光环」！2027 年无论随机提问还是活动抽签，你都极易被命运一眼锁定——但隐藏红利是：你每次被点到刚好都会答，而且所有评优与好机会也第一个想到你！',
    doText: '坦然微笑，享受全场目光聚焦的排面',
    dontText: '以为坐最后一排低头就能完美隐身',
    special: '反转红利：2027 课堂表现分与综合口碑暗中飙升，焦点即好运！',
  },
];

// Keep compatibility alias
export const RARITY_META = DOMAIN_META;

function pickRandom(arr, excludeIds = new Set()) {
  const pool = arr.filter((item) => !excludeIds.has(item.id));
  const target = pool.length > 0 ? pool : arr;
  return target[Math.floor(Math.random() * target.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Deals 3 distinct 2027 Fortune Cards from 3 different domains across slots I, II, III.
 */
export function rollThreeFateCards(_member, demoMode = 'natural') {
  const byDomain = {
    wisdom: FORTUNE_CARDS.filter((c) => c.domain === 'wisdom'),
    wealth: FORTUNE_CARDS.filter((c) => c.domain === 'wealth'),
    romance: FORTUNE_CARDS.filter((c) => c.domain === 'romance'),
    elation: FORTUNE_CARDS.filter((c) => c.domain === 'elation'),
  };

  if (demoMode.startsWith('force-')) {
    const domainKey = demoMode.replace('force-', '');
    const pool = byDomain[domainKey];
    if (pool && pool.length > 0) {
      const used = new Set();
      const c1 = pickRandom(pool, used); used.add(c1.id);
      const c2 = pickRandom(pool, used); used.add(c2.id);
      const c3 = pickRandom(pool, used);
      return [c1, c2, c3];
    }
  }

  // Pick 3 distinct domains randomly so each of I, II, III holds a completely different 2027 fortune flavor!
  const chosenDomains = shuffle(['wisdom', 'wealth', 'romance', 'elation']).slice(0, 3);
  return chosenDomains.map((d) => pickRandom(byDomain[d]));
}

/**
 * 2027 University Fortune Cards — Crisp, relatable, instant-laugh contemporary college copy.
 * Zero stiff HSR jargon; short enough to read in 2 seconds from the back row of a lecture hall.
 */

export const DOMAIN_META = {
  study: {
    id: 'study',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '学业运 · 2027',
    shortLabel: '学业运',
    cssClass: 'domain-wisdom',
    warpTier: 'wisdom',
    accentHex: '#8ce3ff',
    glowHex: 'rgba(125, 211, 252, 0.54)',
  },
  money: {
    id: 'money',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '财运 & 快乐 · 2027',
    shortLabel: '财运',
    cssClass: 'domain-wealth',
    warpTier: 'wealth',
    accentHex: '#ffd770',
    glowHex: 'rgba(255, 212, 102, 0.58)',
  },
  life: {
    id: 'life',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '人缘 & 桃花 · 2027',
    shortLabel: '人缘运',
    cssClass: 'domain-romance',
    warpTier: 'romance',
    accentHex: '#ffa3cf',
    glowHex: 'rgba(255, 163, 207, 0.54)',
  },
  twist: {
    id: 'twist',
    starsText: '✦ ✦ ✦ ✦ ✦',
    label: '特别彩蛋 · 2027',
    shortLabel: '彩蛋牌',
    cssClass: 'domain-elation',
    warpTier: 'elation',
    accentHex: '#ffa06b',
    glowHex: 'rgba(255, 148, 92, 0.56)',
  },
};

export const FORTUNE_CARDS = [
  // ============== 学业运 ==============
  {
    id: 'study-exam-guess',
    domain: 'study',
    pathCn: '学业运',
    pathEn: '2027 · STUDY LUCK',
    title: '期末押题王',
    hook: '“考前随便扫了一眼的那页，第二天原题见”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '绩点运', value: 99 },
      { name: '钱包厚度', value: 82 },
      { name: '桃花指数', value: 78 },
      { name: '精神状态', value: 94 },
    ],
    oracle:
      '2027 考场直觉直接拉满。别人背一整本书，你刚好瞄到老师出题的那两页，交卷的时候甚至有点想笑。',
    doText: '考前把笔记顺手借室友看看',
    dontText: '考完逢人就说“完了这次肯定挂”',
    special: null,
  },
  {
    id: 'study-gpa-boost',
    domain: 'study',
    pathCn: '学业运',
    pathEn: '2027 · STUDY LUCK',
    title: '平时分拉满',
    hook: '“卡在 89 分边缘的课，查分一看居然是 90”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '绩点运', value: 98 },
      { name: '钱包厚度', value: 88 },
      { name: '桃花指数', value: 80 },
      { name: '精神状态', value: 95 },
    ],
    oracle:
      '明年出分日就是你的快乐日。平时分和卷面分全都神秘偏高，刷新教务网那一秒直接原地起飞。',
    doText: '查完分给自己点一杯最贵的奶茶',
    dontText: '出分前每五分钟刷新一次教务系统',
    special: null,
  },
  {
    id: 'study-ddl-hero',
    domain: 'study',
    pathCn: '学业运',
    pathEn: '2027 · STUDY LUCK',
    title: 'DDL 战神',
    hook: '“截止前三分钟极限提交，分数居然班里前列”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '绩点运', value: 93 },
      { name: '钱包厚度', value: 80 },
      { name: '桃花指数', value: 77 },
      { name: '精神状态', value: 97 },
    ],
    oracle:
      '你不是拖延，你是在等最后两小时的爆发窗口。明年每一篇论文和 PPT 都能压线交出高质量成品。',
    doText: '写作业时每五分钟按一次 Ctrl+S',
    dontText: '只剩十分钟交稿才开始下载模板',
    special: null,
  },
  {
    id: 'study-library-seat',
    domain: 'study',
    pathCn: '学业运',
    pathEn: '2027 · STUDY LUCK',
    title: '图书馆永远有座',
    hook: '“期末周人山人海，靠窗带插座的座刚好空着”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '绩点运', value: 95 },
      { name: '钱包厚度', value: 81 },
      { name: '桃花指数', value: 83 },
      { name: '精神状态', value: 92 },
    ],
    oracle:
      '2027 走到哪都有你的黄金位置：一进自习室就有人收拾书包，空调不冷不热，坐下来居然真的学进去了。',
    doText: '带杯温水和耳机去自习',
    dontText: '刚占到绝佳座位先刷半小时手机',
    special: null,
  },
  {
    id: 'study-dream-team',
    domain: 'study',
    pathCn: '学业运',
    pathEn: '2027 · STUDY LUCK',
    title: '神仙队友',
    hook: '“2027 所有小组作业，遇到的全是靠谱大佬”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '绩点运', value: 96 },
      { name: '钱包厚度', value: 84 },
      { name: '桃花指数', value: 88 },
      { name: '精神状态', value: 98 },
    ],
    oracle:
      '大学最顶级的运气不是中彩票，是分组远离摆烂！明年队友消息秒回、分工自觉、上台展示稳如泰山。',
    doText: '展示完请靠谱队友喝瓶饮料',
    dontText: '不好意思催进度最后自己熬夜全包',
    special: null,
  },

  // ============== 财运 & 吃喝 ==============
  {
    id: 'money-rich-koi',
    domain: 'money',
    pathCn: '财运',
    pathEn: '2027 · WEALTH & JOY',
    title: '意外暴富',
    hook: '“抢红包常年最佳、闲鱼秒出、小钱莫名变多”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '绩点运', value: 86 },
      { name: '钱包厚度', value: 100 },
      { name: '桃花指数', value: 82 },
      { name: '精神状态', value: 96 },
    ],
    oracle:
      '2027 钱包自带回血机制。奖学金、竞赛奖金、兼职外快甚至凑单满减，今年财神爷明显更照顾你一点。',
    doText: '顺手参加各种抽奖和有奖金的比赛',
    dontText: '凌晨两点躺床上冲动清空购物车',
    special: '锦鲤外溢：今晚坐你左右两边的同学，2027 财运顺带沾光！',
  },
  {
    id: 'money-fast-hand',
    domain: 'money',
    pathCn: '手气运',
    pathEn: '2027 · WEALTH & JOY',
    title: '手速无敌',
    hook: '“热门公选课、演唱会和回家高铁，一点就中”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '绩点运', value: 91 },
      { name: '钱包厚度', value: 95 },
      { name: '桃花指数', value: 84 },
      { name: '精神状态', value: 94 },
    ],
    oracle:
      '当全校校园网在选课前十秒卡成 PPT 时，只有你丝滑抢进。明年所有限量票和好课，全对你开绿灯。',
    doText: '帮好朋友顺手抢一次演唱会或车票',
    dontText: '秒抢成功结果忘了在 15 分钟内付款',
    special: null,
  },
  {
    id: 'money-foodie-luck',
    domain: 'money',
    pathCn: '干饭运',
    pathEn: '2027 · WEALTH & JOY',
    title: '干饭锦鲤',
    hook: '“食堂阿姨手不抖，外卖红包天天大额”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '绩点运', value: 86 },
      { name: '钱包厚度', value: 93 },
      { name: '桃花指数', value: 85 },
      { name: '精神状态', value: 99 },
    ],
    oracle:
      '2027 被干饭之神重点照顾：排队最快、最后一份招牌菜刚好留给你、聚餐从不踩雷，吃得香还不怎么长胖。',
    doText: '拉着室友去探一家没吃过的新店',
    dontText: '半夜十一点半刷美食探店折磨自己',
    special: null,
  },

  // ============== 桃花 & 人缘 ==============
  {
    id: 'life-romance-coming',
    domain: 'life',
    pathCn: '桃花运',
    pathEn: '2027 · SERENDIPITY',
    title: '桃花要来了',
    hook: '“2027 某场不期而遇，说不定就在晚风或图书馆里”',
    art: './art/art-gold-romance.jpg',
    stats: [
      { name: '绩点运', value: 87 },
      { name: '钱包厚度', value: 85 },
      { name: '桃花指数', value: 100 },
      { name: '精神状态', value: 96 },
    ],
    oracle:
      '明年的人缘和心动指数双双拉满！无论是在等脱单，还是希望身边缘分升温，2027 都有让你嘴角上扬的新剧情。',
    doText: '多出门逛逛、多参加线下活动',
    dontText: '遇到心动对象用“哈哈哈嗯嗯”终结聊天',
    special: '全班见证：2027 要是真的脱单或发糖，记得请大家喝奶茶！',
  },
  {
    id: 'life-luck-sharer',
    domain: 'life',
    pathCn: '人缘运',
    pathEn: '2027 · SERENDIPITY',
    title: '人形锦鲤',
    hook: '“自己运气很顶，还能顺手带飞身边人”',
    art: './art/art-gold-romance.jpg',
    stats: [
      { name: '绩点运', value: 93 },
      { name: '钱包厚度', value: 92 },
      { name: '桃花指数', value: 95 },
      { name: '精神状态', value: 98 },
    ],
    oracle:
      '2027 你就是班里的好运发射器！跟你一起组队、逛街、赶车的人全跟着顺风顺水，关键时刻总有人帮你一把。',
    doText: '现在当场点名送给某位同学一句新年好运',
    dontText: '把这么好的运气藏着掖着不分享',
    special: '现场互动：可以把“2027 不挂科 Buff”当场隔空送给台下任意一位好友！',
  },
  {
    id: 'life-hair-shield',
    domain: 'life',
    pathCn: '状态运',
    pathEn: '2027 · SERENDIPITY',
    title: '熬夜不掉发',
    hook: '“凌晨两点思路最顺，第二天居然还不显疲惫”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '绩点运', value: 90 },
      { name: '钱包厚度', value: 84 },
      { name: '桃花指数', value: 91 },
      { name: '精神状态', value: 100 },
    ],
    oracle:
      '别人通宵全靠冰美式续命，你明年自带夜间护盾：灵感常在半夜上线，发量和气色却神奇地稳如泰山。',
    doText: '偶尔十一点半关灯睡个好觉',
    dontText: '边敷面膜边刷手机刷到凌晨三点',
    special: null,
  },

  // ============== 离谱彩蛋（轻松整活 + 暖心反转） ==============
  {
    id: 'twist-morning-sprint',
    domain: 'twist',
    pathCn: '彩蛋牌',
    pathEn: '2027 · PLOT TWIST',
    title: '早八卡点王',
    hook: '“没有免早八券，但获得 7:58 起床 8:00 落座神技”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '绩点运', value: 90 },
      { name: '钱包厚度', value: 85 },
      { name: '桃花指数', value: 82 },
      { name: '精神状态', value: 100 },
    ],
    oracle:
      '虽然明年大概率还是会按掉三个闹钟，但每次狂奔出门都精准撞上绿灯、空电梯和老师刚转身写板书的一秒。',
    doText: '睡前把明天要穿的外套先放床头',
    dontText: '自信地把最后一个闹钟定在 7:59',
    special: '彩蛋加成：全年早八极限卡点成功率 99.9%，且进门发型不乱！',
  },
  {
    id: 'twist-clear-badluck',
    domain: 'twist',
    pathCn: '彩蛋牌',
    pathEn: '2027 · PLOT TWIST',
    title: '水逆清零卡',
    hook: '“提前把 2027 全年的小倒霉一次性清仓”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '绩点运', value: 94 },
      { name: '钱包厚度', value: 91 },
      { name: '桃花指数', value: 89 },
      { name: '精神状态', value: 99 },
    ],
    oracle:
      '抽到这张反而最爽！今晚起自动免疫外卖洒汤、忘带校园卡、雨天没带伞和写一半崩文档，明年全程顺风局。',
    doText: '大大方方收下全班掌声，霉运已清空',
    dontText: '再吐槽自己手气非，小麻烦提前抵消完了',
    special: '反转加成：2027 所有“差一点点”的瞬间，都会自动变成刚刚好！',
  },
  {
    id: 'twist-class-spotlight',
    domain: 'twist',
    pathCn: '彩蛋牌',
    pathEn: '2027 · PLOT TWIST',
    title: '后排也藏不住',
    hook: '“以为坐最后一排就能隐身？明年自带主角追光灯”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '绩点运', value: 95 },
      { name: '钱包厚度', value: 86 },
      { name: '桃花指数', value: 87 },
      { name: '精神状态', value: 96 },
    ],
    oracle:
      '2027 课堂随机提问和活动抽签都很容易一眼锁定你——好消息是每次点到你刚好都会答，评优好事也第一个想到你！',
    doText: '坦然微笑，稳稳接住全场目光',
    dontText: '以为低头看桌肚老师就看不见你',
    special: '隐藏红利：2027 平时表现分和存在感悄悄拉满！',
  },
];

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
 * Pure natural random trio: deals 3 distinct 2027 Fortune Cards from 3 different themes across I, II, III.
 */
export function rollThreeFateCards() {
  const byDomain = {
    study: FORTUNE_CARDS.filter((c) => c.domain === 'study'),
    money: FORTUNE_CARDS.filter((c) => c.domain === 'money'),
    life: FORTUNE_CARDS.filter((c) => c.domain === 'life'),
    twist: FORTUNE_CARDS.filter((c) => c.domain === 'twist'),
  };

  const chosenDomains = shuffle(['study', 'money', 'life', 'twist']).slice(0, 3);
  return chosenDomains.map((d) => pickRandom(byDomain[d]));
}

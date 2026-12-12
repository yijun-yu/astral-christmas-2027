/**
 * 2027 University Fortune Cards Pool — HoYoverse Light-Cone & Path aesthetic
 * fused with sharp, affectionate university-life humor.
 */

export const RARITY_META = {
  gold: {
    stars: 5,
    starsText: '★★★★★',
    label: '★★★★★ · 顶级欧皇',
    shortLabel: '5★ 欧皇金',
    cssClass: 'rarity-gold',
    warpTier: '5star',
    accentHex: '#ffd770',
    glowHex: 'rgba(255, 209, 102, 0.58)',
  },
  prank: {
    stars: 5,
    starsText: '★★★★★',
    label: '★★★★★ · 歪卡彩蛋 · 宿命反转',
    shortLabel: '5★ 歪卡彩蛋',
    cssClass: 'rarity-prank',
    warpTier: 'prank',
    accentHex: '#ff9668',
    glowHex: 'rgba(255, 130, 92, 0.56)',
  },
  purple: {
    stars: 4,
    starsText: '★★★★',
    label: '★★★★ · 日常玄学',
    shortLabel: '4★ 玄学紫',
    cssClass: 'rarity-purple',
    warpTier: '4star',
    accentHex: '#c89bff',
    glowHex: 'rgba(186, 130, 255, 0.52)',
  },
  teacher: {
    stars: 5,
    starsText: '★ ★ ★ ★ ★',
    label: '★ 师长限定 · 彩金全班大赦 ★',
    shortLabel: '限定彩金',
    cssClass: 'rarity-teacher',
    warpTier: 'teacher',
    accentHex: '#ff94c8',
    glowHex: 'rgba(255, 194, 120, 0.68)',
  },
};

export const STUDENT_CARDS = [
  // ============== 5★ GOLD SSR (顶级欧皇) ==============
  {
    id: 'gold-scholar-exam',
    rarity: 'gold',
    pathCn: '智识命途',
    pathEn: 'PATH OF ERUDITION',
    title: '期末押题之神',
    hook: '“考前随手翻过的一页，次日原题重现”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '学业欧气', value: 99 },
      { name: '暴富指数', value: 78 },
      { name: '桃花波动', value: 66 },
      { name: '熬夜抗性', value: 91 },
    ],
    oracle:
      '2027 年的星轨将在考场为你打开「直觉外挂」。你随便划的那两道大题、睡前瞄了一眼的概念，大概率会原封不动端上试卷。别人靠背诵，你靠和出题老师脑电波同频。',
    doText: '考前把笔记借给同桌吸一口欧气',
    dontText: '考完谦虚地说“我好像全都不会”',
    special: null,
  },
  {
    id: 'gold-scholar-gpa',
    rarity: 'gold',
    pathCn: '智识命途',
    pathEn: 'PATH OF ERUDITION',
    title: '绩点暴走·星神眷顾',
    hook: '“平时分神秘拉满，查分瞬间灵魂升空”',
    art: './art/art-gold-scholar.jpg',
    stats: [
      { name: '学业欧气', value: 98 },
      { name: '暴富指数', value: 86 },
      { name: '桃花波动', value: 72 },
      { name: '熬夜抗性', value: 84 },
    ],
    oracle:
      '教务系统刷新那一刻，你的 2027 成绩单将自带圣光滤镜。所有卡在 89 分边缘的课程都会触发隐藏向上取整机制，奖学金与保研/深造红利正向你精准奔赴。',
    doText: '给过去一年努力的自己点一杯顶级奶茶',
    dontText: '在成绩公布前疯狂刷教务网制造焦虑',
    special: null,
  },
  {
    id: 'gold-wealth-koi',
    rarity: 'gold',
    pathCn: '丰饶命途',
    pathEn: 'PATH OF ABUNDANCE',
    title: '暴富锦鲤·横财预备役',
    hook: '“抽奖必中、闲鱼秒出、钱包神秘增厚”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '学业欧气', value: 80 },
      { name: '暴富指数', value: 100 },
      { name: '桃花波动', value: 74 },
      { name: '熬夜抗性', value: 82 },
    ],
    oracle:
      '2027 财运星穹向你倾斜！从抢红包永远最佳手气，到兼职/竞赛奖金/实习津贴一路飙升，甚至连凑单满减都能精准卡到最低价。别问，问就是今年财神爷偏心你。',
    doText: '多参加转发抽奖、竞赛与一切有奖金的活动',
    dontText: '凌晨两点在购物软件里冲动清空购物车',
    special: '锦鲤光环：今晚坐你左右两边的同学，2027 财运同步 +15%！',
  },
  {
    id: 'gold-wealth-speed',
    rarity: 'gold',
    pathCn: '巡猎命途',
    pathEn: 'PATH OF THE HUNT',
    title: '抢课抢票·零延迟之手',
    hook: '“热门公选课、演唱会前排与返乡高铁，点即所得”',
    art: './art/art-gold-wealth.jpg',
    stats: [
      { name: '学业欧气', value: 88 },
      { name: '暴富指数', value: 92 },
      { name: '桃花波动', value: 79 },
      { name: '熬夜抗性', value: 87 },
    ],
    oracle:
      '当全校校园网在选课前 10 秒集体崩溃时，只有你的界面丝滑如星轨跃迁。2027 年所有限量席位、绝版周边、热门讲座和黄金时段车票，统统对你开启绿色通道。',
    doText: '主动帮好朋友抢一次演唱会或返乡车票',
    dontText: '明明秒抢成功却忘记在 15 分钟内付款',
    special: null,
  },
  {
    id: 'gold-romance-aurora',
    rarity: 'gold',
    pathCn: '同谐命途',
    pathEn: 'PATH OF HARMONY',
    title: '星河鹊桥·桃花预警',
    hook: '“2027 某场不期而遇，将在晚风或书香里悄然发生”',
    art: './art/art-gold-romance.jpg',
    stats: [
      { name: '学业欧气', value: 83 },
      { name: '暴富指数', value: 81 },
      { name: '桃花波动', value: 100 },
      { name: '熬夜抗性', value: 76 },
    ],
    oracle:
      '极光与玫瑰星尘正在你的 2027 命盘交汇！无论你现在期待脱单、还是希望身边的缘分持续升温，明年都会迎来高甜剧情。一次不经意的对视或拼桌，可能就是故事的开篇。',
    doText: '多去社团活动、操场夜跑和线下聚会露露脸',
    dontText: '面对心动信号却用“哈哈哈嗯嗯”终结聊天',
    special: '现场起哄提示：抽到此卡者，2027 脱单或发糖记得请全班喝饮料！',
  },
  {
    id: 'gold-romance-pass',
    rarity: 'gold',
    pathCn: '存护命途',
    pathEn: 'PATH OF PRESERVATION',
    title: '好运传递·星愿钦点官',
    hook: '“你不仅自带欧皇光环，还能决定下一束星光落向谁”',
    art: './art/art-gold-romance.jpg',
    stats: [
      { name: '学业欧气', value: 93 },
      { name: '暴富指数', value: 90 },
      { name: '桃花波动', value: 88 },
      { name: '熬夜抗性', value: 92 },
    ],
    oracle:
      '你是 2027 年全班的「人型幸运图腾」。凡是和你一起组队、逛街、赶作业的人都会沾染顺风 Buff，你自己更是在关键节点总能逢凶化吉、贵人相助。',
    doText: '此刻在心里或大声送给某位同学一句 2027 祝福',
    dontText: '把这么顶的好运气藏着掖着不分享',
    special: '互动特权：如果你愿意，可以把「2027 免挂 Buff」当场送给台下任意一位好友！',
  },

  // ============== 5★ PRANK SSR (金光歪卡彩蛋 — 爆笑友好反转!) ==============
  {
    id: 'prank-counselor-gaze',
    rarity: 'prank',
    pathCn: '秩序命途 · 歪卡',
    pathEn: 'PATH OF ORDER · PLOT TWIST',
    title: '导员的凝视·秩序铁律',
    hook: '“金光万丈以为中了大奖，翻开竟是——来自导员的顶级关注”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '学业欧气', value: 94 },
      { name: '暴富指数', value: 72 },
      { name: '桃花波动', value: 60 },
      { name: '熬夜抗性', value: 96 },
    ],
    oracle:
      '恭喜触发全班稀有「出金歪卡」名场面！2027 年无论是班会签到、课堂前排还是随机查寝，你都将拥有极高的“被一眼锁定率”——但反面彩蛋是：所有评优、推免与好事，老师同样第一个想到你！',
    doText: '给辅导员发一条真诚的圣诞快乐，把凝视化作祝福',
    dontText: '以为坐最后一排低头就能完美隐身',
    special: '歪卡保底补偿：其实这才是隐藏真金——2027 综合测评与口碑暗中飙升！',
  },
  {
    id: 'prank-reverse-jinx',
    rarity: 'prank',
    pathCn: '欢愉命途 · 歪卡',
    pathEn: 'PATH OF ELATION · PLOT TWIST',
    title: '水逆清零·反向毒奶契约',
    hook: '“别慌！这张金光歪卡，替你提前吃掉了 2027 全年的小倒霉”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '学业欧气', value: 91 },
      { name: '暴富指数', value: 89 },
      { name: '桃花波动', value: 85 },
      { name: '熬夜抗性', value: 99 },
    ],
    oracle:
      '按宇宙守恒定律，今晚替大家扛下一发“歪卡”的人，明年将彻底免疫所有尴尬社死、外卖撒汤、忘带校园卡与断网崩文档。2027 剩下的 365 天，全是顺风局！',
    doText: '潇洒接受全班的欢呼与掌声，欧气守恒已生效',
    dontText: '再怀疑自己是非酋，你已经把霉运一次性清仓了',
    special: '欢愉赐福：2027 所有“差一点点”的瞬间，都将自动修正为刚刚好！',
  },
  {
    id: 'prank-morning-class',
    rarity: 'prank',
    pathCn: '存护命途 · 歪卡',
    pathEn: 'PATH OF PRESERVATION · TWIST',
    title: '早八时空折叠者',
    hook: '“以为抽中了免早八券？不，是 7:58 起床 8:00 优雅落座的神技”',
    art: './art/art-prank-counselor.jpg',
    stats: [
      { name: '学业欧气', value: 86 },
      { name: '暴富指数', value: 79 },
      { name: '桃花波动', value: 74 },
      { name: '熬夜抗性', value: 100 },
    ],
    oracle:
      '你的 2027 闹钟将觉醒自我意识，虽然你依旧会在第 4 次贪睡后才睁眼，但每次冲出宿舍都能精准撞上绿灯、空电梯与老师刚转身写板书的完美一秒。',
    doText: '提前一晚把明天早八要穿的外套放在床头',
    dontText: '自信地把最后一个闹钟定在 7:59',
    special: '时空彩蛋：全年早八全勤达成率 +99.9%，且每次进门发型依然在线！',
  },

  // ============== 4★ PURPLE SR (日常玄学) ==============
  {
    id: 'purple-ddl-master',
    rarity: 'purple',
    pathCn: '巡猎命途',
    pathEn: 'PATH OF THE HUNT',
    title: 'DDL 死线逃生大师',
    hook: '“截止前 3 分钟完成史诗级输出，分数居然全班前十”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 89 },
      { name: '暴富指数', value: 74 },
      { name: '桃花波动', value: 70 },
      { name: '熬夜抗性', value: 97 },
    ],
    oracle:
      '拖延症在你身上不是缺点，而是蓄力条！2027 年每当截稿倒计时进入最后两小时，你的大脑就会自动超频进入“心流态”，交出的成品连你自己回头看都忍不住惊叹。',
    doText: '写论文和 PPT 时记得每隔五分钟顺手 Ctrl+S',
    dontText: '在距离 DDL 只剩 10 分钟时才开始找参考资料',
    special: null,
  },
  {
    id: 'purple-canteen',
    rarity: 'purple',
    pathCn: '丰饶命途',
    pathEn: 'PATH OF ABUNDANCE',
    title: '食堂手抖免疫体',
    hook: '“每一勺肉稳如磐石，隐藏加餐触发率 +88%”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 82 },
      { name: '暴富指数', value: 85 },
      { name: '桃花波动', value: 77 },
      { name: '熬夜抗性', value: 80 },
    ],
    oracle:
      '2027 年你将被校园美食之神温柔偏爱：排队永远最快轮到你、最后一份招牌菜刚好留给你、外卖红包天天满额、聚餐永远不踩雷，每一顿都能吃出幸福感！',
    doText: '带室友去探索学校周边一家没吃过的新馆子',
    dontText: '晚上十一点半刷美食探店视频折磨自己',
    special: null,
  },
  {
    id: 'purple-midnight-aura',
    rarity: 'purple',
    pathCn: '虚无命途',
    pathEn: 'PATH OF NIHILITY',
    title: '午夜灵感·发量守护者',
    hook: '“凌晨两点文思泉涌，且次日不长痘、黑眼圈免疫”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 85 },
      { name: '暴富指数', value: 78 },
      { name: '桃花波动', value: 84 },
      { name: '熬夜抗性', value: 98 },
    ],
    oracle:
      '别人通宵靠咖啡续命，你 2027 年自带夜间星光护盾：灵感总在夜深人静时精准降临，更令人嫉妒的是你的状态与发量依然坚挺如初，早起气色依然在线。',
    doText: '偶尔尝试十一点半关灯睡觉，给自己一次惊喜',
    dontText: '边敷面膜边刷手机刷到凌晨三点',
    special: null,
  },
  {
    id: 'purple-library-throne',
    rarity: 'purple',
    pathCn: '记忆命途',
    pathEn: 'PATH OF REMEMBRANCE',
    title: '图书馆玄学占座王',
    hook: '“期末周人山人海，靠窗带插座的宝座永远为你留着”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 91 },
      { name: '暴富指数', value: 76 },
      { name: '桃花波动', value: 78 },
      { name: '熬夜抗性', value: 86 },
    ],
    oracle:
      '2027 年你将掌控「空间亲和力」：去图书馆正好有人起身让出靠窗插座座，自习室空调永远不冷不热，专注力一旦启动，效率直接翻倍。',
    doText: '带一瓶温水和一副好耳机，享受沉浸式学习',
    dontText: '刚找到黄金宝座就忍不住先刷四十分钟短视频',
    special: null,
  },
  {
    id: 'purple-teammates',
    rarity: 'purple',
    pathCn: '同谐命途',
    pathEn: 'PATH OF HARMONY',
    title: '天选小组队友召唤术',
    hook: '“2027 所有小组作业远离摆烂，全员卷王默契带飞”',
    art: './art/art-purple-campus.jpg',
    stats: [
      { name: '学业欧气', value: 92 },
      { name: '暴富指数', value: 80 },
      { name: '桃花波动', value: 86 },
      { name: '熬夜抗性', value: 83 },
    ],
    oracle:
      '大学里最顶级的奢侈品不是豪车，而是靠谱的小组队友！2027 年无论随机分组还是自由组队，你遇到的都是回复秒回、PPT 做得像发布会、上台展示稳如老狗的神仙伙伴。',
    doText: '组队完成后夸一夸认真干活的队友们',
    dontText: '独自扛下所有工作却不好意思开口分工',
    special: null,
  },
];

export const TEACHER_CARDS = {
  counselor: [
    {
      id: 'teacher-counselor-grand',
      rarity: 'teacher',
      pathCn: '群星加冕 · 辅导员限定',
      pathEn: 'CROWN OF CONSTELLATIONS',
      title: '伯利恒穹顶·全班大赦令',
      hook: '“星雨倾城而下，守护全班 2027 岁岁平安、万事顺意”',
      art: './art/art-teacher-blessing.jpg',
      stats: [
        { name: '全班欧气', value: 100 },
        { name: '学业加护', value: 100 },
        { name: '幸福指数', value: 100 },
        { name: '星辉凝聚', value: 100 },
      ],
      oracle:
        '感谢辅导员过去一年无微不至的陪伴与守望！这一刻点亮的不是一颗星，而是整片属于我们班的夜空。愿辅导员 2027 工作顺心、少加班多欢笑，也愿全班同学不挂科、无烦恼、奔赴山海！',
      doText: '全场起立或鼓掌，向辛苦的辅导员说一声圣诞快乐',
      dontText: '以后在群里发重要通知时忘记回复“收到”',
      special: '师长全班 Buff 已激活：2027 全员平安顺遂 · 逢考必过 · 彩金星雨降临！',
    },
    {
      id: 'teacher-counselor-warm',
      rarity: 'teacher',
      pathCn: '温情守望 · 辅导员限定',
      pathEn: 'AURORA GUARDIANSHIP',
      title: '极光护航·青春领路人',
      hook: '“万千繁星奔赴远方，身后总有一盏温暖不灭的灯”',
      art: './art/art-teacher-blessing.jpg',
      stats: [
        { name: '全班欧气', value: 100 },
        { name: '学业加护', value: 99 },
        { name: '幸福指数', value: 100 },
        { name: '星辉凝聚', value: 100 },
      ],
      oracle:
        '从繁杂琐碎的日常点滴到人生选择的十字路口，辅导员始终是全班最安心的后盾。祝辅导员 2027 眼里有光、步履轻盈，也祝我们班每一颗星都在新的一年闪闪发亮！',
      doText: '和全班一起定格一张 2026 圣诞星穹大合照',
      dontText: '把还没说出口的感谢一直藏在心里',
      special: '师长全班 Buff 已激活：2027 全班好运 +100%，所有心愿悉数回响！',
    },
    {
      id: 'teacher-counselor-joy',
      rarity: 'teacher',
      pathCn: '欢愉盛典 · 辅导员限定',
      pathEn: 'FESTIVAL OF STARLIGHT',
      title: '星海欢聚·无忧嘉年华',
      hook: '“今夜不谈压力与焦虑，只愿此刻欢声响彻冬夜”',
      art: './art/art-teacher-blessing.jpg',
      stats: [
        { name: '全班欧气', value: 100 },
        { name: '学业加护', value: 98 },
        { name: '幸福指数', value: 100 },
        { name: '星辉凝聚', value: 100 },
      ],
      oracle:
        '特别星轨为辅导员点亮！2027 年愿所有表格一次过、所有学生省心又争气，班级荣誉满载而归，每一天都像今晚的星穹圣树一样绚烂耀眼！',
      doText: '请辅导员现场送出一条给全班的 2027 独家祝福',
      dontText: '今晚还没拍够照就散场',
      special: '师长全班 Buff 已激活：全班期末复习效率 ×200%！',
    },
  ],
  teacher: [
    {
      id: 'teacher-mentor-grand',
      rarity: 'teacher',
      pathCn: '智识穹顶 · 师长限定',
      pathEn: 'ZENITH OF WISDOM',
      title: '星海领航·满堂星辉',
      hook: '“以灯传灯，心灯不灭；点亮圣树顶星，照见满班锦绣前程”',
      art: './art/art-teacher-blessing.jpg',
      stats: [
        { name: '全班欧气', value: 100 },
        { name: '学业加护', value: 100 },
        { name: '幸福指数', value: 100 },
        { name: '星辉凝聚', value: 100 },
      ],
      oracle:
        '向敬爱的老师致以最诚挚的圣诞祝福！感谢您这一年的悉心指点与倾囊相授。愿您 2027 桃李芬芳、科研教学双丰收、身体健康常欢愉；愿全班承您星火，在新的一年乘风破浪、未来可期！',
      doText: '全场掌声献给敬爱的老师，聆听老师的 2027 寄语',
      dontText: '忘记把课堂上的闪光点带进未来的广阔世界',
      special: '师长全班 Buff 已激活：圣树顶星升华！全班 2027 智识满溢、理想皆成真！',
    },
    {
      id: 'teacher-mentor-dawn',
      rarity: 'teacher',
      pathCn: '星辰启明 · 师长限定',
      pathEn: 'MORNING STAR LEGACY',
      title: '启明之冠·学海长明',
      hook: '“春风化雨润无声，星光不负赶路人”',
      art: './art/art-teacher-blessing.jpg',
      stats: [
        { name: '全班欧气', value: 100 },
        { name: '学业加护', value: 100 },
        { name: '幸福指数', value: 100 },
        { name: '星辉凝聚', value: 100 },
      ],
      oracle:
        '圣树之巅因老师而辉映彩金光芒！祝老师 2027 岁岁康宁、诸事顺遂、所育英才皆成栋梁；全班同学也将带着这份星光祝福，大步迈向崭新的 2027！',
      doText: '请老师点击保存这张全班专属的 2027 星辉纪念卡',
      dontText: '错过今夜这份专属于我们班的温暖瞬间',
      special: '师长全班 Buff 已激活：2027 全班逢考高分、竞赛硕果累累！',
    },
    {
      id: 'teacher-mentor-eternal',
      rarity: 'teacher',
      pathCn: '群星共鸣 · 师长限定',
      pathEn: 'ETERNAL SYMPHONY',
      title: '穹顶圣颂·岁月如歌',
      hook: '“山高水长有时尽，唯我师恩日月长”',
      art: './art/art-teacher-blessing.jpg',
      stats: [
        { name: '全班欧气', value: 100 },
        { name: '学业加护', value: 100 },
        { name: '幸福指数', value: 100 },
        { name: '星辉凝聚', value: 100 },
      ],
      oracle:
        '彩金星雨洒满冬夜教室！愿老师在即将到来的 2027 年收获满满的喜悦与回响，工作之余多一份从容与惬意，也祝全班在老师的指引下光芒万丈！',
      doText: '把最热烈的掌声与欢呼送给敬爱的老师',
      dontText: '忘记新的一年继续发光发热',
      special: '师长全班 Buff 已激活：全班 2027 鸿运当头、星途坦荡！',
    },
  ],
};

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
 * Generates a curated trio of hidden fate cards for the 3-card selection stage (`I`, `II`, `III`).
 * Ensures dramatic contrast every single round so "Peek what you missed" is always fun!
 */
export function rollThreeFateCards(member, demoMode = 'natural') {
  if (member.role === 'counselor') {
    return shuffle(TEACHER_CARDS.counselor);
  }
  if (member.role === 'teacher') {
    return shuffle(TEACHER_CARDS.teacher);
  }

  const golds = STUDENT_CARDS.filter((c) => c.rarity === 'gold');
  const pranks = STUDENT_CARDS.filter((c) => c.rarity === 'prank');
  const purples = STUDENT_CARDS.filter((c) => c.rarity === 'purple');

  // If director activated a Demo Override so the user can preview a specific animation immediately:
  if (demoMode === 'force-gold') {
    const g1 = pickRandom(golds);
    const g2 = pickRandom(golds, new Set([g1.id]));
    const g3 = pickRandom(golds, new Set([g1.id, g2.id]));
    return [g1, g2, g3];
  }
  if (demoMode === 'force-prank') {
    return shuffle(pranks);
  }
  if (demoMode === 'force-purple') {
    const p1 = pickRandom(purples);
    const p2 = pickRandom(purples, new Set([p1.id]));
    const p3 = pickRandom(purples, new Set([p1.id, p2.id]));
    return [p1, p2, p3];
  }

  // Natural balanced trio: always includes 1 Gold SSR + 1 Purple SR + 1 Wildcard (45% Prank Twist, 35% Gold, 20% Purple)
  const used = new Set();
  const c1 = pickRandom(golds, used);
  used.add(c1.id);

  const c2 = pickRandom(purples, used);
  used.add(c2.id);

  const roll = Math.random();
  let c3;
  if (roll < 0.48) {
    c3 = pickRandom(pranks, used);
  } else if (roll < 0.80) {
    c3 = pickRandom(golds, used);
  } else {
    c3 = pickRandom(purples, used);
  }

  return shuffle([c1, c2, c3]);
}

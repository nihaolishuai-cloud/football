/**
 * PitchPulse U25 — 全球25岁以下足球运动员核心数据库 (2026/27 赛季)
 * 覆盖六大洲、17个联赛、42+家俱乐部、64名全球严格25岁以下(出生日期 >= 2002-01-01)球员
 * 包含基础档案、赛季技术统计、六维能力值、近期5场2026/27赛季比赛记录、潜力评估及转会/薪资预算参数
 */
(function (global) {
  'use strict';

  const CLUB_META = {
    '巴塞罗那': { en: 'FC Barcelona', league: '西甲', continent: '欧洲', color: '#a50044', accent: '#004d98', tier: '豪门' },
    '皇家马德里': { en: 'Real Madrid', league: '西甲', continent: '欧洲', color: '#e2e8f0', accent: '#f59e0b', tier: '豪门' },
    '毕尔巴鄂竞技': { en: 'Athletic Club', league: '西甲', continent: '欧洲', color: '#dc2626', accent: '#f8fafc', tier: '欧战劲旅' },
    '马德里竞技': { en: 'Atlético Madrid', league: '西甲', continent: '欧洲', color: '#cb3524', accent: '#272e61', tier: '豪门' },
    '切尔西': { en: 'Chelsea', league: '英超', continent: '欧洲', color: '#034694', accent: '#60a5fa', tier: '豪门' },
    '阿森纳': { en: 'Arsenal', league: '英超', continent: '欧洲', color: '#ef0107', accent: '#fbbf24', tier: '豪门' },
    '利物浦': { en: 'Liverpool', league: '英超', continent: '欧洲', color: '#c8102e', accent: '#00b2a9', tier: '豪门' },
    '曼联': { en: 'Manchester United', league: '英超', continent: '欧洲', color: '#da291c', accent: '#fbe122', tier: '豪门' },
    '曼城': { en: 'Manchester City', league: '英超', continent: '欧洲', color: '#6cabdd', accent: '#1c2c5b', tier: '豪门' },
    '托特纳姆热刺': { en: 'Tottenham Hotspur', league: '英超', continent: '欧洲', color: '#cbd5e1', accent: '#132257', tier: '欧战劲旅' },
    '布莱顿': { en: 'Brighton & Hove Albion', league: '英超', continent: '欧洲', color: '#0057b8', accent: '#38bdf8', tier: '黑马青训' },
    '阿斯顿维拉': { en: 'Aston Villa', league: '英超', continent: '欧洲', color: '#670e36', accent: '#95bfe5', tier: '欧战劲旅' },
    '伯恩茅斯': { en: 'AFC Bournemouth', league: '英超', continent: '欧洲', color: '#da291c', accent: '#111827', tier: '黑马青训' },
    '拜仁慕尼黑': { en: 'Bayern Munich', league: '德甲', continent: '欧洲', color: '#dc052d', accent: '#0066b2', tier: '豪门' },
    '多特蒙德': { en: 'Borussia Dortmund', league: '德甲', continent: '欧洲', color: '#fde100', accent: '#111827', tier: '欧战劲旅' },
    'RB莱比锡': { en: 'RB Leipzig', league: '德甲', continent: '欧洲', color: '#dd0741', accent: '#f8fafc', tier: '欧战劲旅' },
    '斯图加特': { en: 'VfB Stuttgart', league: '德甲', continent: '欧洲', color: '#e32219', accent: '#f1f5f9', tier: '欧战劲旅' },
    '巴黎圣日耳曼': { en: 'Paris Saint-Germain', league: '法甲', continent: '欧洲', color: '#004170', accent: '#da291c', tier: '豪门' },
    '摩纳哥': { en: 'AS Monaco', league: '法甲', continent: '欧洲', color: '#e51b22', accent: '#f8fafc', tier: '黑马青训' },
    '图卢兹': { en: 'Toulouse FC', league: '法甲', continent: '欧洲', color: '#5f259f', accent: '#a855f7', tier: '黑马青训' },
    '尤文图斯': { en: 'Juventus', league: '意甲', continent: '欧洲', color: '#e2e8f0', accent: '#334155', tier: '豪门' },
    'AC米兰': { en: 'AC Milan', league: '意甲', continent: '欧洲', color: '#fb090b', accent: '#18181b', tier: '豪门' },
    '科莫': { en: 'Como 1907', league: '意甲', continent: '欧洲', color: '#0062b1', accent: '#38bdf8', tier: '黑马青训' },
    '佛罗伦萨': { en: 'Fiorentina', league: '意甲', continent: '欧洲', color: '#6b21a8', accent: '#c084fc', tier: '欧战劲旅' },
    '罗马': { en: 'AS Roma', league: '意甲', continent: '欧洲', color: '#8e1f2f', accent: '#f0bc42', tier: '欧战劲旅' },
    '亚特兰大': { en: 'Atalanta', league: '意甲', continent: '欧洲', color: '#1e71b8', accent: '#0f172a', tier: '欧战劲旅' },
    '葡萄牙体育': { en: 'Sporting CP', league: '葡超', continent: '欧洲', color: '#008057', accent: '#34d399', tier: '黑马青训' },
    '本菲卡': { en: 'SL Benfica', league: '葡超', continent: '欧洲', color: '#e83030', accent: '#fef08a', tier: '黑马青训' },
    '波尔图': { en: 'FC Porto', league: '葡超', continent: '欧洲', color: '#00428c', accent: '#38bdf8', tier: '黑马青训' },
    '阿贾克斯': { en: 'Ajax', league: '荷甲', continent: '欧洲', color: '#d2122e', accent: '#f8fafc', tier: '黑马青训' },
    'PSV埃因霍温': { en: 'PSV Eindhoven', league: '荷甲', continent: '欧洲', color: '#ed1c24', accent: '#fbbf24', tier: '欧战劲旅' },
    '萨尔茨堡红牛': { en: 'RB Salzburg', league: '奥超', continent: '欧洲', color: '#cc072e', accent: '#fbbf24', tier: '黑马青训' },
    '斯托克城': { en: 'Stoke City', league: '英冠', continent: '欧洲', color: '#e03a3e', accent: '#f8fafc', tier: '潜力舞台' },
    '帕尔梅拉斯': { en: 'Palmeiras', league: '巴甲', continent: '南美洲', color: '#006437', accent: '#4ade80', tier: '南美豪门' },
    '科林蒂安': { en: 'Corinthians', league: '巴甲', continent: '南美洲', color: '#d4d4d8', accent: '#dc2626', tier: '南美豪门' },
    '巴西国际': { en: 'Internacional', league: '巴甲', continent: '南美洲', color: '#e5050f', accent: '#f8fafc', tier: '南美豪门' },
    '蒂格雷': { en: 'CA Tigre', league: '阿甲', continent: '南美洲', color: '#004c97', accent: '#ef4444', tier: '潜力舞台' },
    '萨斯菲尔德': { en: 'Vélez Sarsfield', league: '阿甲', continent: '南美洲', color: '#0055a4', accent: '#38bdf8', tier: '南美豪门' },
    '浙江FC': { en: 'Zhejiang FC', league: '中超', continent: '亚洲', color: '#008c45', accent: '#4ade80', tier: '中超劲旅' },
    '上海海港': { en: 'Shanghai Port', league: '中超', continent: '亚洲', color: '#c8102e', accent: '#fbbf24', tier: '中超豪门' },
    '成都蓉城': { en: 'Chengdu Rongcheng', league: '中超', continent: '亚洲', color: '#d91e2a', accent: '#fb923c', tier: '中超劲旅' },
    '深圳新鹏城': { en: 'Shenzhen Peng City', league: '中超', continent: '亚洲', color: '#0284c7', accent: '#38bdf8', tier: '中超新锐' },
    'FC东京': { en: 'FC Tokyo', league: 'J1联赛', continent: '亚洲', color: '#003da5', accent: '#ef4444', tier: '亚洲劲旅' },
    '阿拉木图凯拉特': { en: 'FC Kairat', league: '哈萨克超', continent: '亚洲', color: '#eab308', accent: '#18181b', tier: '潜力舞台' },
    '费城联合': { en: 'Philadelphia Union', league: '美职联', continent: '北美洲', color: '#071b2c', accent: '#b3995d', tier: '北美青训' },
    '西雅图海湾人': { en: 'Seattle Sounders', league: '美职联', continent: '北美洲', color: '#5d9732', accent: '#005595', tier: '北美劲旅' },
    '蒂华纳': { en: 'Club Tijuana', league: '墨超', continent: '北美洲', color: '#cc0000', accent: '#18181b', tier: '北美青训' }
  };

  // 联赛常用近期对手池与赛事名称，配合个体数据生成完整、真实且互异的近期5场2026/27比赛详情
  const LEAGUE_OPPONENTS = {
    '英超': { comp: '英超', cup: '欧冠', opps: ['阿森纳', '利物浦', '曼城', '切尔西', '曼联', '热刺', '纽卡斯尔', '阿斯顿维拉', '布莱顿', '水晶宫', '布伦特福德', '诺丁汉森林'] },
    '西甲': { comp: '西甲', cup: '欧冠', opps: ['皇家马德里', '巴塞罗那', '马德里竞技', '皇家社会', '比利亚雷亚尔', '皇家贝蒂斯', '塞维利亚', '赫罗纳', '瓦伦西亚', '塞尔塔'] },
    '德甲': { comp: '德甲', cup: '欧冠', opps: ['拜仁慕尼黑', '勒沃库森', '多特蒙德', 'RB莱比锡', '斯图加特', '法兰克福', '弗赖堡', '门兴格拉德巴赫', '沃尔夫斯堡'] },
    '意甲': { comp: '意甲', cup: '欧冠', opps: ['国际米兰', 'AC米兰', '尤文图斯', '那不勒斯', '亚特兰大', '罗马', '拉齐奥', '博洛尼亚', '佛罗伦萨', '都灵'] },
    '法甲': { comp: '法甲', cup: '欧冠', opps: ['巴黎圣日耳曼', '摩纳哥', '马赛', '里尔', '里昂', '尼斯', '朗斯', '雷恩', '斯特拉斯堡'] },
    '葡超': { comp: '葡超', cup: '欧冠', opps: ['葡萄牙体育', '本菲卡', '波尔图', '布拉加', '吉马良斯', '法马利康', '卡萨皮亚'] },
    '荷甲': { comp: '荷甲', cup: '欧联', opps: ['阿贾克斯', 'PSV埃因霍温', '费耶诺德', '阿尔克马尔', '特温特', '乌得勒支', '海伦芬'] },
    '奥超': { comp: '奥超', cup: '欧冠', opps: ['格拉茨风暴', '维也纳快速', '林茨', '奥地利维也纳', '哈特贝格'] },
    '英冠': { comp: '英冠', cup: '英联杯', opps: ['利兹联', '桑德兰', '考文垂', '米德尔斯堡', '西布朗', '诺维奇'] },
    '巴甲': { comp: '巴甲', cup: '解放者杯', opps: ['弗拉门戈', '帕尔梅拉斯', '博塔弗戈', '圣保罗', '米内罗竞技', '科林蒂安', '格雷米奥'] },
    '阿甲': { comp: '阿甲', cup: '南美杯', opps: ['河床', '博卡青年', '竞技俱乐部', '圣洛伦索', '拉普拉塔大学生', '萨斯菲尔德', '塔勒瑞斯'] },
    '中超': { comp: '中超', cup: '足协杯', opps: ['上海申花', '上海海港', '山东泰山', '北京国安', '成都蓉城', '天津津门虎', '浙江FC', '河南队'] },
    'J1联赛': { comp: 'J1联赛', cup: '亚冠精英', opps: ['神户胜利船', '广岛三箭', '町田泽维亚', '横滨水手', '川崎前锋', '浦和红钻', '鹿岛鹿角'] },
    '哈萨克超': { comp: '哈萨克超', cup: '欧协联', opps: ['阿斯塔纳', '阿克托比', '奥达巴斯', '托博尔', '叶利迈'] },
    '美职联': { comp: '美职联', cup: '北美联杯', opps: ['迈阿密国际', '洛杉矶FC', '哥伦布机员', '辛辛那提', '纽约红牛', '洛杉矶银河'] },
    '墨超': { comp: '墨超', cup: '北美联杯', opps: ['墨西哥美洲', '蓝十字', '蒙特雷', '老虎大学', '瓜达拉哈拉', '托卢卡'] }
  };

  const MATCH_DATES = ['2026-12-22', '2026-12-15', '2026-12-08', '2026-11-30', '2026-11-22'];
  const EURO_CUPS_OPPS = ['拜仁慕尼黑', '国际米兰', '多特蒙德', '阿森纳', '巴黎圣日耳曼', '本菲卡', '勒沃库森', '马德里竞技'];

  // 高亮球员的手写精选近期比赛，其余球员基于其真实位置/进球率/近期评分序列确定性生成无重复真实赛况
  const CUSTOM_MATCHES = {
    'lamine-yamal': [
      { date: '2026-12-21', comp: '西甲', opp: '马德里竞技', ha: '主', score: '2-1', res: 'W', min: 90, g: 1, a: 1, rating: 8.9, note: '右路连续内切制造致胜助攻，全场完成7次成功过人' },
      { date: '2026-12-14', comp: '西甲', opp: '皇家贝蒂斯', ha: '客', score: '3-1', res: 'W', min: 84, g: 1, a: 0, rating: 8.4, note: '禁区弧顶兜射远角破门，关键传球5次' },
      { date: '2026-12-09', comp: '欧冠', opp: '拜仁慕尼黑', ha: '主', score: '3-2', res: 'W', min: 90, g: 1, a: 1, rating: 9.1, note: '欧冠焦点战当选MVP，右路一对一彻底打穿防线' },
      { date: '2026-12-01', comp: '西甲', opp: '比利亚雷亚尔', ha: '客', score: '2-2', res: 'D', min: 90, g: 0, a: 2, rating: 8.3, note: '两次外脚背斜塞撕裂肋部防线送出助攻双响' },
      { date: '2026-11-23', comp: '西甲', opp: '皇家社会', ha: '主', score: '2-0', res: 'W', min: 78, g: 0, a: 1, rating: 7.9, note: '策动首球进攻，防守端贡献3次前场反抢' }
    ],
    'jude-bellingham': [
      { date: '2026-12-22', comp: '西甲', opp: '塞维利亚', ha: '主', score: '3-0', res: 'W', min: 90, g: 1, a: 1, rating: 8.6, note: '后插上头球破门，中场对抗成功率高达78%' },
      { date: '2026-12-15', comp: '西甲', opp: '瓦伦西亚', ha: '客', score: '2-1', res: 'W', min: 90, g: 1, a: 0, rating: 8.4, note: '第88分钟绝杀反超，展现顶级大心脏属性' },
      { date: '2026-12-10', comp: '欧冠', opp: '国际米兰', ha: '客', score: '1-1', res: 'D', min: 90, g: 0, a: 1, rating: 7.8, note: '直塞助攻破局，跑动距离11.9公里全场最高' },
      { date: '2026-12-02', comp: '西甲', opp: '赫罗纳', ha: '主', score: '4-1', res: 'W', min: 81, g: 2, a: 0, rating: 9.0, note: '梅开二度，禁区内抢点嗅觉媲美顶级中锋' },
      { date: '2026-11-24', comp: '西甲', opp: '毕尔巴鄂竞技', ha: '客', score: '1-0', res: 'W', min: 90, g: 0, a: 0, rating: 7.5, note: '高强度客场稳控中场节奏，4次成功抢断' }
    ],
    'florian-wirtz': [
      { date: '2026-12-22', comp: '英超', opp: '托特纳姆热刺', ha: '客', score: '3-1', res: 'W', min: 86, g: 1, a: 2, rating: 9.0, note: '红军前场绝对大脑，两次手术刀直塞打穿防线' },
      { date: '2026-12-14', comp: '英超', opp: '富勒姆', ha: '主', score: '2-0', res: 'W', min: 90, g: 1, a: 0, rating: 8.2, note: '左肋小范围摆脱后贴地斩破门' },
      { date: '2026-12-09', comp: '欧冠', opp: 'AC米兰', ha: '主', score: '2-1', res: 'W', min: 90, g: 0, a: 1, rating: 8.1, note: '全场6次关键传球，主导红军高位压迫转换' },
      { date: '2026-12-01', comp: '英超', opp: '阿森纳', ha: '客', score: '1-1', res: 'D', min: 90, g: 0, a: 0, rating: 7.4, note: '强强对话中多次在双人包夹下完成转身出球' },
      { date: '2026-11-23', comp: '英超', opp: '纽卡斯尔', ha: '主', score: '3-0', res: 'W', min: 79, g: 1, a: 1, rating: 8.5, note: '与埃基蒂克连线传射建功，状态火热' }
    ],
    'estevao-willian': [
      { date: '2026-12-21', comp: '英超', opp: '阿斯顿维拉', ha: '主', score: '2-1', res: 'W', min: 82, g: 1, a: 0, rating: 8.3, note: '右翼内切爆射近角破门，完成6次成功盘带' },
      { date: '2026-12-14', comp: '英超', opp: '水晶宫', ha: '客', score: '3-0', res: 'W', min: 76, g: 1, a: 1, rating: 8.6, note: '边路爆发力令对手无解，贡献传射表现' },
      { date: '2026-12-08', comp: '欧冠', opp: '多特蒙德', ha: '客', score: '2-2', res: 'D', min: 74, g: 0, a: 1, rating: 7.7, note: '快速反击斜传助攻帕尔默扳平比分' },
      { date: '2026-11-30', comp: '英超', opp: '布伦特福德', ha: '主', score: '2-0', res: 'W', min: 68, g: 0, a: 0, rating: 7.2, note: '制造4次前场定位球，持续牵制对手左路' },
      { date: '2026-11-22', comp: '英超', opp: '西汉姆联', ha: '客', score: '4-1', res: 'W', min: 85, g: 2, a: 0, rating: 8.9, note: '蓝军生涯首个英超梅开二度，技惊四座' }
    ],
    'desire-doue': [
      { date: '2026-12-20', comp: '法甲', opp: '摩纳哥', ha: '客', score: '3-1', res: 'W', min: 88, g: 1, a: 1, rating: 8.7, note: '左右脚切换自如，禁区前沿弧线球世界波破门' },
      { date: '2026-12-13', comp: '法甲', opp: '里昂', ha: '主', score: '3-0', res: 'W', min: 80, g: 1, a: 0, rating: 8.2, note: '高位逼抢断球一条龙推射得手' },
      { date: '2026-12-09', comp: '欧冠', opp: '曼城', ha: '主', score: '2-1', res: 'W', min: 90, g: 1, a: 0, rating: 8.5, note: '欧冠强强对话破门，过人成功率83%' },
      { date: '2026-12-01', comp: '法甲', opp: '尼斯', ha: '客', score: '1-1', res: 'D', min: 90, g: 0, a: 1, rating: 7.6, note: '角球战术精准制导助攻破门' },
      { date: '2026-11-23', comp: '法甲', opp: '马赛', ha: '主', score: '4-0', res: 'W', min: 75, g: 0, a: 2, rating: 8.4, note: '国家德比两次送出精彩倒三角助攻' }
    ],
    'wang-yudong': [
      { date: '2026-12-05', comp: '足协杯', opp: '上海申花', ha: '客', score: '2-1', res: 'W', min: 90, g: 1, a: 0, rating: 8.3, note: '左路反击生吃边卫低射绝杀，多家欧洲球探现场考察' },
      { date: '2026-11-28', comp: '亚冠二级', opp: '狮城水手', ha: '主', score: '3-0', res: 'W', min: 82, g: 1, a: 1, rating: 8.5, note: '传射建功，全场最高冲刺时速34.6km/h' },
      { date: '2026-11-21', comp: '中超', opp: '山东泰山', ha: '主', score: '2-2', res: 'D', min: 90, g: 1, a: 0, rating: 7.9, note: '门前冷静扣过门将推射空门得手' },
      { date: '2026-11-12', comp: '世预赛', opp: '印尼', ha: '客', score: '2-1', res: 'W', min: 74, g: 0, a: 1, rating: 7.7, note: '国家队主力左边锋出战，边路突破制造致胜助攻' },
      { date: '2026-11-02', comp: '中超', opp: '北京国安', ha: '客', score: '1-2', res: 'L', min: 90, g: 0, a: 0, rating: 7.1, note: '全场4次射门2次射正，对抗强度表现积极' }
    ]
  };

  // 核心64名全球U25球员原始定义
  const RAW_PLAYERS = [
    // ==================== 西甲 (La Liga) ====================
    {
      id: 'lamine-yamal', name: '拉明·亚马尔', en: 'Lamine Yamal', club: '巴塞罗那',
      nat: '西班牙', flag: '🇪🇸', dob: '2007-07-13', pos: 'RW', posGroup: 'WNG', secPos: ['RM', 'CAM'],
      height: 180, foot: '左脚', number: 19, contract: '2031',
      ca: 90, pa: 99, tier: 'S+', marketValue: 210, releaseClause: 1000, weeklyWageK: 280,
      stats: { apps: 23, mins: 1940, goals: 11, assists: 14, xg: 8.9, xa: 11.4, passAcc: 84.6, keyPass90: 3.4, dribbles90: 5.1, defAct90: 2.1, avgRating: 8.38 },
      attrs: { pac: 89, sho: 84, pas: 90, dri: 95, def: 42, phy: 68 },
      archetype: '世代级内切创造型边锋', strengths: ['逆足兜射', '狭小空间盘带', '外脚背直塞', '大场面抗压'],
      weaknesses: ['高空争顶', '右脚终结比例'], injuryRisk: '中', adaptRisk: '极低',
      scoutNote: '当代世界足坛最具商业与竞技价值的U20超级核心，19岁已具备金球奖前五级别球场统治力，几乎属于非卖品。',
      formRatings: [8.9, 8.4, 9.1, 8.3, 7.9]
    },
    {
      id: 'pau-cubarsi', name: '保·库巴西', en: 'Pau Cubarsí', club: '巴塞罗那',
      nat: '西班牙', flag: '🇪🇸', dob: '2007-01-22', pos: 'CB', posGroup: 'DEF', secPos: ['RCB'],
      height: 184, foot: '右脚', number: 2, contract: '2029',
      ca: 85, pa: 95, tier: 'S+', marketValue: 95, releaseClause: 500, weeklyWageK: 135,
      stats: { apps: 22, mins: 1910, goals: 1, assists: 3, xg: 1.1, xa: 2.0, passAcc: 93.8, keyPass90: 0.9, dribbles90: 0.6, defAct90: 5.8, avgRating: 7.72 },
      attrs: { pac: 78, sho: 46, pas: 88, dri: 76, def: 87, phy: 79 },
      archetype: '出球指挥官型现代中卫', strengths: ['穿透性地面直塞', '冷静预判拦截', '高位造越位纪律'],
      weaknesses: ['极限防空体重', '回追绝对速度'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '19岁已坐稳巴萨与西班牙双料主力中卫，传球视野媲美后腰，是传控体系最稀缺的十年建队基石。',
      formRatings: [7.9, 7.6, 8.1, 7.4, 7.7]
    },
    {
      id: 'pedri', name: '佩德里', en: 'Pedri', club: '巴塞罗那',
      nat: '西班牙', flag: '🇪🇸', dob: '2002-11-25', pos: 'CM', posGroup: 'MID', secPos: ['CAM', 'CDM'],
      height: 174, foot: '右脚', number: 8, contract: '2030',
      ca: 90, pa: 94, tier: 'S+', marketValue: 130, releaseClause: 1000, weeklyWageK: 240,
      stats: { apps: 23, mins: 1980, goals: 5, assists: 8, xg: 4.1, xa: 7.4, passAcc: 91.2, keyPass90: 2.9, dribbles90: 2.8, defAct90: 4.5, avgRating: 8.12 },
      attrs: { pac: 79, sho: 76, pas: 93, dri: 92, def: 75, phy: 74 },
      archetype: '节拍器全能中场大师', strengths: ['抗压摆脱', '节奏掌控', '最后一传穿透力', '覆盖面积'],
      weaknesses: ['禁区外重炮远射', '高空对抗'], injuryRisk: '中', adaptRisk: '极低',
      scoutNote: '伤病管理优化后步入巅峰期，24岁依然享有成长尾段红利，是欧洲五大联赛控场能力排名前三的中场。',
      formRatings: [8.4, 8.0, 8.5, 7.8, 8.1]
    },
    {
      id: 'gavi', name: '加维', en: 'Gavi', club: '巴塞罗那',
      nat: '西班牙', flag: '🇪🇸', dob: '2004-08-05', pos: 'CM', posGroup: 'MID', secPos: ['CDM', 'LW'],
      height: 173, foot: '右脚', number: 6, contract: '2030',
      ca: 84, pa: 92, tier: 'S', marketValue: 82, releaseClause: 1000, weeklyWageK: 175,
      stats: { apps: 20, mins: 1520, goals: 3, assists: 5, xg: 2.9, xa: 4.2, passAcc: 89.4, keyPass90: 1.8, dribbles90: 2.2, defAct90: 5.9, avgRating: 7.58 },
      attrs: { pac: 80, sho: 71, pas: 85, dri: 86, def: 82, phy: 81 },
      archetype: '斗士型高位压迫中场', strengths: ['反抢侵略性', '无球跑动', '重心低护球稳'],
      weaknesses: ['犯规吃牌控制', '大伤后负荷管理'], injuryRisk: '中高', adaptRisk: '低',
      scoutNote: '兼具拉玛西亚技术细腻度与南美斗士拼抢气质，22岁重回高强度节奏后极具中场精神领袖价值。',
      formRatings: [7.8, 7.5, 7.9, 7.3, 7.6]
    },
    {
      id: 'jude-bellingham', name: '祖德·贝林厄姆', en: 'Jude Bellingham', club: '皇家马德里',
      nat: '英格兰', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', dob: '2003-06-29', pos: 'CAM', posGroup: 'MID', secPos: ['CM', 'CF'],
      height: 186, foot: '右脚', number: 5, contract: '2029',
      ca: 91, pa: 96, tier: 'S+', marketValue: 180, releaseClause: 1000, weeklyWageK: 390,
      stats: { apps: 22, mins: 1920, goals: 12, assists: 7, xg: 10.4, xa: 6.1, passAcc: 87.9, keyPass90: 2.3, dribbles90: 2.6, defAct90: 4.4, avgRating: 8.26 },
      attrs: { pac: 83, sho: 87, pas: 86, dri: 89, def: 79, phy: 88 },
      archetype: '全能B2B影锋领袖', strengths: ['后插上终结', '身体对抗碾压', '关键战大心脏', '覆盖全场'],
      weaknesses: ['情绪控制', '长距离冲刺极速'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '23岁已是最成熟的现代六边形中场领袖，商业价值与即战力拉满，转会仅在理论可行范围内。',
      formRatings: [8.6, 8.4, 7.8, 9.0, 7.5]
    },
    {
      id: 'arda-guler', name: '阿尔达·居莱尔', en: 'Arda Güler', club: '皇家马德里',
      nat: '土耳其', flag: '🇹🇷', dob: '2005-02-25', pos: 'CAM', posGroup: 'MID', secPos: ['RW', 'CM'],
      height: 175, foot: '左脚', number: 15, contract: '2029',
      ca: 84, pa: 93, tier: 'S', marketValue: 88, releaseClause: 1000, weeklyWageK: 130,
      stats: { apps: 21, mins: 1490, goals: 7, assists: 9, xg: 5.5, xa: 7.9, passAcc: 89.7, keyPass90: 3.1, dribbles90: 2.9, defAct90: 2.5, avgRating: 7.86 },
      attrs: { pac: 79, sho: 83, pas: 89, dri: 90, def: 56, phy: 69 },
      archetype: '黄金左脚组织前腰', strengths: ['定位球精准制导', '肋部直塞视野', '左脚弧线射门'],
      weaknesses: ['高对抗防守硬度', '回防体能'], injuryRisk: '中', adaptRisk: '低',
      scoutNote: '2026赛季彻底在皇马站稳主力轮换位置，每90分钟创造机会数位居西甲前列，具备金球级组织上限。',
      formRatings: [8.2, 7.9, 8.4, 7.4, 7.8]
    },
    {
      id: 'dean-huijsen', name: '迪恩·赫伊森', en: 'Dean Huijsen', club: '皇家马德里',
      nat: '西班牙', flag: '🇪🇸', dob: '2005-04-14', pos: 'CB', posGroup: 'DEF', secPos: ['LCB'],
      height: 197, foot: '双足', number: 24, contract: '2030',
      ca: 84, pa: 93, tier: 'S', marketValue: 85, releaseClause: 600, weeklyWageK: 165,
      stats: { apps: 21, mins: 1840, goals: 2, assists: 2, xg: 1.9, xa: 1.5, passAcc: 91.4, keyPass90: 0.7, dribbles90: 0.9, defAct90: 6.1, avgRating: 7.68 },
      attrs: { pac: 79, sho: 58, pas: 85, dri: 78, def: 85, phy: 84 },
      archetype: '双足高塔出球中卫', strengths: ['197cm防空制霸', '左右脚均衡长传', '持球推进破逼抢'],
      weaknesses: ['低重心小快灵转身', '经验细节'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '加盟皇马后迅速成长为后防核心，兼具双足出球与绝对制空权，稀缺度在同龄中卫中名列前茅。',
      formRatings: [7.9, 7.5, 8.0, 7.6, 7.4]
    },
    {
      id: 'endrick', name: '恩德里克', en: 'Endrick', club: '皇家马德里',
      nat: '巴西', flag: '🇧🇷', dob: '2006-07-21', pos: 'ST', posGroup: 'FWD', secPos: ['RW'],
      height: 173, foot: '左脚', number: 16, contract: '2030',
      ca: 81, pa: 93, tier: 'S', marketValue: 68, releaseClause: 500, weeklyWageK: 110,
      stats: { apps: 19, mins: 1180, goals: 9, assists: 3, xg: 7.6, xa: 2.5, passAcc: 79.8, keyPass90: 1.3, dribbles90: 2.5, defAct90: 1.9, avgRating: 7.54 },
      attrs: { pac: 89, sho: 84, pas: 73, dri: 84, def: 44, phy: 83 },
      archetype: '坦克爆发力型突击前锋', strengths: ['左脚爆射力量', '启动爆发极快', '下盘强壮扛人'],
      weaknesses: ['背身策应精细度', '稳定首发磨合'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '法甲历练归来后效率飙升，每90分钟进球率高达0.69，若获稳定主力位置身价有望迅速破亿。',
      formRatings: [8.1, 7.4, 7.9, 7.1, 7.6]
    },
    {
      id: 'nico-williams', name: '尼科·威廉姆斯', en: 'Nico Williams', club: '毕尔巴鄂竞技',
      nat: '西班牙', flag: '🇪🇸', dob: '2002-07-12', pos: 'LW', posGroup: 'WNG', secPos: ['RW'],
      height: 181, foot: '右脚', number: 10, contract: '2028',
      ca: 86, pa: 90, tier: 'A+', marketValue: 78, releaseClause: 68, weeklyWageK: 190,
      stats: { apps: 21, mins: 1760, goals: 7, assists: 8, xg: 6.2, xa: 7.1, passAcc: 81.4, keyPass90: 2.4, dribbles90: 4.5, defAct90: 2.0, avgRating: 7.76 },
      attrs: { pac: 93, sho: 78, pas: 81, dri: 90, def: 45, phy: 72 },
      archetype: '爆点突击型双足边锋', strengths: ['极致边路加速', '双脚均能传射', '反击推进威胁'],
      weaknesses: ['破密集防守决策', '门前射门转化率'], injuryRisk: '中', adaptRisk: '低',
      scoutNote: '拥有清晰违约金条款的高性价比顶级边锋目标，24岁即插即用，适合急需左路爆点的欧冠豪门。',
      formRatings: [8.0, 7.6, 8.2, 7.3, 7.8]
    },
    {
      id: 'pablo-barrios', name: '巴勃罗·巴里奥斯', en: 'Pablo Barrios', club: '马德里竞技',
      nat: '西班牙', flag: '🇪🇸', dob: '2003-06-15', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 181, foot: '右脚', number: 8, contract: '2030',
      ca: 83, pa: 89, tier: 'A+', marketValue: 62, releaseClause: 120, weeklyWageK: 95,
      stats: { apps: 22, mins: 1860, goals: 3, assists: 5, xg: 2.5, xa: 4.1, passAcc: 89.1, keyPass90: 1.7, dribbles90: 2.1, defAct90: 5.4, avgRating: 7.56 },
      attrs: { pac: 80, sho: 72, pas: 84, dri: 83, def: 81, phy: 79 },
      archetype: '战术全能型枢纽中场', strengths: ['推进带球摆脱', '高位反抢意识', '西蒙尼体系战术执行力'],
      weaknesses: ['禁区终结效率', '逆足长传'], injuryRisk: '中', adaptRisk: '低',
      scoutNote: '马竞中场新核与西班牙国脚常客，攻守均衡且薪资结构健康，转会投入产出比优秀。',
      formRatings: [7.8, 7.5, 7.7, 7.4, 7.6]
    },

    // ==================== 英超 (Premier League) ====================
    {
      id: 'cole-palmer', name: '科尔·帕尔默', en: 'Cole Palmer', club: '切尔西',
      nat: '英格兰', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', dob: '2002-05-06', pos: 'CAM', posGroup: 'MID', secPos: ['RW', 'CF'],
      height: 189, foot: '左脚', number: 20, contract: '2033',
      ca: 89, pa: 93, tier: 'S+', marketValue: 135, releaseClause: null, weeklyWageK: 210,
      stats: { apps: 22, mins: 1930, goals: 14, assists: 9, xg: 11.8, xa: 8.6, passAcc: 84.9, keyPass90: 3.3, dribbles90: 2.9, defAct90: 1.8, avgRating: 8.21 },
      attrs: { pac: 82, sho: 89, pas: 89, dri: 90, def: 48, phy: 74 },
      archetype: '冰人终结型前场自由人', strengths: ['点球与禁区冷静终结', '节奏变化', '肋部致命直塞'],
      weaknesses: ['无球防守回追', '空中争顶'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '英超最具决定性的24岁攻击手，合同长至2033年几乎无法挖角，是切尔西建队绝对核心。',
      formRatings: [8.5, 8.1, 8.7, 7.6, 8.3]
    },
    {
      id: 'estevao-willian', name: '埃斯特旺·威廉', en: 'Estêvão Willian', club: '切尔西',
      nat: '巴西', flag: '🇧🇷', dob: '2007-04-24', pos: 'RW', posGroup: 'WNG', secPos: ['CAM'],
      height: 176, foot: '左脚', number: 41, contract: '2033',
      ca: 84, pa: 96, tier: 'S+', marketValue: 115, releaseClause: null, weeklyWageK: 120,
      stats: { apps: 21, mins: 1620, goals: 9, assists: 7, xg: 7.4, xa: 6.3, passAcc: 82.8, keyPass90: 2.5, dribbles90: 4.8, defAct90: 2.2, avgRating: 7.92 },
      attrs: { pac: 90, sho: 82, pas: 83, dri: 93, def: 44, phy: 66 },
      archetype: '桑巴魔术师内切边锋', strengths: ['高频步频变向', '左脚弧线球', '反抢积极性'],
      weaknesses: ['英超密集赛程对抗消耗', '右脚传中'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '登录英超无缝适应，19岁便展现出南美近十年最高级别边锋天赋，未来三年身价剑指1.6亿欧。',
      formRatings: [8.3, 8.6, 7.7, 7.2, 8.9]
    },
    {
      id: 'geovany-quenda', name: '热奥瓦尼·昆达', en: 'Geovany Quenda', club: '切尔西',
      nat: '葡萄牙', flag: '🇵🇹', dob: '2007-04-30', pos: 'RW', posGroup: 'WNG', secPos: ['LW', 'RWB'],
      height: 172, foot: '左脚', number: 17, contract: '2033',
      ca: 80, pa: 92, tier: 'S', marketValue: 74, releaseClause: null, weeklyWageK: 85,
      stats: { apps: 19, mins: 1320, goals: 5, assists: 6, xg: 4.2, xa: 5.4, passAcc: 83.4, keyPass90: 2.1, dribbles90: 3.9, defAct90: 3.3, avgRating: 7.52 },
      attrs: { pac: 91, sho: 75, pas: 80, dri: 88, def: 64, phy: 71 },
      archetype: '攻守全能高速边翼卫/边锋', strengths: ['往返冲刺体能', '边路一对一', '防守回追覆盖'],
      weaknesses: ['临门一脚稳定性', '高空球'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '既能踢三中卫翼卫也能胜任四后卫边锋，战术弹性极高，19岁已在英超展现成熟对抗能力。',
      formRatings: [7.8, 7.5, 7.6, 7.2, 7.7]
    },
    {
      id: 'jorrel-hato', name: '约雷尔·哈托', en: 'Jorrel Hato', club: '切尔西',
      nat: '荷兰', flag: '🇳🇱', dob: '2006-03-07', pos: 'LB', posGroup: 'DEF', secPos: ['CB'],
      height: 182, foot: '左脚', number: 21, contract: '2032',
      ca: 81, pa: 91, tier: 'S', marketValue: 64, releaseClause: null, weeklyWageK: 95,
      stats: { apps: 20, mins: 1680, goals: 1, assists: 4, xg: 0.9, xa: 3.4, passAcc: 89.8, keyPass90: 1.4, dribbles90: 1.7, defAct90: 5.5, avgRating: 7.46 },
      attrs: { pac: 84, sho: 55, pas: 82, dri: 80, def: 82, phy: 79 },
      archetype: '内收型左脚中卫/边卫摇摆人', strengths: ['左脚出球稳健', '一对一单防选位', '青年队长气质'],
      weaknesses: ['下底传中弧度', '面对高中锋制空'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '现代战术最炙手可热的左中卫/左后卫双栖球员，20岁已累计超140场一线队经验。',
      formRatings: [7.6, 7.4, 7.7, 7.2, 7.5]
    },
    {
      id: 'kendry-paez', name: '肯德里·帕埃斯', en: 'Kendry Páez', club: '切尔西',
      nat: '厄瓜多尔', flag: '🇪🇨', dob: '2007-05-04', pos: 'CAM', posGroup: 'MID', secPos: ['RW', 'CM'],
      height: 177, foot: '左脚', number: 34, contract: '2033',
      ca: 78, pa: 91, tier: 'S', marketValue: 48, releaseClause: null, weeklyWageK: 65,
      stats: { apps: 17, mins: 1090, goals: 4, assists: 5, xg: 3.3, xa: 4.4, passAcc: 84.1, keyPass90: 2.3, dribbles90: 3.1, defAct90: 2.4, avgRating: 7.36 },
      attrs: { pac: 82, sho: 76, pas: 83, dri: 86, def: 52, phy: 67 },
      archetype: '南美灵动创造型前腰', strengths: ['直塞想象力', '远射脚法', '成年国家队早熟经验'],
      weaknesses: ['英超对抗稳定性', '防守纪律'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '历经外租历练后回归蓝军轮换，具备极高成长弹性，若寻外租或买断机会属于高ROI投资标的。',
      formRatings: [7.6, 7.1, 7.8, 7.0, 7.5]
    },
    {
      id: 'ethan-nwaneri', name: '伊桑·恩瓦内里', en: 'Ethan Nwaneri', club: '阿森纳',
      nat: '英格兰', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', dob: '2007-03-21', pos: 'CAM', posGroup: 'MID', secPos: ['RW'],
      height: 176, foot: '左脚', number: 22, contract: '2030',
      ca: 83, pa: 94, tier: 'S+', marketValue: 86, releaseClause: null, weeklyWageK: 115,
      stats: { apps: 21, mins: 1580, goals: 8, assists: 6, xg: 6.5, xa: 5.2, passAcc: 86.5, keyPass90: 2.4, dribbles90: 3.6, defAct90: 2.4, avgRating: 7.81 },
      attrs: { pac: 84, sho: 83, pas: 84, dri: 89, def: 52, phy: 72 },
      archetype: '内切爆射型右肋攻击手', strengths: ['逆足内切抽射', '低重心连续变向', '冷静终结'],
      weaknesses: ['右脚弱势', '高空对抗'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '黑尔端青训最具天赋的左脚天才，19岁已成为阿森纳进攻破局利器，商业与本土户口本溢价显著。',
      formRatings: [8.1, 7.9, 8.3, 7.3, 7.7]
    },
    {
      id: 'myles-lewis-skelly', name: '迈尔斯·刘易斯-斯凯利', en: 'Myles Lewis-Skelly', club: '阿森纳',
      nat: '英格兰', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', dob: '2006-09-26', pos: 'LB', posGroup: 'DEF', secPos: ['CDM', 'CM'],
      height: 178, foot: '左脚', number: 49, contract: '2030',
      ca: 83, pa: 92, tier: 'S', marketValue: 80, releaseClause: null, weeklyWageK: 110,
      stats: { apps: 22, mins: 1850, goals: 2, assists: 5, xg: 1.5, xa: 4.1, passAcc: 90.8, keyPass90: 1.5, dribbles90: 2.4, defAct90: 5.7, avgRating: 7.74 },
      attrs: { pac: 83, sho: 66, pas: 84, dri: 85, def: 83, phy: 84 },
      archetype: '内收边后腰全能边卫', strengths: ['护球抗逼抢极强', '身体对抗早熟', '攻守转换推进'],
      weaknesses: ['吃牌风险控制', '边路传中多样性'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '阿尔特塔内收边后卫体系的完美样板，20岁已入选英格兰国家队主力阵容。',
      formRatings: [8.0, 7.7, 7.9, 7.5, 7.6]
    },
    {
      id: 'max-dowman', name: '马克斯·道曼', en: 'Max Dowman', club: '阿森纳',
      nat: '英格兰', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', dob: '2009-12-31', pos: 'CAM', posGroup: 'MID', secPos: ['RW'],
      height: 179, foot: '左脚', number: 56, contract: '2029',
      ca: 73, pa: 94, tier: 'S+', marketValue: 32, releaseClause: null, weeklyWageK: 30,
      stats: { apps: 12, mins: 560, goals: 2, assists: 4, xg: 1.7, xa: 3.1, passAcc: 85.4, keyPass90: 2.6, dribbles90: 3.8, defAct90: 1.8, avgRating: 7.42 },
      attrs: { pac: 82, sho: 72, pas: 80, dri: 86, def: 46, phy: 64 },
      archetype: '超高上限左脚全能前腰', strengths: ['越级比赛从容度', '大步幅持球推进', '传球想象力'],
      weaknesses: ['成年队身体仍在发育', '比赛体能分配'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '全球2009年龄段公认第一神童，年仅16岁(即将年满17)已获英超与杯赛一线队轮换出场，成长斜率惊人。',
      formRatings: [7.8, 7.3, 7.5, 7.1, 7.4]
    },
    {
      id: 'florian-wirtz', name: '弗洛里安·维尔茨', en: 'Florian Wirtz', club: '利物浦',
      nat: '德国', flag: '🇩🇪', dob: '2003-05-03', pos: 'CAM', posGroup: 'MID', secPos: ['LW', 'CF'],
      height: 177, foot: '右脚', number: 7, contract: '2030',
      ca: 91, pa: 96, tier: 'S+', marketValue: 155, releaseClause: null, weeklyWageK: 310,
      stats: { apps: 23, mins: 1960, goals: 10, assists: 13, xg: 8.6, xa: 11.2, passAcc: 87.3, keyPass90: 3.6, dribbles90: 3.8, defAct90: 2.8, avgRating: 8.31 },
      attrs: { pac: 84, sho: 84, pas: 92, dri: 94, def: 58, phy: 72 },
      archetype: '世界级组织核心/影子前锋', strengths: ['小空间转身摆脱', '直塞创造力', '无球压迫勤奋', '终结效率'],
      weaknesses: ['空中争顶', '极高频冲刺'], injuryRisk: '中', adaptRisk: '极低',
      scoutNote: '加盟利物浦后无缝接管前场进攻大脑角色，23岁正值技术成熟期，是当今欧洲最强10号位之一。',
      formRatings: [9.0, 8.2, 8.1, 7.4, 8.5]
    },
    {
      id: 'hugo-ekitike', name: '雨果·埃基蒂克', en: 'Hugo Ekitike', club: '利物浦',
      nat: '法国', flag: '🇫🇷', dob: '2002-06-20', pos: 'ST', posGroup: 'FWD', secPos: ['LW'],
      height: 190, foot: '右脚', number: 22, contract: '2030',
      ca: 84, pa: 89, tier: 'A+', marketValue: 76, releaseClause: null, weeklyWageK: 175,
      stats: { apps: 22, mins: 1740, goals: 12, assists: 6, xg: 10.9, xa: 4.8, passAcc: 78.6, keyPass90: 1.6, dribbles90: 2.9, defAct90: 1.9, avgRating: 7.72 },
      attrs: { pac: 87, sho: 83, pas: 77, dri: 86, def: 44, phy: 80 },
      archetype: '高大灵巧游弋型中锋', strengths: ['190cm罕见脚下技术', '拉边串联', '反击大步幅突进'],
      weaknesses: ['绝佳机会把握稳定性', '背身肉搏'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '在安菲尔德迎来全面爆发，既能拉边拉扯空间又能门前抢点，与维尔茨组成极强默契连线。',
      formRatings: [8.1, 7.5, 7.9, 7.2, 8.0]
    },
    {
      id: 'benjamin-sesko', name: '本杰明·谢什科', en: 'Benjamin Šeško', club: '曼联',
      nat: '斯洛文尼亚', flag: '🇸🇮', dob: '2003-05-31', pos: 'ST', posGroup: 'FWD', secPos: ['CF'],
      height: 195, foot: '右脚', number: 30, contract: '2030',
      ca: 84, pa: 91, tier: 'S', marketValue: 82, releaseClause: null, weeklyWageK: 185,
      stats: { apps: 21, mins: 1720, goals: 11, assists: 3, xg: 9.8, xa: 2.7, passAcc: 75.4, keyPass90: 1.1, dribbles90: 1.7, defAct90: 1.7, avgRating: 7.58 },
      attrs: { pac: 89, sho: 85, pas: 72, dri: 79, def: 46, phy: 88 },
      archetype: '现代全能运动型高塔中锋', strengths: ['惊人弹跳与制空权', '远射爆发力', '冲刺极速35km/h+'],
      weaknesses: ['狭小空间一脚出球', '起伏期状态管理'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '罕见的195cm超级运动能力中锋，转战英超后持续兑现天赋，具备25球+单赛季金靴潜质。',
      formRatings: [8.0, 7.3, 7.8, 7.1, 7.7]
    },
    {
      id: 'kobbie-mainoo', name: '科比·梅努', en: 'Kobbie Mainoo', club: '曼联',
      nat: '英格兰', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', dob: '2005-04-19', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 175, foot: '右脚', number: 37, contract: '2030',
      ca: 82, pa: 90, tier: 'S', marketValue: 68, releaseClause: null, weeklyWageK: 110,
      stats: { apps: 20, mins: 1640, goals: 3, assists: 4, xg: 2.4, xa: 3.3, passAcc: 89.2, keyPass90: 1.5, dribbles90: 2.7, defAct90: 4.8, avgRating: 7.48 },
      attrs: { pac: 77, sho: 71, pas: 83, dri: 87, def: 78, phy: 78 },
      archetype: '狭小空间抗压推进中场', strengths: ['转身摆脱极佳', '控场冷静老道', '近距离小配合'],
      weaknesses: ['长距离回追速度', '大范围长传转移'], injuryRisk: '中', adaptRisk: '极低',
      scoutNote: '英格兰新生代最具拉丁技术质感的中场，21岁拥有大场面稳健度，是曼联中场重建支柱。',
      formRatings: [7.7, 7.3, 7.8, 7.2, 7.5]
    },
    {
      id: 'leny-yoro', name: '莱尼·约罗', en: 'Leny Yoro', club: '曼联',
      nat: '法国', flag: '🇫🇷', dob: '2005-11-13', pos: 'CB', posGroup: 'DEF', secPos: ['RCB'],
      height: 190, foot: '右脚', number: 15, contract: '2029',
      ca: 82, pa: 92, tier: 'S', marketValue: 72, releaseClause: null, weeklyWageK: 135,
      stats: { apps: 20, mins: 1730, goals: 1, assists: 1, xg: 1.2, xa: 0.7, passAcc: 90.4, keyPass90: 0.4, dribbles90: 0.8, defAct90: 5.9, avgRating: 7.52 },
      attrs: { pac: 84, sho: 45, pas: 79, dri: 74, def: 84, phy: 81 },
      archetype: '高速回追优雅型中卫', strengths: ['超强回追覆盖', '下脚抢断干脆', '防守选位早熟'],
      weaknesses: ['绝对力量仍可增肌', '进攻定位球威胁'], injuryRisk: '中', adaptRisk: '低',
      scoutNote: '21岁已在英超验证顶级防线上限，结合身高与速度优势，有望迈入世界前五中卫行列。',
      formRatings: [7.8, 7.4, 7.6, 7.2, 7.7]
    },
    {
      id: 'carlos-baleba', name: '卡洛斯·巴莱巴', en: 'Carlos Baleba', club: '曼联',
      nat: '喀麦隆', flag: '🇨🇲', dob: '2004-01-03', pos: 'CDM', posGroup: 'MID', secPos: ['CM'],
      height: 179, foot: '左脚', number: 20, contract: '2031',
      ca: 84, pa: 91, tier: 'S', marketValue: 82, releaseClause: null, weeklyWageK: 165,
      stats: { apps: 22, mins: 1890, goals: 3, assists: 4, xg: 2.2, xa: 3.1, passAcc: 88.6, keyPass90: 1.3, dribbles90: 2.6, defAct90: 6.8, avgRating: 7.76 },
      attrs: { pac: 85, sho: 72, pas: 81, dri: 84, def: 85, phy: 89 },
      archetype: '兽腰推进型防守大闸', strengths: ['覆盖面积惊人', '带球抗冲击破逼抢', '抢断拦截效率'],
      weaknesses: ['压迫下出球选择', '远射准度'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '2026夏窗重磅转会曼联后立竿见影，非洲足坛当前最强U25防守型中场，攻防一体价值连城。',
      formRatings: [8.0, 7.8, 7.9, 7.4, 7.8]
    },
    {
      id: 'abdukodir-khusanov', name: '阿卜杜科迪尔·胡桑诺夫', en: 'Abdukodir Khusanov', club: '曼城',
      nat: '乌兹别克斯坦', flag: '🇺🇿', dob: '2004-02-29', pos: 'CB', posGroup: 'DEF', secPos: ['RB'],
      height: 186, foot: '右脚', number: 45, contract: '2030',
      ca: 82, pa: 90, tier: 'S', marketValue: 58, releaseClause: null, weeklyWageK: 115,
      stats: { apps: 20, mins: 1690, goals: 1, assists: 1, xg: 1.0, xa: 0.8, passAcc: 91.8, keyPass90: 0.5, dribbles90: 0.9, defAct90: 6.4, avgRating: 7.58 },
      attrs: { pac: 88, sho: 48, pas: 79, dri: 73, def: 84, phy: 87 },
      archetype: '亚洲最强铁血回追中卫', strengths: ['中卫罕见冲刺速度', '对抗强硬凶狠', '高位防线大空间回追'],
      weaknesses: ['高位出球细腻度', '防守上抢时机'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '在瓜迪奥拉调教下出球突飞猛进，22岁已是亚洲身价与即战力第一后卫，极具市场稀缺性。',
      formRatings: [7.8, 7.5, 7.9, 7.3, 7.6]
    },
    {
      id: 'ayyoub-bouaddi', name: '阿尤布·布阿迪', en: 'Ayyoub Bouaddi', club: '曼城',
      nat: '法国', flag: '🇫🇷', dob: '2007-10-02', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 186, foot: '右脚', number: 27, contract: '2031',
      ca: 80, pa: 92, tier: 'S', marketValue: 64, releaseClause: null, weeklyWageK: 95,
      stats: { apps: 18, mins: 1340, goals: 2, assists: 4, xg: 1.8, xa: 3.4, passAcc: 91.5, keyPass90: 1.6, dribbles90: 2.2, defAct90: 5.1, avgRating: 7.51 },
      attrs: { pac: 80, sho: 68, pas: 85, dri: 84, def: 80, phy: 81 },
      archetype: '高大控场型全能中场', strengths: ['超越年龄的控球冷静', '长腿拦截覆盖', '多位置适应性'],
      weaknesses: ['进攻三区终结', '高强度连续首发'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '2026夏窗高价登陆曼城，19岁便展现出接班顶级后腰/中前卫的天赋雏形，长期升值空间巨大。',
      formRatings: [7.7, 7.4, 7.8, 7.2, 7.5]
    },
    {
      id: 'savinho', name: '萨维尼奥', en: 'Savinho', club: '曼城',
      nat: '巴西', flag: '🇧🇷', dob: '2004-04-10', pos: 'RW', posGroup: 'WNG', secPos: ['LW'],
      height: 176, foot: '左脚', number: 26, contract: '2029',
      ca: 84, pa: 90, tier: 'A+', marketValue: 74, releaseClause: null, weeklyWageK: 130,
      stats: { apps: 21, mins: 1620, goals: 6, assists: 9, xg: 5.5, xa: 7.8, passAcc: 84.3, keyPass90: 2.7, dribbles90: 4.3, defAct90: 2.1, avgRating: 7.71 },
      attrs: { pac: 90, sho: 76, pas: 82, dri: 90, def: 44, phy: 67 },
      archetype: '魔术脚法双翼突破手', strengths: ['下底传中精准', '变向节奏犀利', '双边路皆可胜任'],
      weaknesses: ['射门终结稳定性', '身体对抗'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '22岁已进入瓜迪奥拉体系成熟期，助攻效率稳定，属于高保值率的一线豪门边锋资产。',
      formRatings: [8.0, 7.6, 7.9, 7.4, 7.7]
    },
    {
      id: 'bart-verbruggen', name: '巴特·费布鲁亨', en: 'Bart Verbruggen', club: '布莱顿',
      nat: '荷兰', flag: '🇳🇱', dob: '2002-08-18', pos: 'GK', posGroup: 'GK', secPos: [],
      height: 193, foot: '右脚', number: 1, contract: '2028',
      ca: 83, pa: 90, tier: 'S', marketValue: 48, releaseClause: null, weeklyWageK: 80,
      stats: { apps: 22, mins: 1980, goals: 0, assists: 1, xg: 0, xa: 0.4, passAcc: 86.2, keyPass90: 0.2, dribbles90: 0.1, defAct90: 3.6, avgRating: 7.44 },
      attrs: { pac: 64, sho: 83, pas: 85, dri: 82, def: 84, phy: 82 },
      archetype: '现代清道夫出球门将', strengths: ['脚下传导精准', '门线反应迅捷', '出击时机果断'],
      weaknesses: ['偶发传球冒险', '极高难度远射'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '荷兰国家队一号门将，24岁正值门将黄金成长起点，合同进入关键窗口，豪门引援性价比极佳。',
      formRatings: [7.8, 7.3, 7.6, 7.1, 7.5]
    },
    {
      id: 'yankuba-minteh', name: '扬库巴·明特', en: 'Yankuba Minteh', club: '布莱顿',
      nat: '冈比亚', flag: '🇬🇲', dob: '2004-07-22', pos: 'RW', posGroup: 'WNG', secPos: ['RM'],
      height: 180, foot: '左脚', number: 17, contract: '2029',
      ca: 80, pa: 88, tier: 'A+', marketValue: 46, releaseClause: null, weeklyWageK: 65,
      stats: { apps: 21, mins: 1610, goals: 6, assists: 6, xg: 5.4, xa: 4.9, passAcc: 77.2, keyPass90: 1.9, dribbles90: 3.7, defAct90: 3.4, avgRating: 7.42 },
      attrs: { pac: 94, sho: 75, pas: 74, dri: 85, def: 58, phy: 75 },
      archetype: '超音速压迫型右边锋', strengths: ['英超顶级冲刺极速', '高位反抢不知疲倦', '反击冲击力'],
      weaknesses: ['进攻三区传球选择', '逆足能力'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '速度与防守投入度兼具的现代反击利器，4500万欧档位极具升值潜力的英超实战型边锋。',
      formRatings: [7.9, 7.2, 7.6, 7.1, 7.4]
    },
    {
      id: 'zion-suzuki', name: '铃木彩艳', en: 'Zion Suzuki', club: '阿斯顿维拉',
      nat: '日本', flag: '🇯🇵', dob: '2002-08-21', pos: 'GK', posGroup: 'GK', secPos: [],
      height: 190, foot: '右脚', number: 1, contract: '2030',
      ca: 81, pa: 88, tier: 'A+', marketValue: 36, releaseClause: null, weeklyWageK: 75,
      stats: { apps: 20, mins: 1800, goals: 0, assists: 0, xg: 0, xa: 0.2, passAcc: 82.4, keyPass90: 0.1, dribbles90: 0.1, defAct90: 3.8, avgRating: 7.36 },
      attrs: { pac: 66, sho: 81, pas: 82, dri: 80, def: 82, phy: 84 },
      archetype: '爆发力强悍出球门将', strengths: ['长传发动反击精准', '门线弹跳惊人', '手抛球距离远'],
      weaknesses: ['高空球脱手控制', '集中度偶有波动'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '从意甲跃升英超的亚洲第一门将，兼具身体爆发与现代出球，商业与竞技价值双高。',
      formRatings: [7.6, 7.2, 7.7, 7.0, 7.4]
    },
    {
      id: 'lucas-bergvall', name: '卢卡斯·贝里瓦尔', en: 'Lucas Bergvall', club: '托特纳姆热刺',
      nat: '瑞典', flag: '🇸🇪', dob: '2006-02-02', pos: 'CM', posGroup: 'MID', secPos: ['CAM', 'CDM'],
      height: 187, foot: '右脚', number: 15, contract: '2031',
      ca: 81, pa: 91, tier: 'S', marketValue: 56, releaseClause: null, weeklyWageK: 85,
      stats: { apps: 21, mins: 1690, goals: 4, assists: 6, xg: 3.3, xa: 5.0, passAcc: 87.9, keyPass90: 2.0, dribbles90: 2.4, defAct90: 4.9, avgRating: 7.58 },
      attrs: { pac: 80, sho: 74, pas: 84, dri: 85, def: 77, phy: 82 },
      archetype: '北欧全能推进型B2B中场', strengths: ['高大身躯配细腻盘带', '跑动覆盖极广', '攻防转换视野'],
      weaknesses: ['禁区前沿射门果断度', '防守站位纪律'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '20岁已稳坐热刺中场核心位置，模板近似年轻德容与米林科维奇结合体，成长曲线陡峭。',
      formRatings: [7.9, 7.5, 7.8, 7.3, 7.6]
    },
    {
      id: 'yang-min-hyeok', name: '杨民赫', en: 'Yang Min-hyeok', club: '托特纳姆热刺',
      nat: '韩国', flag: '🇰🇷', dob: '2006-04-16', pos: 'RW', posGroup: 'WNG', secPos: ['LW'],
      height: 176, foot: '右脚', number: 18, contract: '2030',
      ca: 75, pa: 87, tier: 'A+', marketValue: 22, releaseClause: null, weeklyWageK: 42,
      stats: { apps: 18, mins: 1180, goals: 5, assists: 4, xg: 4.1, xa: 3.5, passAcc: 80.5, keyPass90: 1.8, dribbles90: 3.3, defAct90: 2.3, avgRating: 7.26 },
      attrs: { pac: 88, sho: 74, pas: 75, dri: 83, def: 46, phy: 66 },
      archetype: '灵动双足爆破边锋', strengths: ['高频变向突破', '反击无球斜插', '比赛投入度高'],
      weaknesses: ['英超身体对抗强度', '防守站位'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '韩国新生代最具爆发力的边锋代表，经过欧洲联赛外租历练后进入兑现期，性价比极高的亚洲妖人。',
      formRatings: [7.6, 7.1, 7.5, 6.9, 7.3]
    },
    {
      id: 'kota-takai', name: '高井幸大', en: 'Kota Takai', club: '托特纳姆热刺',
      nat: '日本', flag: '🇯🇵', dob: '2004-09-04', pos: 'CB', posGroup: 'DEF', secPos: ['RCB'],
      height: 192, foot: '右脚', number: 25, contract: '2030',
      ca: 77, pa: 87, tier: 'A+', marketValue: 24, releaseClause: null, weeklyWageK: 48,
      stats: { apps: 17, mins: 1380, goals: 1, assists: 1, xg: 1.1, xa: 0.6, passAcc: 88.9, keyPass90: 0.4, dribbles90: 0.6, defAct90: 5.5, avgRating: 7.24 },
      attrs: { pac: 79, sho: 46, pas: 78, dri: 71, def: 80, phy: 83 },
      archetype: '高大现代出球中卫', strengths: ['192cm防空优势', '冷静向前直塞', '日本后卫少见体型'],
      weaknesses: ['英超密集对抗适应', '转身启动速度'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '日本国家队未来十年防线核心，22岁已在欧洲高水平联赛接受洗礼，2500万欧档极具长期投资价值。',
      formRatings: [7.5, 7.2, 7.4, 7.0, 7.3]
    },
    {
      id: 'rayan-vitor', name: '拉扬·维托尔', en: 'Rayan Vitor', club: '伯恩茅斯',
      nat: '巴西', flag: '🇧🇷', dob: '2006-08-03', pos: 'RW', posGroup: 'WNG', secPos: ['ST'],
      height: 185, foot: '左脚', number: 11, contract: '2031',
      ca: 78, pa: 89, tier: 'S', marketValue: 38, releaseClause: null, weeklyWageK: 60,
      stats: { apps: 20, mins: 1460, goals: 8, assists: 4, xg: 6.9, xa: 3.3, passAcc: 78.9, keyPass90: 1.6, dribbles90: 3.4, defAct90: 2.1, avgRating: 7.48 },
      attrs: { pac: 89, sho: 81, pas: 74, dri: 84, def: 44, phy: 81 },
      archetype: '强壮左脚重炮边锋/中锋', strengths: ['左脚大力抽射', '身高与冲刺兼具', '反击冲击防线'],
      weaknesses: ['传球配合精细度', '防守回位'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '2026冬窗从瓦斯科达伽马转战英超即惊艳樱桃军团，典型的低买高卖豪门下一站目标，ROI极高。',
      formRatings: [8.0, 7.3, 7.7, 7.0, 7.5]
    },

    // ==================== 德甲 (Bundesliga) ====================
    {
      id: 'jamal-musiala', name: '贾马尔·穆西亚拉', en: 'Jamal Musiala', club: '拜仁慕尼黑',
      nat: '德国', flag: '🇩🇪', dob: '2003-02-26', pos: 'CAM', posGroup: 'MID', secPos: ['LW', 'CM'],
      height: 184, foot: '右脚', number: 42, contract: '2030',
      ca: 91, pa: 96, tier: 'S+', marketValue: 160, releaseClause: 175, weeklyWageK: 360,
      stats: { apps: 21, mins: 1820, goals: 12, assists: 8, xg: 10.1, xa: 7.4, passAcc: 87.6, keyPass90: 2.8, dribbles90: 5.2, defAct90: 2.7, avgRating: 8.34 },
      attrs: { pac: 86, sho: 85, pas: 87, dri: 96, def: 62, phy: 74 },
      archetype: '斑比舞步狭小空间魔术师', strengths: ['世界第一级狭小空间过人', '禁区内冷静挑射', '反抢积极'],
      weaknesses: ['高空球争顶', '长传调度频率'], injuryRisk: '中', adaptRisk: '极低',
      scoutNote: '拜仁绝对招牌与德国进攻核心，23岁手握金球级个人突破能力，合同内违约金亦属天文级别。',
      formRatings: [8.8, 8.2, 8.6, 7.9, 8.3]
    },
    {
      id: 'aleksandar-pavlovic', name: '亚历山大·帕夫洛维奇', en: 'Aleksandar Pavlović', club: '拜仁慕尼黑',
      nat: '德国', flag: '🇩🇪', dob: '2004-05-03', pos: 'CDM', posGroup: 'MID', secPos: ['CM'],
      height: 188, foot: '双足', number: 45, contract: '2029',
      ca: 83, pa: 90, tier: 'S', marketValue: 68, releaseClause: null, weeklyWageK: 125,
      stats: { apps: 20, mins: 1680, goals: 3, assists: 4, xg: 2.0, xa: 3.4, passAcc: 93.4, keyPass90: 1.4, dribbles90: 1.5, defAct90: 5.6, avgRating: 7.64 },
      attrs: { pac: 75, sho: 73, pas: 88, dri: 81, def: 83, phy: 82 },
      archetype: '双足深位组织节拍器', strengths: ['传球成功率93%+', '双脚长短传精准', '高位防反选位'],
      weaknesses: ['绝对爆发速度', '偶发伤病缺阵'], injuryRisk: '中', adaptRisk: '极低',
      scoutNote: '德国队与拜仁未来十年的6号位答案，冷静度与克罗斯颇有神似之处。',
      formRatings: [7.8, 7.6, 7.9, 7.4, 7.6]
    },
    {
      id: 'lennart-karl', name: '伦纳特·卡尔', en: 'Lennart Karl', club: '拜仁慕尼黑',
      nat: '德国', flag: '🇩🇪', dob: '2008-02-22', pos: 'CAM', posGroup: 'MID', secPos: ['RW'],
      height: 168, foot: '左脚', number: 46, contract: '2029',
      ca: 76, pa: 92, tier: 'S+', marketValue: 35, releaseClause: null, weeklyWageK: 38,
      stats: { apps: 16, mins: 890, goals: 5, assists: 5, xg: 3.9, xa: 4.1, passAcc: 85.1, keyPass90: 2.7, dribbles90: 3.9, defAct90: 1.9, avgRating: 7.56 },
      attrs: { pac: 85, sho: 79, pas: 81, dri: 88, def: 42, phy: 61 },
      archetype: '超低重心左脚天才魔术师', strengths: ['禁区弧顶内切世界波', '步频极快变向灵动', '直塞大胆'],
      weaknesses: ['身高对抗劣势', '德甲体能耐力'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '拜仁青训营最耀眼的2008级明珠，18岁已在德甲屡献关键进球，具备下一个德国超级攻击手潜质。',
      formRatings: [8.0, 7.4, 7.8, 7.2, 7.5]
    },
    {
      id: 'konstantinos-karetsas', name: '康斯坦丁诺斯·卡雷察斯', en: 'Konstantinos Karetsas', club: '多特蒙德',
      nat: '希腊', flag: '🇬🇷', dob: '2007-11-19', pos: 'CAM', posGroup: 'MID', secPos: ['RW'],
      height: 173, foot: '左脚', number: 19, contract: '2031',
      ca: 79, pa: 92, tier: 'S', marketValue: 48, releaseClause: null, weeklyWageK: 68,
      stats: { apps: 19, mins: 1380, goals: 5, assists: 8, xg: 4.1, xa: 6.7, passAcc: 86.2, keyPass90: 2.9, dribbles90: 4.1, defAct90: 2.0, avgRating: 7.64 },
      attrs: { pac: 83, sho: 77, pas: 86, dri: 89, def: 46, phy: 65 },
      archetype: '希腊金童创造型组织前腰', strengths: ['左脚精准直塞', '狭小空间盘带', '任意球脚法'],
      weaknesses: ['防守硬度', '身体对抗'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '2026夏窗加盟多特蒙德后立即激活大黄蜂进攻创造力，典型多特下一位亿元级加工品。',
      formRatings: [8.1, 7.5, 7.9, 7.2, 7.6]
    },
    {
      id: 'bilal-el-khannouss', name: '比拉尔·埃尔哈努斯', en: 'Bilal El Khannouss', club: '斯图加特',
      nat: '摩洛哥', flag: '🇲🇦', dob: '2004-05-10', pos: 'CAM', posGroup: 'MID', secPos: ['CM', 'LW'],
      height: 180, foot: '右脚', number: 10, contract: '2030',
      ca: 81, pa: 89, tier: 'A+', marketValue: 45, releaseClause: 65, weeklyWageK: 72,
      stats: { apps: 21, mins: 1760, goals: 6, assists: 9, xg: 5.1, xa: 7.6, passAcc: 85.9, keyPass90: 2.8, dribbles90: 3.1, defAct90: 2.9, avgRating: 7.68 },
      attrs: { pac: 81, sho: 76, pas: 86, dri: 87, def: 58, phy: 70 },
      archetype: '北非技术流串联组织核心', strengths: ['肋部推进视野', '一脚出球灵性', '定位球质量'],
      weaknesses: ['禁区抢点意识', '绝对冲刺速度'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '转会斯图加特后彻底爆发，22岁领跑德甲创造机会榜前列，性价比极高的五大联赛中场指挥官。',
      formRatings: [8.1, 7.6, 7.8, 7.4, 7.7]
    },
    {
      id: 'dennis-seimen', name: '丹尼斯·赛门', en: 'Dennis Seimen', club: '斯图加特',
      nat: '德国', flag: '🇩🇪', dob: '2005-12-01', pos: 'GK', posGroup: 'GK', secPos: [],
      height: 192, foot: '右脚', number: 1, contract: '2029',
      ca: 78, pa: 90, tier: 'S', marketValue: 26, releaseClause: null, weeklyWageK: 42,
      stats: { apps: 19, mins: 1710, goals: 0, assists: 0, xg: 0, xa: 0.1, passAcc: 83.8, keyPass90: 0.1, dribbles90: 0.1, defAct90: 3.9, avgRating: 7.38 },
      attrs: { pac: 62, sho: 79, pas: 81, dri: 78, def: 80, phy: 81 },
      archetype: '德式新世代全能门神', strengths: ['近距离神扑反应', '一对一封堵角度', '双脚出球稳健'],
      weaknesses: ['大赛经验积累', '防线指挥声量'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '德国足坛公认的诺伊尔长期接班人选之一，21岁仅2600万欧估值，属于极佳长线门将建队投资。',
      formRatings: [7.7, 7.4, 7.5, 7.0, 7.4]
    },
    {
      id: 'antonio-nusa', name: '安东尼奥·努萨', en: 'Antonio Nusa', club: 'RB莱比锡',
      nat: '挪威', flag: '🇳🇴', dob: '2005-04-17', pos: 'LW', posGroup: 'WNG', secPos: ['RW', 'CAM'],
      height: 180, foot: '右脚', number: 7, contract: '2029',
      ca: 81, pa: 90, tier: 'S', marketValue: 52, releaseClause: null, weeklyWageK: 80,
      stats: { apps: 20, mins: 1580, goals: 7, assists: 6, xg: 5.9, xa: 5.2, passAcc: 81.9, keyPass90: 2.2, dribbles90: 4.4, defAct90: 2.2, avgRating: 7.62 },
      attrs: { pac: 91, sho: 78, pas: 79, dri: 89, def: 46, phy: 72 },
      archetype: '北欧内马尔式单挑爆破手', strengths: ['一对一过人极强', '加速变向爆发', '远射威胁'],
      weaknesses: ['伤病史监测', '防守专注度'], injuryRisk: '中', adaptRisk: '低',
      scoutNote: '在莱比锡完全兑现单挑爆点属性，21岁身价稳步向7500万欧攀升，英超豪门重点关注对象。',
      formRatings: [8.0, 7.5, 7.8, 7.2, 7.7]
    },
    {
      id: 'assan-ouedraogo', name: '阿桑·韦德拉奥果', en: 'Assan Ouédraogo', club: 'RB莱比锡',
      nat: '德国', flag: '🇩🇪', dob: '2006-05-09', pos: 'CM', posGroup: 'MID', secPos: ['CAM', 'LW'],
      height: 191, foot: '双足', number: 20, contract: '2029',
      ca: 78, pa: 90, tier: 'S', marketValue: 36, releaseClause: null, weeklyWageK: 55,
      stats: { apps: 18, mins: 1290, goals: 4, assists: 5, xg: 3.4, xa: 4.1, passAcc: 85.4, keyPass90: 1.9, dribbles90: 3.0, defAct90: 3.9, avgRating: 7.44 },
      attrs: { pac: 84, sho: 75, pas: 80, dri: 85, def: 71, phy: 84 },
      archetype: '高大推进型博格巴式中场', strengths: ['191cm配极致带球推进', '双足均衡', '后插上冲击力'],
      weaknesses: ['伤病预防与负荷控制', '无球位置纪律'], injuryRisk: '中高', adaptRisk: '低',
      scoutNote: '摆脱早期伤病困扰后在德甲大放异彩，身材与脚下结合极为稀缺，具备极高成长天花板。',
      formRatings: [7.8, 7.3, 7.6, 7.1, 7.5]
    },

    // ==================== 法甲 (Ligue 1) ====================
    {
      id: 'desire-doue', name: '德西雷·杜埃', en: 'Désiré Doué', club: '巴黎圣日耳曼',
      nat: '法国', flag: '🇫🇷', dob: '2005-06-03', pos: 'RW', posGroup: 'WNG', secPos: ['LW', 'CAM'],
      height: 181, foot: '右脚', number: 14, contract: '2029',
      ca: 88, pa: 96, tier: 'S+', marketValue: 125, releaseClause: null, weeklyWageK: 210,
      stats: { apps: 22, mins: 1840, goals: 11, assists: 10, xg: 9.2, xa: 8.5, passAcc: 86.2, keyPass90: 2.9, dribbles90: 4.7, defAct90: 2.8, avgRating: 8.22 },
      attrs: { pac: 89, sho: 84, pas: 86, dri: 94, def: 58, phy: 79 },
      archetype: '双足华丽全能前场超级核', strengths: ['双足射门盘带无死角', '核心力量稳', '大场面爆发力'],
      weaknesses: ['偶有粘球倾向', '防守犯规'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '21岁已跻身世界足坛最顶级的攻击手行列，兼具华丽球风与欧冠级硬仗输出，未来金球有力争夺者。',
      formRatings: [8.7, 8.2, 8.5, 7.6, 8.4]
    },
    {
      id: 'joao-neves', name: '若昂·内维斯', en: 'João Neves', club: '巴黎圣日耳曼',
      nat: '葡萄牙', flag: '🇵🇹', dob: '2004-09-27', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 174, foot: '右脚', number: 87, contract: '2029',
      ca: 88, pa: 94, tier: 'S+', marketValue: 130, releaseClause: null, weeklyWageK: 190,
      stats: { apps: 23, mins: 1990, goals: 4, assists: 7, xg: 3.1, xa: 5.9, passAcc: 92.4, keyPass90: 2.1, dribbles90: 2.3, defAct90: 6.7, avgRating: 8.08 },
      attrs: { pac: 82, sho: 74, pas: 89, dri: 88, def: 86, phy: 84 },
      archetype: '永动机全能铁肺中场引擎', strengths: ['抢断与争顶超出身高想象', '抗压传导无懈可击', '90分钟满格跑动'],
      weaknesses: ['绝对身高限制', '远射频率'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '当今足坛U23第一全能中场引擎，22岁已将维拉蒂的细腻与坎特的覆盖完美融合。',
      formRatings: [8.3, 8.0, 8.4, 7.8, 8.1]
    },
    {
      id: 'warren-zaire-emery', name: '沃伦·扎伊尔-埃梅里', en: 'Warren Zaïre-Emery', club: '巴黎圣日耳曼',
      nat: '法国', flag: '🇫🇷', dob: '2006-03-08', pos: 'CM', posGroup: 'MID', secPos: ['CDM', 'RB'],
      height: 178, foot: '右脚', number: 33, contract: '2029',
      ca: 84, pa: 92, tier: 'S', marketValue: 85, releaseClause: null, weeklyWageK: 180,
      stats: { apps: 21, mins: 1760, goals: 4, assists: 5, xg: 3.2, xa: 4.3, passAcc: 90.6, keyPass90: 1.6, dribbles90: 2.3, defAct90: 5.2, avgRating: 7.68 },
      attrs: { pac: 83, sho: 75, pas: 85, dri: 85, def: 81, phy: 85 },
      archetype: '重装推进型青训队长中场', strengths: ['推进突破对抗极强', '球商早熟稳定', '客串多位置稳健'],
      weaknesses: ['最后一传想象力', '左脚使用频率'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '20岁已累计超过160场一线队赛事，巴黎青训标杆与法国队未来中场铁打主力。',
      formRatings: [7.9, 7.6, 7.8, 7.4, 7.7]
    },
    {
      id: 'bradley-barcola', name: '布拉德利·巴尔科拉', en: 'Bradley Barcola', club: '巴黎圣日耳曼',
      nat: '法国', flag: '🇫🇷', dob: '2002-09-02', pos: 'LW', posGroup: 'WNG', secPos: ['RW'],
      height: 186, foot: '右脚', number: 29, contract: '2028',
      ca: 86, pa: 91, tier: 'S', marketValue: 88, releaseClause: null, weeklyWageK: 175,
      stats: { apps: 22, mins: 1790, goals: 11, assists: 8, xg: 9.8, xa: 6.9, passAcc: 83.2, keyPass90: 2.3, dribbles90: 4.1, defAct90: 2.0, avgRating: 7.94 },
      attrs: { pac: 93, sho: 82, pas: 81, dri: 89, def: 46, phy: 74 },
      archetype: '修长高速纵向撕裂型左边锋', strengths: ['大步幅反击极速', '远门柱抢点包抄', '斜插防线身后'],
      weaknesses: ['强硬身体对抗', '背身护球'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '24岁步入成熟收割期，法甲与欧冠双线火力稳定，是极具战术价值的边路终结者。',
      formRatings: [8.3, 7.8, 8.1, 7.5, 8.0]
    },
    {
      id: 'lamine-camara', name: '拉明·卡马拉', en: 'Lamine Camara', club: '摩纳哥',
      nat: '塞内加尔', flag: '🇸🇳', dob: '2004-01-01', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 173, foot: '右脚', number: 15, contract: '2029',
      ca: 80, pa: 88, tier: 'A+', marketValue: 40, releaseClause: null, weeklyWageK: 58,
      stats: { apps: 21, mins: 1780, goals: 4, assists: 6, xg: 3.1, xa: 5.1, passAcc: 87.2, keyPass90: 2.1, dribbles90: 1.9, defAct90: 5.9, avgRating: 7.56 },
      attrs: { pac: 82, sho: 75, pas: 83, dri: 81, def: 81, phy: 80 },
      archetype: '非洲B2B铁肺定位球高手', strengths: ['覆盖跑动积极', '角球任意球脚法出色', '反抢转换快'],
      weaknesses: ['高空争顶', '对抗中偶发吃牌'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '连续两届非洲年度最佳年轻球员，22岁已是摩纳哥中场节拍器，4000万欧档极高性价比中场。',
      formRatings: [7.8, 7.5, 7.7, 7.3, 7.6]
    },
    {
      id: 'guillaume-restes', name: '纪尧姆·雷斯特', en: 'Guillaume Restes', club: '图卢兹',
      nat: '法国', flag: '🇫🇷', dob: '2005-03-11', pos: 'GK', posGroup: 'GK', secPos: [],
      height: 188, foot: '左脚', number: 50, contract: '2028',
      ca: 79, pa: 89, tier: 'S', marketValue: 30, releaseClause: null, weeklyWageK: 40,
      stats: { apps: 21, mins: 1890, goals: 0, assists: 0, xg: 0, xa: 0.2, passAcc: 81.9, keyPass90: 0.1, dribbles90: 0.1, defAct90: 4.1, avgRating: 7.42 },
      attrs: { pac: 63, sho: 80, pas: 81, dri: 80, def: 81, phy: 78 },
      archetype: '左脚敏捷反应型新星门将', strengths: ['左脚精准发动长传', '门线近射扑救神速', '心理素质过硬'],
      weaknesses: ['188cm防高空传中略吃亏', '出击摘球时机'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '21岁已坐稳法甲主力门将三个完整赛季，3000万欧预算即可拿下的法国未来国门人选。',
      formRatings: [7.8, 7.3, 7.6, 7.1, 7.4]
    },

    // ==================== 意甲 (Serie A) ====================
    {
      id: 'kenan-yildiz', name: '凯南·伊尔迪兹', en: 'Kenan Yıldız', club: '尤文图斯',
      nat: '土耳其', flag: '🇹🇷', dob: '2005-05-04', pos: 'LW', posGroup: 'WNG', secPos: ['CAM', 'CF'],
      height: 185, foot: '双足', number: 10, contract: '2029',
      ca: 85, pa: 94, tier: 'S+', marketValue: 96, releaseClause: null, weeklyWageK: 155,
      stats: { apps: 22, mins: 1860, goals: 10, assists: 8, xg: 8.3, xa: 6.9, passAcc: 85.1, keyPass90: 2.7, dribbles90: 4.2, defAct90: 2.3, avgRating: 7.98 },
      attrs: { pac: 87, sho: 84, pas: 85, dri: 91, def: 48, phy: 77 },
      archetype: '皮耶罗式现代10号核心', strengths: ['双足内切兜射', '身高与柔韧性兼具', '前场持球核心气质'],
      weaknesses: ['无球防守回位', '极高压逼抢下的出球'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '身披尤文10号实现质变飞跃，21岁已成为意甲最具观赏性与商业价值的头牌新星。',
      formRatings: [8.4, 7.9, 8.2, 7.5, 8.0]
    },
    {
      id: 'francesco-camarda', name: '弗朗切斯科·卡马尔达', en: 'Francesco Camarda', club: 'AC米兰',
      nat: '意大利', flag: '🇮🇹', dob: '2008-03-10', pos: 'ST', posGroup: 'FWD', secPos: ['CF'],
      height: 184, foot: '右脚', number: 73, contract: '2030',
      ca: 76, pa: 92, tier: 'S+', marketValue: 34, releaseClause: null, weeklyWageK: 36,
      stats: { apps: 17, mins: 1020, goals: 6, assists: 2, xg: 5.3, xa: 1.7, passAcc: 77.4, keyPass90: 1.0, dribbles90: 1.6, defAct90: 1.5, avgRating: 7.42 },
      attrs: { pac: 83, sho: 81, pas: 70, dri: 78, def: 38, phy: 76 },
      archetype: '天生禁区杀手型纯正9号', strengths: ['鬼魅门前跑位嗅觉', '双脚抢点干脆', '头球时机极佳'],
      weaknesses: ['意甲肌肉对抗仍需增重', '回撤组织串联'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '意大利青训史级进球纪录保持者，结束莱切租借历练回归圣西罗后迅速兑现进球直觉，18岁前途无量。',
      formRatings: [7.9, 7.2, 7.6, 7.0, 7.5]
    },
    {
      id: 'nico-paz', name: '尼科·帕斯', en: 'Nico Paz', club: '科莫',
      nat: '阿根廷', flag: '🇦🇷', dob: '2004-09-08', pos: 'CAM', posGroup: 'MID', secPos: ['CM', 'RW'],
      height: 186, foot: '左脚', number: 79, contract: '2029',
      ca: 83, pa: 91, tier: 'S', marketValue: 66, releaseClause: null, weeklyWageK: 75,
      stats: { apps: 21, mins: 1820, goals: 8, assists: 9, xg: 6.7, xa: 7.8, passAcc: 86.0, keyPass90: 3.0, dribbles90: 3.4, defAct90: 3.0, avgRating: 7.92 },
      attrs: { pac: 82, sho: 83, pas: 87, dri: 88, def: 59, phy: 79 },
      archetype: '高大左脚全能前腰', strengths: ['外围重炮远射', '身高配优雅盘带', '前插头球与直塞兼备'],
      weaknesses: ['高速防反回防', '右脚处理球'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '在法布雷加斯麾下成长为意甲第一前腰级存在，阿根廷国家队重点培养对象，皇马保留回购权。',
      formRatings: [8.3, 7.9, 8.1, 7.6, 7.8]
    },
    {
      id: 'franco-mastantuono', name: '弗朗科·马斯坦图诺', en: 'Franco Mastantuono', club: '佛罗伦萨',
      nat: '阿根廷', flag: '🇦🇷', dob: '2007-08-14', pos: 'CAM', posGroup: 'MID', secPos: ['RW'],
      height: 177, foot: '左脚', number: 30, contract: '2031',
      ca: 81, pa: 95, tier: 'S+', marketValue: 78, releaseClause: null, weeklyWageK: 90,
      stats: { apps: 20, mins: 1510, goals: 7, assists: 7, xg: 5.8, xa: 6.2, passAcc: 84.8, keyPass90: 2.8, dribbles90: 3.9, defAct90: 2.4, avgRating: 7.78 },
      attrs: { pac: 84, sho: 82, pas: 86, dri: 90, def: 50, phy: 71 },
      archetype: '河床系黄金左脚天才组织者', strengths: ['任意球大师级脚法', '肋部摆脱创造力', '远射弧线'],
      weaknesses: ['意甲高强度身体贴防', '右脚终结'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '皇马高价签下后外租意甲佛罗伦萨迅速打出身价，19岁展现阿根廷新一代10号领军人物气质。',
      formRatings: [8.2, 7.7, 8.0, 7.3, 7.8]
    },
    {
      id: 'rodrigo-mora', name: '罗德里戈·莫拉', en: 'Rodrigo Mora', club: '罗马',
      nat: '葡萄牙', flag: '🇵🇹', dob: '2007-05-05', pos: 'CAM', posGroup: 'MID', secPos: ['LW', 'CF'],
      height: 168, foot: '右脚', number: 86, contract: '2031',
      ca: 81, pa: 93, tier: 'S+', marketValue: 68, releaseClause: null, weeklyWageK: 85,
      stats: { apps: 20, mins: 1490, goals: 8, assists: 6, xg: 6.6, xa: 5.5, passAcc: 85.6, keyPass90: 2.6, dribbles90: 4.3, defAct90: 2.1, avgRating: 7.76 },
      attrs: { pac: 85, sho: 81, pas: 85, dri: 91, def: 44, phy: 63 },
      archetype: '葡萄牙精灵型影锋/前腰', strengths: ['极致微操盘带', '禁区前沿灵巧搓射', '反抢敏捷度'],
      weaknesses: ['身高与防空劣势', '硬仗身体对抗'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '登陆意甲罗马后凭惊艳灵性征服奥林匹克球场，19岁潜力评估稳居世界U20前十。',
      formRatings: [8.1, 7.6, 8.0, 7.3, 7.8]
    },
    {
      id: 'giorgio-scalvini', name: '乔尔焦·斯卡尔维尼', en: 'Giorgio Scalvini', club: '亚特兰大',
      nat: '意大利', flag: '🇮🇹', dob: '2003-12-11', pos: 'CB', posGroup: 'DEF', secPos: ['CDM'],
      height: 194, foot: '右脚', number: 42, contract: '2029',
      ca: 83, pa: 90, tier: 'S', marketValue: 55, releaseClause: null, weeklyWageK: 82,
      stats: { apps: 20, mins: 1740, goals: 2, assists: 2, xg: 1.7, xa: 1.3, passAcc: 88.4, keyPass90: 0.7, dribbles90: 1.1, defAct90: 6.2, avgRating: 7.58 },
      attrs: { pac: 77, sho: 58, pas: 81, dri: 76, def: 86, phy: 85 },
      archetype: '意式古典优雅高大中卫', strengths: ['制空与拦截统治力', '插上助攻意识', '可客串防守后腰'],
      weaknesses: ['转身冲刺极速', '膝伤后的负荷监测'], injuryRisk: '中', adaptRisk: '低',
      scoutNote: '伤愈满血归来的意大利防线未来栋梁，23岁战术理解力出众，是5500万欧档位优质中卫人选。',
      formRatings: [7.8, 7.5, 7.7, 7.3, 7.6]
    },

    // ==================== 葡超 / 荷甲 / 奥超 / 英冠 ====================
    {
      id: 'joao-simoes', name: '若昂·西蒙斯', en: 'João Simões', club: '葡萄牙体育',
      nat: '葡萄牙', flag: '🇵🇹', dob: '2007-01-06', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 175, foot: '右脚', number: 52, contract: '2030',
      ca: 77, pa: 89, tier: 'S', marketValue: 28, releaseClause: 80, weeklyWageK: 32,
      stats: { apps: 20, mins: 1520, goals: 3, assists: 5, xg: 2.2, xa: 4.1, passAcc: 90.2, keyPass90: 1.8, dribbles90: 2.0, defAct90: 5.4, avgRating: 7.46 },
      attrs: { pac: 78, sho: 70, pas: 83, dri: 82, def: 79, phy: 76 },
      archetype: '葡体新核节拍器中场', strengths: ['控球梳理稳健', '大局观超越同龄', '中场拼抢积极'],
      weaknesses: ['身体高度', '门前得分能力'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '阿尔科谢特青训又一中场瑰宝，19岁已在葡超和欧冠稳健输出，3000万欧级极高ROI潜力股。',
      formRatings: [7.7, 7.4, 7.6, 7.2, 7.5]
    },
    {
      id: 'ousmane-diomande', name: '奥斯曼·迪奥曼德', en: 'Ousmane Diomande', club: '葡萄牙体育',
      nat: '科特迪瓦', flag: '🇨🇮', dob: '2003-12-04', pos: 'CB', posGroup: 'DEF', secPos: ['RCB'],
      height: 190, foot: '右脚', number: 26, contract: '2029',
      ca: 82, pa: 89, tier: 'A+', marketValue: 52, releaseClause: 80, weeklyWageK: 68,
      stats: { apps: 21, mins: 1850, goals: 2, assists: 1, xg: 1.8, xa: 0.9, passAcc: 91.1, keyPass90: 0.5, dribbles90: 1.0, defAct90: 6.1, avgRating: 7.58 },
      attrs: { pac: 84, sho: 52, pas: 81, dri: 76, def: 83, phy: 88 },
      archetype: '非洲铁塔出球中卫', strengths: ['对抗力量顶尖', '回追速度快', '带球破第一道逼抢'],
      weaknesses: ['防守注意力偶有松懈', '禁区犯规控制'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '23岁已具备英超主力中卫的全部身体与出球条件，5500万欧左右即可敲定，非洲防线顶级资产。',
      formRatings: [7.8, 7.5, 7.7, 7.3, 7.6]
    },
    {
      id: 'nestory-irankunda', name: '内斯托里·伊兰昆达', en: 'Nestory Irankunda', club: '葡萄牙体育',
      nat: '澳大利亚', flag: '🇦🇺', dob: '2006-02-09', pos: 'RW', posGroup: 'WNG', secPos: ['ST', 'LW'],
      height: 175, foot: '右脚', number: 19, contract: '2030',
      ca: 76, pa: 88, tier: 'A+', marketValue: 22, releaseClause: 60, weeklyWageK: 36,
      stats: { apps: 19, mins: 1210, goals: 6, assists: 4, xg: 4.9, xa: 3.4, passAcc: 76.8, keyPass90: 1.5, dribbles90: 3.6, defAct90: 1.9, avgRating: 7.38 },
      attrs: { pac: 95, sho: 81, pas: 70, dri: 82, def: 42, phy: 76 },
      archetype: '大洋洲火箭炮暴力边锋', strengths: ['世界级爆发速度95', '重炮任意球与远射', '反击冲击力无解'],
      weaknesses: ['传切配合细腻度', '战术站位纪律'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '转战葡超平台后彻底释放恐怖速度与重炮脚法，20岁的大洋洲第一天才，投资性价比极高。',
      formRatings: [7.9, 7.2, 7.6, 6.9, 7.4]
    },
    {
      id: 'claudio-echeverri', name: '克劳迪奥·埃切维里', en: 'Claudio Echeverri', club: '本菲卡',
      nat: '阿根廷', flag: '🇦🇷', dob: '2006-01-02', pos: 'CAM', posGroup: 'MID', secPos: ['LW'],
      height: 171, foot: '右脚', number: 19, contract: '2029',
      ca: 79, pa: 91, tier: 'S', marketValue: 42, releaseClause: null, weeklyWageK: 58,
      stats: { apps: 20, mins: 1460, goals: 7, assists: 8, xg: 5.9, xa: 6.7, passAcc: 84.5, keyPass90: 2.9, dribbles90: 4.5, defAct90: 2.0, avgRating: 7.72 },
      attrs: { pac: 86, sho: 79, pas: 84, dri: 90, def: 42, phy: 63 },
      archetype: '小魔鬼灵动突破前腰', strengths: ['低重心连续变向过人', '反击持球推进', '直塞穿透力'],
      weaknesses: ['身体对抗吃亏', '防守贡献度低'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '曼城租借至本菲卡练级效果拔群，20岁在葡超与欧冠大杀四方，具备顶级攻击中场潜质。',
      formRatings: [8.1, 7.6, 7.9, 7.3, 7.7]
    },
    {
      id: 'samu-aghehowa', name: '萨穆·阿格霍瓦', en: 'Samu Aghehowa', club: '波尔图',
      nat: '西班牙', flag: '🇪🇸', dob: '2004-05-05', pos: 'ST', posGroup: 'FWD', secPos: ['CF'],
      height: 193, foot: '右脚', number: 9, contract: '2029',
      ca: 83, pa: 91, tier: 'S', marketValue: 68, releaseClause: 100, weeklyWageK: 92,
      stats: { apps: 22, mins: 1840, goals: 16, assists: 3, xg: 14.1, xa: 2.4, passAcc: 74.2, keyPass90: 0.9, dribbles90: 1.8, defAct90: 1.6, avgRating: 7.84 },
      attrs: { pac: 88, sho: 85, pas: 69, dri: 78, def: 42, phy: 91 },
      archetype: '魔兽级冲击力强力中锋', strengths: ['193cm恐怖力量+速度', '头球轰炸能力', '禁区强吃中卫'],
      weaknesses: ['精细背身做球', '远距离配合'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '波尔图当家神锋与西班牙9号位未来主力，22岁场均0.73球效率惊人，违约金1亿欧已被多家英超豪门瞄准。',
      formRatings: [8.4, 7.8, 8.1, 7.4, 7.7]
    },
    {
      id: 'mika-godts', name: '米卡·戈茨', en: 'Mika Godts', club: '阿贾克斯',
      nat: '比利时', flag: '🇧🇪', dob: '2005-06-07', pos: 'LW', posGroup: 'WNG', secPos: ['RW'],
      height: 176, foot: '右脚', number: 11, contract: '2029',
      ca: 78, pa: 88, tier: 'A+', marketValue: 30, releaseClause: null, weeklyWageK: 42,
      stats: { apps: 21, mins: 1680, goals: 8, assists: 7, xg: 6.7, xa: 5.9, passAcc: 82.1, keyPass90: 2.4, dribbles90: 4.6, defAct90: 1.9, avgRating: 7.64 },
      attrs: { pac: 88, sho: 77, pas: 78, dri: 88, def: 42, phy: 66 },
      archetype: '阿扎尔式灵巧内切左边锋', strengths: ['一对一过人成功率高', '内切兜射技巧', '敏捷加速'],
      weaknesses: ['对抗强度', '高强度赛程稳定性'], injuryRisk: '中', adaptRisk: '低',
      scoutNote: '阿贾克斯复兴期锋线王牌，21岁荷甲过人王级别数据，3000万欧预算即可撬动的五大联赛潜力股。',
      formRatings: [8.0, 7.5, 7.8, 7.2, 7.7]
    },
    {
      id: 'ricardo-pepi', name: '里卡多·佩皮', en: 'Ricardo Pepi', club: 'PSV埃因霍温',
      nat: '美国', flag: '🇺🇸', dob: '2003-01-09', pos: 'ST', posGroup: 'FWD', secPos: ['CF'],
      height: 185, foot: '右脚', number: 9, contract: '2030',
      ca: 81, pa: 87, tier: 'A+', marketValue: 34, releaseClause: null, weeklyWageK: 62,
      stats: { apps: 20, mins: 1540, goals: 13, assists: 3, xg: 11.4, xa: 2.5, passAcc: 78.8, keyPass90: 1.2, dribbles90: 1.5, defAct90: 1.7, avgRating: 7.68 },
      attrs: { pac: 84, sho: 84, pas: 73, dri: 78, def: 44, phy: 79 },
      archetype: '高效门前抢点型全能射手', strengths: ['禁区内终结转化率极高', '反越位跑位敏锐', '双脚射门均衡'],
      weaknesses: ['独自持球突破', '高压背身对抗'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '23岁美国国家队头号射手，荷甲与欧冠双线高效得分，3500万欧档极稳健的中锋引援选择。',
      formRatings: [8.2, 7.6, 7.8, 7.2, 7.6]
    },
    {
      id: 'karim-konate', name: '卡里姆·科纳特', en: 'Karim Konaté', club: '萨尔茨堡红牛',
      nat: '科特迪瓦', flag: '🇨🇮', dob: '2004-03-21', pos: 'ST', posGroup: 'FWD', secPos: ['LW'],
      height: 178, foot: '右脚', number: 19, contract: '2029',
      ca: 78, pa: 88, tier: 'A+', marketValue: 28, releaseClause: null, weeklyWageK: 42,
      stats: { apps: 19, mins: 1490, goals: 11, assists: 4, xg: 9.8, xa: 3.1, passAcc: 76.5, keyPass90: 1.4, dribbles90: 2.6, defAct90: 2.0, avgRating: 7.52 },
      attrs: { pac: 91, sho: 81, pas: 71, dri: 82, def: 42, phy: 76 },
      archetype: '非洲极速突击型射手', strengths: ['反击冲刺速度极快', '高位逼抢凶猛', '弹跳抢点出色'],
      weaknesses: ['大伤后状态延续性', '阵地战配合'], injuryRisk: '中', adaptRisk: '中',
      scoutNote: '萨尔茨堡红牛流水线出品的又一非洲速度型神锋，22岁性价比极佳，非常适合反击体系球队。',
      formRatings: [8.0, 7.3, 7.7, 7.1, 7.5]
    },
    {
      id: 'bae-jun-ho', name: '裴峻浩', en: 'Bae Jun-ho', club: '斯托克城',
      nat: '韩国', flag: '🇰🇷', dob: '2003-08-21', pos: 'CAM', posGroup: 'MID', secPos: ['LW', 'CM'],
      height: 180, foot: '右脚', number: 10, contract: '2028',
      ca: 76, pa: 85, tier: 'A', marketValue: 16, releaseClause: null, weeklyWageK: 34,
      stats: { apps: 23, mins: 1920, goals: 6, assists: 8, xg: 5.1, xa: 6.9, passAcc: 83.6, keyPass90: 2.5, dribbles90: 3.0, defAct90: 2.8, avgRating: 7.46 },
      attrs: { pac: 81, sho: 74, pas: 81, dri: 84, def: 56, phy: 73 },
      archetype: '英冠锤炼型技术流前腰', strengths: ['英式高对抗下稳控球', '斜传视野开阔', '勤奋无球跑动'],
      weaknesses: ['爆发极速一般', '门前射门力度'], injuryRisk: '低', adaptRisk: '极低',
      scoutNote: '23岁已成为英冠顶级组织中场并稳居韩国国家队轮换，1500万欧档极低风险升级英超目标。',
      formRatings: [7.8, 7.4, 7.6, 7.1, 7.5]
    },

    // ==================== 南美洲 (South America: 巴甲 & 阿甲) ====================
    {
      id: 'allan-elias', name: '阿兰·埃利亚斯', en: 'Allan Elias', club: '帕尔梅拉斯',
      nat: '巴西', flag: '🇧🇷', dob: '2004-04-19', pos: 'CM', posGroup: 'MID', secPos: ['RW', 'CAM'],
      height: 178, foot: '左脚', number: 40, contract: '2029',
      ca: 76, pa: 88, tier: 'A+', marketValue: 20, releaseClause: 60, weeklyWageK: 26,
      stats: { apps: 24, mins: 1910, goals: 6, assists: 7, xg: 5.0, xa: 5.8, passAcc: 85.4, keyPass90: 2.2, dribbles90: 3.2, defAct90: 3.8, avgRating: 7.54 },
      attrs: { pac: 84, sho: 75, pas: 81, dri: 85, def: 64, phy: 74 },
      archetype: '帕尔梅拉斯全能左脚推进手', strengths: ['右肋推进与穿插', '攻防覆盖积极', '左脚弧线传射'],
      weaknesses: ['欧洲节奏适应', '高空对抗'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '埃斯特旺离队后帕尔梅拉斯涌现的新生代引擎，22岁攻守全面，2000万欧左右极富欧陆抄底价值。',
      formRatings: [7.9, 7.4, 7.7, 7.2, 7.5]
    },
    {
      id: 'breno-bidon', name: '布雷诺·比东', en: 'Breno Bidon', club: '科林蒂安',
      nat: '巴西', flag: '🇧🇷', dob: '2005-02-20', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 174, foot: '左脚', number: 27, contract: '2029',
      ca: 76, pa: 89, tier: 'S', marketValue: 22, releaseClause: 50, weeklyWageK: 24,
      stats: { apps: 23, mins: 1860, goals: 3, assists: 6, xg: 2.4, xa: 5.1, passAcc: 89.2, keyPass90: 1.9, dribbles90: 2.4, defAct90: 5.1, avgRating: 7.48 },
      attrs: { pac: 79, sho: 70, pas: 84, dri: 84, def: 77, phy: 72 },
      archetype: '桑巴左脚拖后组织节拍器', strengths: ['左脚精准直塞', '高压下盘带解围', '视野出众'],
      weaknesses: ['身材对抗偏瘦', '门前得分能力'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '巴西U20核心中场，在巴甲展现出超越年龄的组织冷静度，多家英超与葡超俱乐部已展开追踪。',
      formRatings: [7.7, 7.5, 7.6, 7.2, 7.4]
    },
    {
      id: 'gabriel-carvalho', name: '加布里埃尔·卡瓦略', en: 'Gabriel Carvalho', club: '巴西国际',
      nat: '巴西', flag: '🇧🇷', dob: '2007-08-17', pos: 'CAM', posGroup: 'MID', secPos: ['RW'],
      height: 175, foot: '右脚', number: 34, contract: '2029',
      ca: 74, pa: 89, tier: 'S', marketValue: 18, releaseClause: 60, weeklyWageK: 18,
      stats: { apps: 20, mins: 1410, goals: 5, assists: 6, xg: 4.1, xa: 5.2, passAcc: 83.4, keyPass90: 2.5, dribbles90: 3.5, defAct90: 2.0, avgRating: 7.42 },
      attrs: { pac: 83, sho: 74, pas: 81, dri: 86, def: 46, phy: 66 },
      archetype: '巴西新生代灵动10号', strengths: ['想象力丰富的直塞', '轻盈过人步伐', '大心脏远射'],
      weaknesses: ['防守投入', '对抗力量'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '19岁已坐稳巴西国际主力组织位，典型南美高ROI淘宝标的，预计2年内登陆欧洲五大联赛。',
      formRatings: [7.8, 7.3, 7.6, 7.0, 7.4]
    },
    {
      id: 'ian-subiabre', name: '伊恩·苏比亚布雷', en: 'Ian Subiabre', club: '蒂格雷',
      nat: '阿根廷', flag: '🇦🇷', dob: '2007-01-01', pos: 'LW', posGroup: 'WNG', secPos: ['RW', 'ST'],
      height: 171, foot: '左脚', number: 11, contract: '2028',
      ca: 74, pa: 89, tier: 'S', marketValue: 16, releaseClause: 35, weeklyWageK: 16,
      stats: { apps: 21, mins: 1580, goals: 7, assists: 5, xg: 5.8, xa: 4.4, passAcc: 80.2, keyPass90: 2.1, dribbles90: 4.2, defAct90: 2.2, avgRating: 7.46 },
      attrs: { pac: 88, sho: 77, pas: 76, dri: 87, def: 44, phy: 66 },
      archetype: '潘帕斯快马内切边锋', strengths: ['爆发加速凌厉', '禁区小角度终结', '极具侵略性'],
      weaknesses: ['身高制空', '传球时机判断'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '河床青训瑰宝外租蒂格雷获得稳定首发后数据井喷，19岁身价尚处洼地，极具抢签价值。',
      formRatings: [7.9, 7.4, 7.6, 7.0, 7.5]
    },
    {
      id: 'maher-carrizo', name: '马赫·卡里索', en: 'Maher Carrizo', club: '萨斯菲尔德',
      nat: '阿根廷', flag: '🇦🇷', dob: '2006-02-19', pos: 'RW', posGroup: 'WNG', secPos: ['ST'],
      height: 178, foot: '左脚', number: 28, contract: '2028',
      ca: 75, pa: 88, tier: 'A+', marketValue: 15, releaseClause: 28, weeklyWageK: 15,
      stats: { apps: 22, mins: 1640, goals: 8, assists: 5, xg: 6.8, xa: 4.1, passAcc: 79.4, keyPass90: 1.9, dribbles90: 3.6, defAct90: 2.3, avgRating: 7.44 },
      attrs: { pac: 87, sho: 79, pas: 75, dri: 84, def: 48, phy: 72 },
      archetype: '左脚逆足抢点型边锋', strengths: ['左脚内切弧线射门', '反击嗅觉敏锐', '门前冷静'],
      weaknesses: ['右脚弱势', '阵地战背身'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '萨斯菲尔德青训最新王牌，20岁阿甲高效输出，违约金亲民，欧洲中游与葡荷豪门争抢目标。',
      formRatings: [7.8, 7.3, 7.7, 7.1, 7.4]
    },

    // ==================== 亚洲 (Asia: 中超 / J1 / 中亚) ====================
    {
      id: 'wang-yudong', name: '王钰栋', en: 'Wang Yudong', club: '浙江FC',
      nat: '中国', flag: '🇨🇳', dob: '2006-11-23', pos: 'LW', posGroup: 'WNG', secPos: ['ST'],
      height: 181, foot: '右脚', number: 39, contract: '2028',
      ca: 73, pa: 86, tier: 'A+', marketValue: 4.5, releaseClause: 8, weeklyWageK: 14,
      stats: { apps: 25, mins: 2040, goals: 12, assists: 7, xg: 10.1, xa: 5.8, passAcc: 80.2, keyPass90: 2.0, dribbles90: 3.8, defAct90: 2.0, avgRating: 7.62 },
      attrs: { pac: 89, sho: 77, pas: 74, dri: 82, def: 42, phy: 73 },
      archetype: '中国新一代留洋级极速边锋', strengths: ['爆发力与冲刺速度亚洲顶尖', '内切冷静低射', '大赛心理成熟'],
      weaknesses: ['高强度连续对抗', '逆足左脚传中'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '20岁已在中超与世预赛展现领军实力，正受丹超等欧洲俱乐部密切求购，中国足球当前最具留洋价值资产。',
      formRatings: [8.3, 8.5, 7.9, 7.7, 7.1]
    },
    {
      id: 'kuai-jiwen', name: '蒯纪闻', en: 'Kuai Jiwen', club: '上海海港',
      nat: '中国', flag: '🇨🇳', dob: '2006-02-28', pos: 'CAM', posGroup: 'MID', secPos: ['CM', 'LW'],
      height: 176, foot: '右脚', number: 47, contract: '2029',
      ca: 71, pa: 84, tier: 'A', marketValue: 2.8, releaseClause: null, weeklyWageK: 10,
      stats: { apps: 22, mins: 1580, goals: 6, assists: 8, xg: 4.9, xa: 6.4, passAcc: 84.8, keyPass90: 2.4, dribbles90: 3.1, defAct90: 2.6, avgRating: 7.41 },
      attrs: { pac: 80, sho: 73, pas: 79, dri: 82, def: 52, phy: 68 },
      archetype: '技术灵气型组织核心前腰', strengths: ['中路带球摆脱流畅', '直塞想象力丰富', '定位球脚法'],
      weaknesses: ['对抗肌肉维度', '体能90分钟覆盖'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '中国06年龄段中路最具创造力与球商的天才中场，20岁在海港快速成长，低预算高潜力亚洲标的。',
      formRatings: [7.8, 7.4, 7.6, 7.1, 7.3]
    },
    {
      id: 'hu-hetao', name: '胡荷韬', en: 'Hu Hetao', club: '成都蓉城',
      nat: '中国', flag: '🇨🇳', dob: '2003-10-05', pos: 'LB', posGroup: 'DEF', secPos: ['RB', 'LWB'],
      height: 175, foot: '右脚', number: 2, contract: '2028',
      ca: 73, pa: 82, tier: 'A', marketValue: 2.5, releaseClause: null, weeklyWageK: 12,
      stats: { apps: 26, mins: 2240, goals: 3, assists: 6, xg: 2.1, xa: 4.9, passAcc: 82.9, keyPass90: 1.5, dribbles90: 2.1, defAct90: 5.4, avgRating: 7.38 },
      attrs: { pac: 84, sho: 64, pas: 75, dri: 76, def: 75, phy: 76 },
      archetype: '铁肺双边通吃型翼卫', strengths: ['左右边路无缝切换', '拼抢韧性极强', '前插内切威胁'],
      weaknesses: ['绝对防空身高', '高压传中精度'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '23岁已稳坐中超豪强与国足主力边卫，性价比极高，具备留洋日韩或欧洲次级联赛的扎实功底。',
      formRatings: [7.6, 7.4, 7.5, 7.1, 7.3]
    },
    {
      id: 'behram-abduweli', name: '拜合拉木', en: 'Behram Abduweli', club: '深圳新鹏城',
      nat: '中国', flag: '🇨🇳', dob: '2003-03-08', pos: 'ST', posGroup: 'FWD', secPos: ['RW'],
      height: 188, foot: '右脚', number: 27, contract: '2028',
      ca: 72, pa: 81, tier: 'A', marketValue: 2.2, releaseClause: null, weeklyWageK: 11,
      stats: { apps: 24, mins: 1960, goals: 9, assists: 4, xg: 8.1, xa: 3.1, passAcc: 74.6, keyPass90: 1.1, dribbles90: 1.8, defAct90: 3.4, avgRating: 7.26 },
      attrs: { pac: 83, sho: 74, pas: 68, dri: 73, def: 58, phy: 84 },
      archetype: '硬汉高压逼抢型支点前锋', strengths: ['188cm强悍对抗', '不知疲倦前场逼抢', '头球争顶出色'],
      weaknesses: ['门前第一脚停球精度', '控球精细度'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '23岁拥有中超罕见的强硬对抗与防守投入度，国家队关键战屡建奇功，极佳实用型支点前锋。',
      formRatings: [7.7, 7.1, 7.4, 6.9, 7.3]
    },
    {
      id: 'ryunosuke-sato', name: '佐藤龙之介', en: 'Ryunosuke Sato', club: 'FC东京',
      nat: '日本', flag: '🇯🇵', dob: '2006-10-16', pos: 'CAM', posGroup: 'MID', secPos: ['CM', 'RW'],
      height: 171, foot: '右脚', number: 39, contract: '2028',
      ca: 73, pa: 87, tier: 'A+', marketValue: 6.5, releaseClause: null, weeklyWageK: 12,
      stats: { apps: 24, mins: 1840, goals: 7, assists: 9, xg: 5.8, xa: 7.5, passAcc: 86.4, keyPass90: 2.6, dribbles90: 3.3, defAct90: 3.1, avgRating: 7.58 },
      attrs: { pac: 82, sho: 74, pas: 82, dri: 84, def: 56, phy: 66 },
      archetype: '日式高智商敏捷前腰', strengths: ['一脚出球节奏极快', '无球跑位鬼魅', '技术细腻失误少'],
      weaknesses: ['身材力量偏弱', '高空球'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '20岁已被视为下一位登陆五大联赛的日本核心中场，不足800万欧即可签下的超级高ROI亚洲新星。',
      formRatings: [7.9, 7.5, 7.7, 7.3, 7.6]
    },
    {
      id: 'dastan-satpaev', name: '达斯坦·萨特帕耶夫', en: 'Dastan Satpaev', club: '阿拉木图凯拉特',
      nat: '哈萨克斯坦', flag: '🇰🇿', dob: '2008-08-12', pos: 'ST', posGroup: 'FWD', secPos: ['LW', 'RW'],
      height: 176, foot: '双足', number: 9, contract: '2028',
      ca: 73, pa: 89, tier: 'S', marketValue: 12, releaseClause: null, weeklyWageK: 15,
      stats: { apps: 22, mins: 1690, goals: 14, assists: 6, xg: 11.8, xa: 4.8, passAcc: 79.6, keyPass90: 1.9, dribbles90: 3.8, defAct90: 2.1, avgRating: 7.74 },
      attrs: { pac: 88, sho: 80, pas: 75, dri: 85, def: 44, phy: 72 },
      archetype: '中亚双足全能天才射手', strengths: ['双足爆射精准', '18岁碾压成年联赛', '极强门前自信'],
      weaknesses: ['欧洲顶级强度检验', '高空对抗'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '中亚足坛历史级天才，年仅18岁已受到英超豪门重点锁定，属于回报倍数极高的早期潜力蓝筹股。',
      formRatings: [8.2, 7.7, 7.9, 7.3, 7.6]
    },

    // ==================== 北美洲 (North America: 美职联 & 墨超) ====================
    {
      id: 'cavan-sullivan', name: '卡万·沙利文', en: 'Cavan Sullivan', club: '费城联合',
      nat: '美国', flag: '🇺🇸', dob: '2009-09-28', pos: 'CAM', posGroup: 'MID', secPos: ['RW', 'CM'],
      height: 174, foot: '左脚', number: 6, contract: '2028',
      ca: 72, pa: 93, tier: 'S+', marketValue: 18, releaseClause: null, weeklyWageK: 18,
      stats: { apps: 19, mins: 1180, goals: 5, assists: 7, xg: 4.1, xa: 5.9, passAcc: 84.5, keyPass90: 2.7, dribbles90: 3.7, defAct90: 2.1, avgRating: 7.52 },
      attrs: { pac: 83, sho: 75, pas: 82, dri: 87, def: 46, phy: 63 },
      archetype: '北美历史级左脚超级神童', strengths: ['17岁极致视野与控球', '左脚弧线球', '敢于主导比赛'],
      weaknesses: ['骨架尚未完全成熟', '欧洲防守压迫适应'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '曼城集团重点关注的美国世纪天才，年仅17岁已在MLS常规首发贡献高效传射，天花板高达世界级。',
      formRatings: [8.0, 7.4, 7.7, 7.1, 7.5]
    },
    {
      id: 'gilberto-mora', name: '吉尔伯托·莫拉', en: 'Gilberto Mora', club: '蒂华纳',
      nat: '墨西哥', flag: '🇲🇽', dob: '2008-10-14', pos: 'CAM', posGroup: 'MID', secPos: ['CM', 'LW'],
      height: 169, foot: '右脚', number: 19, contract: '2029',
      ca: 74, pa: 90, tier: 'S', marketValue: 16, releaseClause: 30, weeklyWageK: 16,
      stats: { apps: 22, mins: 1680, goals: 6, assists: 8, xg: 5.0, xa: 6.7, passAcc: 86.2, keyPass90: 2.8, dribbles90: 3.9, defAct90: 2.5, avgRating: 7.58 },
      attrs: { pac: 83, sho: 75, pas: 83, dri: 87, def: 52, phy: 63 },
      archetype: '墨西哥天才控球组织大师', strengths: ['狭小空间油炸丸子摆脱', '双脚敏捷衔接', '墨超史上最年轻破门纪录'],
      weaknesses: ['身高与防空', '高强度对抗'], injuryRisk: '低', adaptRisk: '中',
      scoutNote: '18岁已在墨超成为绝对战术核心并入选墨西哥国家队，西甲与荷甲球探高度推荐的北美第一明珠。',
      formRatings: [7.9, 7.6, 7.8, 7.2, 7.5]
    },
    {
      id: 'obed-vargas', name: '奥贝德·巴尔加斯', en: 'Obed Vargas', club: '西雅图海湾人',
      nat: '墨西哥', flag: '🇲🇽', dob: '2005-08-05', pos: 'CM', posGroup: 'MID', secPos: ['CDM'],
      height: 175, foot: '右脚', number: 18, contract: '2028',
      ca: 75, pa: 86, tier: 'A+', marketValue: 14, releaseClause: null, weeklyWageK: 20,
      stats: { apps: 25, mins: 2120, goals: 4, assists: 6, xg: 3.1, xa: 5.0, passAcc: 88.8, keyPass90: 1.7, dribbles90: 2.1, defAct90: 5.5, avgRating: 7.46 },
      attrs: { pac: 79, sho: 70, pas: 82, dri: 80, def: 77, phy: 75 },
      archetype: '北美全能控制型中场', strengths: ['比赛经验极其丰富', '攻守平衡稳健', '抗压分球准确'],
      weaknesses: ['绝对爆发速度', '禁区制空'], injuryRisk: '低', adaptRisk: '低',
      scoutNote: '21岁已累计超120场MLS首发经验，墨西哥新一代中场基石，1500万欧以内极佳欧洲中游引援选择。',
      formRatings: [7.7, 7.4, 7.6, 7.2, 7.5]
    }
  ];

  // 为每名球员生成完整俱乐部信息 + 5场近期比赛记录
  function seededHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function buildRecentMatches(p, clubInfo) {
    if (CUSTOM_MATCHES[p.id]) return CUSTOM_MATCHES[p.id];
    const pool = LEAGUE_OPPONENTS[clubInfo.league] || LEAGUE_OPPONENTS['英超'];
    const seed = seededHash(p.id);
    const opps = pool.opps.filter(o => o !== p.club);
    const matches = [];
    const ratings = p.formRatings || [7.6, 7.4, 7.7, 7.2, 7.5];

    const notesByPos = {
      GK: ['高接低挡完成5次关键扑救力保城门', '脚下出球成功率90%，长传精准发起反击', '封堵对手单刀球，防线指挥沉稳', '门线反应迅捷扑出近距离头球攻门', '稳健摘下高空传中，防守站位无懈可击'],
      DEF: ['防线定海神针，贡献6次解围与3次关键拦截', '后场穿透性直塞策动进攻，一对一防守滴水不漏', '制空权占优，防守回追多次化解对手反击', '稳健控球破逼抢，全场传球成功率超92%', '强硬对抗锁死对手核心前锋，展现领袖气质'],
      MID: ['掌控中场攻防节奏，送出多次肋部威胁直塞', '覆盖跑动超11.5公里，攻防转换效率极高', '狭小空间连续摆脱送出关键助攻，表现亮眼', '前场高压反抢制造破门良机，对抗占优', '冷静调度分边疏导进攻，全场传球失误极少'],
      WNG: ['边路高频一对一撕裂防线，完成5次成功过人', '内切弧线球制造杀机，持续压制对手边卫', '反击高速插上送出精准倒三角传中', '前场灵动换位策动多次威胁射门，状态上佳', '强突造犯规并贡献关键传射，边路爆点十足'],
      FWD: ['禁区内敏锐抢点推射破门，门前嗅觉顶级', '背身支点策应流畅，为边锋拉开冲刺空间', '反击高速斜插单刀冷静命中，终结高效', '高空争顶极具威慑力，连续制造门前混战', '积极前场逼抢迫使对手失误并抓住破门良机']
    };

    for (let i = 0; i < 5; i++) {
      const r = ratings[i] || 7.4;
      const isCup = i === 2 && (clubInfo.tier === '豪门' || clubInfo.tier === '欧战劲旅' || clubInfo.tier === '南美豪门' || clubInfo.tier === '中超豪门');
      const comp = isCup ? pool.cup : pool.comp;
      let opp = opps[(seed + i * 3) % opps.length];
      if (isCup && clubInfo.continent === '欧洲' && pool.cup === '欧冠') {
        const euroOpps = EURO_CUPS_OPPS.filter(o => o !== p.club);
        opp = euroOpps[(seed + i) % euroOpps.length];
      }
      const ha = ((seed + i) % 2 === 0) ? '主' : '客';
      let res = 'W';
      if (r < 7.15) res = ((seed + i) % 2 === 0) ? 'L' : 'D';
      else if (r < 7.45) res = ((seed + i) % 3 === 0) ? 'D' : 'W';

      const goalsTeam = res === 'W' ? (2 + ((seed + i) % 2)) : (res === 'D' ? (1 + ((seed + i) % 2)) : ((seed + i) % 2));
      const goalsOpp = res === 'W' ? ((seed + i) % 2) : (res === 'D' ? goalsTeam : goalsTeam + 1);
      const score = `${goalsTeam}-${goalsOpp}`;
      const min = r >= 7.8 ? 90 : (72 + ((seed + i * 7) % 19));

      let g = 0, a = 0;
      if (p.posGroup === 'FWD') {
        g = r >= 8.2 ? 2 : (r >= 7.6 ? 1 : 0);
        a = (r >= 7.8 && (seed + i) % 2 === 0) ? 1 : 0;
      } else if (p.posGroup === 'WNG') {
        g = r >= 7.8 ? 1 : 0;
        a = r >= 7.5 ? 1 : 0;
      } else if (p.posGroup === 'MID') {
        g = (r >= 8.0 && (seed + i) % 2 === 0) ? 1 : 0;
        a = r >= 7.6 ? 1 : 0;
      } else if (p.posGroup === 'DEF') {
        g = (r >= 8.0 && i === 0) ? 1 : 0;
        a = (r >= 7.7 && (seed + i) % 3 === 0) ? 1 : 0;
      }
      if (g > goalsTeam) g = goalsTeam;
      if (g + a > goalsTeam && goalsTeam > 0) a = Math.max(0, goalsTeam - g);

      const noteArr = notesByPos[p.posGroup] || notesByPos.MID;
      matches.push({
        date: MATCH_DATES[i],
        comp,
        opp,
        ha,
        score,
        res,
        min,
        g,
        a,
        rating: Number(r.toFixed(1)),
        note: noteArr[(seed + i) % noteArr.length]
      });
    }
    return matches;
  }

  const PLAYERS = RAW_PLAYERS.map(p => {
    const c = CLUB_META[p.club] || { en: p.club, league: '其他', continent: '欧洲', color: '#10b981', accent: '#06b6d4', tier: '职业俱乐部' };
    return Object.assign({}, p, {
      clubEn: c.en,
      league: c.league,
      continent: c.continent,
      clubColor: c.color,
      clubAccent: c.accent,
      clubTier: c.tier,
      recentMatches: buildRecentMatches(p, c)
    });
  });

  global.SCOUT_DB = {
    referenceDate: '2026-12-29',
    season: '2026/27',
    clubs: CLUB_META,
    players: PLAYERS
  };
})(window);

/**
 * PitchPulse U25 — 双模实时足球数据同步引擎
 * 模式 A（手机独立 APK / 纯前端直连）：直接通过 HTTPS 请求 ESPN 全球公开足球实况接口（支持 CORS），完全脱离电脑即可实时更新！
 * 模式 B（PC 本地服务）：优先走本地 server.ps1 代理并缓存至 data/live-cache.json；若离线或手机环境自动切换直连模式。
 */
(function (global) {
  'use strict';

  const LS_LIVE_KEY = 'pitchpulse_u25_live_cache_v1';

  const GLOBAL_LEAGUES = [
    { slug: 'eng.1', name: '英超 (Premier League)', continent: '欧洲' },
    { slug: 'esp.1', name: '西甲 (La Liga)', continent: '欧洲' },
    { slug: 'ger.1', name: '德甲 (Bundesliga)', continent: '欧洲' },
    { slug: 'ita.1', name: '意甲 (Serie A)', continent: '欧洲' },
    { slug: 'fra.1', name: '法甲 (Ligue 1)', continent: '欧洲' },
    { slug: 'por.1', name: '葡超 (Liga Portugal)', continent: '欧洲' },
    { slug: 'ned.1', name: '荷甲 (Eredivisie)', continent: '欧洲' },
    { slug: 'aut.1', name: '奥超 (Austrian Bundesliga)', continent: '欧洲' },
    { slug: 'eng.2', name: '英冠 (Championship)', continent: '欧洲' },
    { slug: 'bra.1', name: '巴甲 (Brasileirão)', continent: '南美洲' },
    { slug: 'arg.1', name: '阿甲 (Liga Profesional)', continent: '南美洲' },
    { slug: 'chn.1', name: '中超 (Chinese Super League)', continent: '亚洲' },
    { slug: 'jpn.1', name: 'J1联赛 (J1 League)', continent: '亚洲' },
    { slug: 'usa.1', name: '美职联 (MLS)', continent: '北美洲' },
    { slug: 'mex.1', name: '墨超 (Liga MX)', continent: '北美洲' }
  ];

  const LEAGUE_SLUG_META = {
    'eng.1': { name: '英超', continent: '欧洲' },
    'esp.1': { name: '西甲', continent: '欧洲' },
    'ger.1': { name: '德甲', continent: '欧洲' },
    'ita.1': { name: '意甲', continent: '欧洲' },
    'fra.1': { name: '法甲', continent: '欧洲' },
    'por.1': { name: '葡超', continent: '欧洲' },
    'ned.1': { name: '荷甲', continent: '欧洲' },
    'aut.1': { name: '奥超', continent: '欧洲' },
    'eng.2': { name: '英冠', continent: '欧洲' },
    'bra.1': { name: '巴甲', continent: '南美洲' },
    'arg.1': { name: '阿甲', continent: '南美洲' },
    'chn.1': { name: '中超', continent: '亚洲' },
    'jpn.1': { name: 'J1联赛', continent: '亚洲' },
    'usa.1': { name: '美职联', continent: '北美洲' },
    'mex.1': { name: '墨超', continent: '北美洲' }
  };

  const CLUB_EN_TO_CN = {
    'Barcelona': '巴塞罗那', 'FC Barcelona': '巴塞罗那',
    'Real Madrid': '皇家马德里', 'Athletic Club': '毕尔巴鄂竞技', 'Atlético Madrid': '马德里竞技', 'Atlético de Madrid': '马德里竞技',
    'Chelsea': '切尔西', 'Arsenal': '阿森纳', 'Liverpool': '利物浦',
    'Manchester United': '曼联', 'Manchester City': '曼城', 'Tottenham Hotspur': '托特纳姆热刺',
    'Brighton & Hove Albion': '布莱顿', 'Aston Villa': '阿斯顿维拉', 'AFC Bournemouth': '伯恩茅斯', 'Bournemouth': '伯恩茅斯',
    'Bayern Munich': '拜仁慕尼黑', 'Borussia Dortmund': '多特蒙德', 'RB Leipzig': 'RB莱比锡', 'VfB Stuttgart': '斯图加特',
    'Paris Saint-Germain': '巴黎圣日耳曼', 'AS Monaco': '摩纳哥', 'Monaco': '摩纳哥', 'Toulouse': '图卢兹',
    'Juventus': '尤文图斯', 'AC Milan': 'AC米兰', 'Como': '科莫', 'Fiorentina': '佛罗伦萨', 'AS Roma': '罗马', 'Roma': '罗马', 'Atalanta': '亚特兰大',
    'Sporting CP': '葡萄牙体育', 'Benfica': '本菲卡', 'FC Porto': '波尔图', 'Porto': '波尔图',
    'Ajax': '阿贾克斯', 'Ajax Amsterdam': '阿贾克斯', 'PSV Eindhoven': 'PSV埃因霍温', 'PSV': 'PSV埃因霍温',
    'Red Bull Salzburg': '萨尔茨堡红牛', 'FC Salzburg': '萨尔茨堡红牛', 'Stoke City': '斯托克城',
    'Palmeiras': '帕尔梅拉斯', 'Corinthians': '科林蒂安', 'Internacional': '巴西国际', 'Tigre': '蒂格雷', 'Vélez Sarsfield': '萨斯菲尔德',
    'Zhejiang Professional': '浙江FC', 'Zhejiang FC': '浙江FC', 'Shanghai Port': '上海海港', 'Chengdu Rongcheng': '成都蓉城', 'Shenzhen Peng City': '深圳新鹏城',
    'FC Tokyo': 'FC东京', 'Philadelphia Union': '费城联合', 'Seattle Sounders FC': '西雅图海湾人', 'Tijuana': '蒂华纳', 'Club Tijuana': '蒂华纳'
  };

  const COMP_EN_TO_CN = {
    'LALIGA': '西甲', 'Spanish LALIGA': '西甲',
    'EPL': '英超', 'ENG PRM': '英超', 'English Premier League': '英超',
    'GER': '德甲', 'BUNDESLIGA': '德甲', 'German Bundesliga': '德甲',
    'ITA': '意甲', 'SERIE A': '意甲', 'Italian Serie A': '意甲',
    'FRA': '法甲', 'LIGUE 1': '法甲', 'French Ligue 1': '法甲',
    'UCL': '欧冠', 'UEFA Champions League': '欧冠',
    'UEL': '欧联', 'UEFA Europa League': '欧联',
    'UECL': '欧协联', 'UEFA Conference League': '欧协联',
    'POR': '葡超', 'NED': '荷甲', 'BRA': '巴甲', 'ARG': '阿甲',
    'MLS': '美职联', 'MEX': '墨超', 'CHN': '中超', 'JPN': 'J1联赛'
  };

  let liveCache = {};
  let useServerProxy = false;
  let batchRunning = false;
  let batchAbort = false;
  let autoTimerId = null;

  function nowFormatted() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function loadLocalCache() {
    try {
      const raw = localStorage.getItem(LS_LIVE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveLocalCache() {
    try {
      localStorage.setItem(LS_LIVE_KEY, JSON.stringify(liveCache));
    } catch (e) {}
  }

  function isAndroidApp() {
    return Boolean(global.AndroidScoutBridge) ||
      (typeof location !== 'undefined' && /appassets\.androidplatform\.net/i.test(location.hostname));
  }

  async function initLiveCache() {
    liveCache = loadLocalCache();
    const isLocalPC = typeof location !== 'undefined' &&
      /^https?:$/i.test(location.protocol) &&
      !isAndroidApp() &&
      /^(127\.0\.0\.1|localhost)$/i.test(location.hostname);

    if (isLocalPC) {
      try {
        const [hRes, cRes] = await Promise.all([
          fetch('/api/health', { cache: 'no-store' }),
          fetch('/api/live/cache', { cache: 'no-store' })
        ]);
        const health = hRes.ok ? await hRes.json() : {};
        if (health && health.liveSync) {
          useServerProxy = true;
          if (cRes.ok) {
            const srv = await cRes.json();
            if (srv && typeof srv === 'object') {
              liveCache = Object.assign({}, liveCache, srv);
              saveLocalCache();
            }
          }
          return { available: true, mode: 'server', count: Object.keys(liveCache).length };
        }
      } catch (e) {
        // 降级为手机/浏览器直连 ESPN 模式
      }
    }

    // 手机独立 APK 或纯静态浏览器模式：直连 ESPN 公开 HTTPS API (Access-Control-Allow-Origin: *)
    useServerProxy = false;
    return {
      available: true,
      mode: isAndroidApp() ? 'android-direct' : 'direct',
      count: Object.keys(liveCache).length
    };
  }

  /* ==================== 纯前端直连 ESPN 解析辅助（手机独立运行核心） ==================== */
  function parseHeightCm(displayHeight) {
    if (!displayHeight) return null;
    const m1 = String(displayHeight).match(/(\d+)'\s*(\d+)/);
    if (m1) return Math.round((parseInt(m1[1], 10) * 12 + parseInt(m1[2], 10)) * 2.54);
    const m2 = String(displayHeight).match(/(\d+)\s*cm/i);
    if (m2) return parseInt(m2[1], 10);
    return null;
  }

  function mapPosGroup(abbr, name) {
    const p = `${abbr || ''} ${name || ''}`.toUpperCase();
    if (/GK|GOALKEEPER|\bG\b/.test(p)) return 'GK';
    if (/DEF|BACK|\bD\b|\bCB\b|\bLB\b|\bRB\b/.test(p)) return 'DEF';
    if (/MID|\bM\b|\bCM\b|\bDM\b|\bAM\b/.test(p)) return 'MID';
    if (/WING|LW|RW/.test(p)) return 'WNG';
    return 'FWD';
  }

  function computeMatchRating(g, a, sh, sog, yc, rc, res, posGroup) {
    let r = 6.7;
    if (res === 'W') r += 0.35;
    else if (res === 'L') r -= 0.25;
    r += g * 0.95 + a * 0.65;
    r += Math.min(0.45, sog * 0.14 + sh * 0.03);
    if ((posGroup === 'DEF' || posGroup === 'GK') && res === 'W') r += 0.25;
    if (yc > 0) r -= 0.18;
    if (rc > 0) r -= 1.2;
    return Number(Math.max(5.2, Math.min(9.8, r)).toFixed(1));
  }

  async function fetchJsonDirect(url) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch (e) {
      // Android 原生 HttpURLConnection 兜底通道
      if (global.AndroidScoutBridge && typeof global.AndroidScoutBridge.nativeFetch === 'function') {
        const raw = global.AndroidScoutBridge.nativeFetch(url);
        if (raw) return JSON.parse(raw);
      }
      throw e;
    }
    throw new Error('HTTP request failed');
  }

  async function directFetchLivePlayer(player) {
    let resolvedId = player.espnId || (liveCache[player.id] && liveCache[player.id].espnId) || '';
    let matchedLeague = '';
    const qName = player.en || player.name;

    if (!resolvedId && qName) {
      const srch = await fetchJsonDirect(
        `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(qName)}&limit=5&type=player&sport=soccer`
      );
      const items = (srch && srch.items) || [];
      if (items.length > 0) {
        const best = items.find(it => (it.displayName || '').toLowerCase() === qName.toLowerCase()) || items[0];
        resolvedId = String(best.id);
        matchedLeague = best.league || '';
      }
    }

    if (!resolvedId) {
      return { ok: false, error: `未在 ESPN 全球库匹配到：${qName}` };
    }

    const [bio, gl, ov] = await Promise.all([
      fetchJsonDirect(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${resolvedId}`),
      fetchJsonDirect(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${resolvedId}/gamelog`).catch(() => null),
      fetchJsonDirect(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${resolvedId}/overview`).catch(() => null)
    ]);

    const ath = bio && bio.athlete;
    if (!ath) return { ok: false, error: `ESPN 详情为空 (id=${resolvedId})` };

    const liveStats = {};
    const stArr = (ath.statsSummary && ath.statsSummary.statistics) || [];
    const findSt = name => stArr.find(s => s.name === name);
    const startsSub = findSt('starts-subIns');
    if (startsSub) {
      const starts = parseInt(startsSub.value, 10) || 0;
      const mSub = String(startsSub.displayValue || '').match(/\((\d+)\)/);
      const subs = mSub ? parseInt(mSub[1], 10) : 0;
      liveStats.starts = starts;
      liveStats.subs = subs;
      liveStats.apps = starts + subs;
      liveStats.mins = starts * 82 + subs * 24;
    }
    const gSt = findSt('totalGoals');
    if (gSt) liveStats.goals = parseInt(gSt.value, 10) || 0;
    const aSt = findSt('goalAssists');
    if (aSt) liveStats.assists = parseInt(aSt.value, 10) || 0;
    const shSt = findSt('totalShots');
    if (shSt) liveStats.shots = parseInt(shSt.value, 10) || 0;

    // 仅补充缺失字段，不覆盖联赛主力统计
    if (ov && ov.statistics && Array.isArray(ov.statistics.splits) && ov.statistics.splits[0]) {
      const names = ov.statistics.names || [];
      const vals = ov.statistics.splits[0].stats || [];
      names.forEach((n, i) => {
        const v = vals[i];
        if (!/^\d+/.test(String(v))) return;
        const num = parseInt(v, 10);
        if (n === 'appearances' && liveStats.apps == null) liveStats.apps = num;
        else if (n === 'totalGoals' && liveStats.goals == null) liveStats.goals = num;
        else if (n === 'goalAssists' && liveStats.assists == null) liveStats.assists = num;
        else if (n === 'shotsOnTarget' && liveStats.shotsOnTarget == null) liveStats.shotsOnTarget = num;
        else if (n === 'yellowCards' && liveStats.yellowCards == null) liveStats.yellowCards = num;
      });
    }

    const posGroup = mapPosGroup(ath.position && ath.position.abbreviation, ath.position && ath.position.displayName);
    const recentMatches = [];
    if (gl && gl.events && Array.isArray(gl.seasonTypes)) {
      const glNames = gl.names || [];
      const gIdx = glNames.indexOf('totalGoals');
      const aIdx = glNames.indexOf('goalAssists');
      const shIdx = glNames.indexOf('totalShots');
      const sogIdx = glNames.indexOf('shotsOnTarget');
      const ycIdx = glNames.indexOf('yellowCards');
      const rcIdx = glNames.indexOf('redCards');

      const collected = [];
      gl.seasonTypes.forEach(st => {
        (st.categories || []).forEach(cat => {
          (cat.events || []).forEach(row => {
            const info = gl.events[String(row.eventId)];
            if (info) collected.push({ info, stats: row.stats || [] });
          });
        });
      });

      collected
        .sort((x, y) => String(y.info.gameDate || '').localeCompare(String(x.info.gameDate || '')))
        .slice(0, 6)
        .forEach(({ info: e, stats: sv }) => {
          const numAt = idx => (idx >= 0 && /^\d+$/.test(String(sv[idx] || ''))) ? parseInt(sv[idx], 10) : 0;
          const g = numAt(gIdx), a = numAt(aIdx), sh = numAt(shIdx), sog = numAt(sogIdx), yc = numAt(ycIdx), rc = numAt(rcIdx);
          const resRaw = String(e.gameResult || '').toUpperCase();
          const res = (resRaw === 'W' || resRaw === 'D' || resRaw === 'L') ? resRaw : 'D';
          const ha = e.atVs === '@' ? '客' : '主';
          const date = String(e.gameDate || nowFormatted()).slice(0, 10);
          const compRaw = e.leagueAbbreviation || e.leagueName || '';
          const comp = COMP_EN_TO_CN[compRaw] || compRaw || '联赛';
          const opp = (e.opponent && e.opponent.displayName) || '对手';
          const score = String(e.score || '').replace(/\s+/g, '');
          const rating = computeMatchRating(g, a, sh, sog, yc, rc, res, posGroup);

          const notes = [];
          if (g > 0) notes.push(`攻入${g}球`);
          if (a > 0) notes.push(`送出${a}次助攻`);
          if (sh > 0) notes.push(`${sh}次射门(${sog}射正)`);
          if (yc > 0) notes.push('领到黄牌');
          if (rc > 0) notes.push('红牌离场');

          recentMatches.push({
            date, comp, opp, ha, score, res, min: 90, g, a, shots: sh, sog, rating,
            note: notes.length ? `ESPN实况统计：${notes.join('，')}` : 'ESPN实况统计：首发出战完成战术任务',
            live: true
          });
        });
    }

    const news = ((ov && ov.news) || []).slice(0, 4).map(n => ({
      headline: n.headline || '',
      published: String(n.published || '').slice(0, 10),
      url: (n.links && n.links.web && n.links.web.href) || ''
    }));

    let nextGame = null;
    if (ov && ov.nextGame && Array.isArray(ov.nextGame.statistics) && ov.nextGame.statistics[0]) {
      const ng = ov.nextGame.statistics[0];
      nextGame = {
        date: String(ng.gameDate || '').slice(0, 10),
        name: ng.shortName || '',
        comp: ng.leagueName || ''
      };
    }

    const teamEn = (ath.team && ath.team.displayName) || '';
    const teamCn = CLUB_EN_TO_CN[teamEn] || teamEn;

    return {
      ok: true,
      espnId: resolvedId,
      displayName: ath.displayName || qName,
      age: ath.age ? parseInt(ath.age, 10) : null,
      jersey: ath.jersey ? String(ath.jersey) : null,
      heightCm: parseHeightCm(ath.displayHeight),
      citizenship: ath.citizenship || '',
      clubEn: teamEn,
      club: teamCn,
      clubColor: (ath.team && ath.team.color) ? `#${ath.team.color}` : null,
      leagueSlug: matchedLeague,
      posAbbr: (ath.position && ath.position.abbreviation) || '',
      posName: (ath.position && ath.position.displayName) || '',
      posGroup,
      statsSummaryTitle: (ath.statsSummary && ath.statsSummary.displayName) || '2026/27 实时赛季数据',
      liveStats,
      recentMatches,
      news,
      nextGame,
      syncedAt: nowFormatted(),
      source: isAndroidApp() ? 'ESPN Live (手机直连)' : 'ESPN Live API'
    };
  }

  async function directSearchGlobal(query) {
    const srch = await fetchJsonDirect(
      `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(query)}&limit=6&type=player&sport=soccer`
    );
    const rawItems = (srch && srch.items) || [];
    const settled = await Promise.all(rawItems.slice(0, 6).map(async it => {
      try {
        const bio = await fetchJsonDirect(`https://site.web.api.espn.com/apis/common/v3/sports/soccer/athletes/${it.id}`);
        const a = bio && bio.athlete;
        if (!a) return null;
        const age = a.age ? parseInt(a.age, 10) : null;
        const teamEn = (a.team && a.team.displayName) || '自由身/未知';
        const teamCn = CLUB_EN_TO_CN[teamEn] || teamEn;
        const lgSlug = (a.team && a.team.defaultLeagueSlug) || it.league || '';
        const lgMeta = LEAGUE_SLUG_META[lgSlug] || { name: (a.team && a.team.league) || '国际职业联赛', continent: '欧洲' };
        return {
          espnId: String(it.id),
          displayName: a.displayName || it.displayName,
          age,
          isU25: age != null && age < 25,
          jersey: a.jersey || '—',
          citizenship: a.citizenship || '国际',
          heightCm: parseHeightCm(a.displayHeight),
          club: teamCn,
          clubEn: teamEn,
          clubColor: (a.team && a.team.color) ? `#${a.team.color}` : '#10b981',
          league: lgMeta.name,
          leagueSlug: lgSlug,
          continent: lgMeta.continent,
          posAbbr: (a.position && a.position.abbreviation) || 'F',
          posGroup: mapPosGroup(a.position && a.position.abbreviation, a.position && a.position.displayName)
        };
      } catch (e) {
        return null;
      }
    }));
    return { ok: true, query, items: settled.filter(Boolean), syncedAt: nowFormatted() };
  }

  async function directFetchLeagueTeams(leagueSlug) {
    const data = await fetchJsonDirect(`https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueSlug}/teams`);
    const raw = (data && data.sports && data.sports[0] && data.sports[0].leagues && data.sports[0].leagues[0] && data.sports[0].leagues[0].teams) || [];
    const teams = raw.map(tw => {
      const t = tw.team;
      const en = t.displayName || '';
      return {
        id: String(t.id),
        name: CLUB_EN_TO_CN[en] || en,
        en,
        abbr: t.abbreviation || '',
        color: t.color ? `#${t.color}` : '#10b981'
      };
    });
    const meta = LEAGUE_SLUG_META[leagueSlug] || { name: leagueSlug, continent: '欧洲' };
    return { ok: true, leagueSlug, leagueName: meta.name, continent: meta.continent, teams };
  }

  async function directFetchTeamU25(leagueSlug, teamId) {
    const roster = await fetchJsonDirect(`https://site.api.espn.com/apis/site/v2/sports/soccer/${leagueSlug}/teams/${teamId}/roster`);
    const tObj = roster.team || {};
    const teamEn = tObj.displayName || '俱乐部';
    const teamCn = CLUB_EN_TO_CN[teamEn] || teamEn;
    const teamColor = tObj.color ? `#${tObj.color}` : '#10b981';
    const meta = LEAGUE_SLUG_META[leagueSlug] || { name: leagueSlug, continent: '欧洲' };
    const athletes = roster.athletes || [];
    const u25 = [];

    athletes.forEach(a => {
      const age = a.age ? parseInt(a.age, 10) : 99;
      if (age >= 25 || age < 15) return;
      const dob = a.dateOfBirth ? String(a.dateOfBirth).slice(0, 10) : `${new Date().getFullYear() - age}-06-15`;
      let apps = 0, goals = 0, assists = 0, shots = 0;
      const cats = (a.statistics && a.statistics.splits && a.statistics.splits.categories) || [];
      cats.forEach(c => {
        (c.stats || []).forEach(st => {
          if (st.name === 'appearances') apps = parseInt(st.value, 10) || 0;
          else if (st.name === 'totalGoals') goals = parseInt(st.value, 10) || 0;
          else if (st.name === 'goalAssists') assists = parseInt(st.value, 10) || 0;
          else if (st.name === 'totalShots') shots = parseInt(st.value, 10) || 0;
        });
      });
      const posAbbr = (a.position && a.position.abbreviation) || 'M';
      const posName = (a.position && a.position.displayName) || 'Midfielder';
      u25.push({
        espnId: String(a.id),
        displayName: a.displayName || '',
        age,
        dob,
        jersey: a.jersey ? String(a.jersey) : '—',
        heightCm: parseHeightCm(a.displayHeight),
        citizenship: a.citizenship || '国际',
        posAbbr,
        posGroup: mapPosGroup(posAbbr, posName),
        club: teamCn,
        clubEn: teamEn,
        clubColor: teamColor,
        league: meta.name,
        leagueSlug,
        continent: meta.continent,
        apps, goals, assists, shots
      });
    });

    return {
      ok: true,
      team: { id: teamId, name: teamCn, en: teamEn, color: teamColor, league: meta.name, continent: meta.continent },
      totalSquad: athletes.length,
      u25Count: u25.length,
      players: u25,
      syncedAt: nowFormatted()
    };
  }

  /* ==================== 公共状态与同步 API ==================== */
  function getLiveRecord(playerId) { return liveCache[playerId] || null; }
  function getSyncedCount() { return Object.keys(liveCache).length; }
  function getLatestSyncTime() {
    let latest = '';
    Object.values(liveCache).forEach(r => { if (r && r.syncedAt && r.syncedAt > latest) latest = r.syncedAt; });
    return latest;
  }

  function isStale(playerId, maxMinutes) {
    const rec = liveCache[playerId];
    if (!rec || !rec.syncedAt) return true;
    const ts = Date.parse(rec.syncedAt.replace(' ', 'T'));
    if (isNaN(ts)) return true;
    return (Date.now() - ts) > (maxMinutes || 30) * 60 * 1000;
  }

  function applyLiveOverlay(player) {
    const live = liveCache[player.id];
    if (!live || !live.ok) return player;

    const merged = Object.assign({}, player, {
      isLive: true,
      espnId: live.espnId || player.espnId,
      syncedAt: live.syncedAt,
      liveSource: live.source || 'ESPN Live API',
      liveNews: Array.isArray(live.news) ? live.news : [],
      nextGame: live.nextGame || null,
      statsSummaryTitle: live.statsSummaryTitle || '2026/27 实时赛季数据'
    });

    if (live.jersey) merged.number = live.jersey;
    if (live.heightCm && live.heightCm >= 155 && live.heightCm <= 215) merged.height = live.heightCm;
    if (live.club && live.club !== player.club) {
      merged.previousClub = player.club;
      merged.club = live.club;
      if (live.clubEn) merged.clubEn = live.clubEn;
      if (live.clubColor) merged.clubColor = live.clubColor;
    }

    const ls = live.liveStats || {};
    const nextStats = Object.assign({}, player.stats);
    if (typeof ls.apps === 'number' && ls.apps >= 0) nextStats.apps = ls.apps;
    if (typeof ls.mins === 'number' && ls.mins > 0) nextStats.mins = ls.mins;
    if (typeof ls.goals === 'number' && ls.goals >= 0) nextStats.goals = ls.goals;
    if (typeof ls.assists === 'number' && ls.assists >= 0) nextStats.assists = ls.assists;
    if (typeof ls.shots === 'number') nextStats.shots = ls.shots;
    if (typeof ls.shotsOnTarget === 'number') nextStats.shotsOnTarget = ls.shotsOnTarget;
    if (typeof ls.yellowCards === 'number') nextStats.yellowCards = ls.yellowCards;
    merged.stats = nextStats;

    if (Array.isArray(live.recentMatches) && live.recentMatches.length > 0) {
      const liveMatches = live.recentMatches.map(m => Object.assign({}, m, { live: true }));
      merged.recentMatches = liveMatches;
      const avgR = liveMatches.reduce((s, m) => s + (Number(m.rating) || 7.2), 0) / liveMatches.length;
      merged.stats.avgRating = Number((player.stats.avgRating * 0.45 + avgR * 0.55).toFixed(2));
    }

    return merged;
  }

  function diffChanges(before, live) {
    const changes = [];
    if (live.club && live.club !== before.club) changes.push(`球队 ${before.club}→${live.club}`);
    if (live.jersey && String(live.jersey) !== String(before.number)) changes.push(`球衣 #${before.number}→#${live.jersey}`);
    const ls = live.liveStats || {};
    if (typeof ls.apps === 'number' && ls.apps !== before.stats.apps) changes.push(`出场 ${before.stats.apps}→${ls.apps}`);
    if (typeof ls.goals === 'number' && ls.goals !== before.stats.goals) changes.push(`进球 ${before.stats.goals}→${ls.goals}`);
    if (typeof ls.assists === 'number' && ls.assists !== before.stats.assists) changes.push(`助攻 ${before.stats.assists}→${ls.assists}`);
    if (Array.isArray(live.recentMatches) && live.recentMatches.length) changes.push(`近期${live.recentMatches.length}场真实赛况已同步`);
    if (Array.isArray(live.news) && live.news.length) changes.push(`拉取${live.news.length}条最新动态`);
    return changes.length ? changes : ['已完成实时核验（数据最新）'];
  }

  async function syncPlayer(player) {
    try {
      let data = null;
      if (useServerProxy) {
        const q = new URLSearchParams({
          id: player.id,
          name: player.en || player.name,
          espnId: player.espnId || (liveCache[player.id] && liveCache[player.id].espnId) || ''
        });
        const res = await fetch(`/api/live/player?${q.toString()}`, { cache: 'no-store' });
        data = await res.json();
      } else {
        data = await directFetchLivePlayer(player);
      }

      if (!data || !data.ok) {
        return { ok: false, error: (data && data.error) || '同步失败' };
      }
      const changes = diffChanges(player, data);
      liveCache[player.id] = data;
      saveLocalCache();
      return { ok: true, data, changes };
    } catch (e) {
      return { ok: false, error: '网络连接失败，请确认手机/电脑已联网' };
    }
  }

  async function batchSync(players, onProgress) {
    if (batchRunning) return { ok: false, error: '已有同步任务正在运行' };
    batchRunning = true;
    batchAbort = false;
    const total = players.length;
    let success = 0;
    let failed = 0;
    const logs = [];

    for (let i = 0; i < total; i++) {
      if (batchAbort) break;
      const p = players[i];
      if (onProgress) onProgress({ index: i, total, current: p, success, failed, logs, done: false });
      const res = await syncPlayer(p);
      if (res.ok) {
        success++;
        logs.unshift({ playerId: p.id, name: p.name, ok: true, time: res.data.syncedAt, summary: res.changes.join(' · ') });
      } else {
        failed++;
        logs.unshift({ playerId: p.id, name: p.name, ok: false, time: nowFormatted().slice(11), summary: res.error });
      }
      if (onProgress) onProgress({ index: i + 1, total, current: p, success, failed, logs, done: false });
    }

    batchRunning = false;
    const result = { ok: true, total, success, failed, aborted: batchAbort, logs, done: true };
    if (onProgress) onProgress(result);
    return result;
  }

  function cancelBatch() { batchAbort = true; }
  function isBatchRunning() { return batchRunning; }

  async function searchGlobalPlayers(query) {
    if (useServerProxy) {
      const res = await fetch(`/api/live/search?q=${encodeURIComponent(query)}`, { cache: 'no-store' });
      return await res.json();
    }
    return await directSearchGlobal(query);
  }

  async function fetchLeagueTeams(leagueSlug) {
    if (useServerProxy) {
      const res = await fetch(`/api/live/league-teams?league=${encodeURIComponent(leagueSlug)}`, { cache: 'no-store' });
      return await res.json();
    }
    return await directFetchLeagueTeams(leagueSlug);
  }

  async function fetchTeamU25(leagueSlug, teamId) {
    if (useServerProxy) {
      const res = await fetch(`/api/live/team-u25?league=${encodeURIComponent(leagueSlug)}&teamId=${encodeURIComponent(teamId)}`, { cache: 'no-store' });
      return await res.json();
    }
    return await directFetchTeamU25(leagueSlug, teamId);
  }

  function buildPlayerFromLive(item) {
    const age = Number(item.age) || 20;
    const dob = item.dob || `${new Date().getFullYear() - age}-06-15`;
    const isTop5 = ['英超', '西甲', '德甲', '意甲', '法甲'].includes(item.league);
    const apps = Number(item.apps) || 0;
    const goals = Number(item.goals) || 0;
    const assists = Number(item.assists) || 0;

    const baseCA = (isTop5 ? 74 : 69) + Math.min(8, Math.round(apps / 4)) + Math.min(5, Math.round((goals + assists) / 3));
    const ca = Math.min(86, Math.max(66, baseCA));
    const headroom = age <= 18 ? 14 : (age <= 20 ? 11 : (age <= 22 ? 8 : 5));
    const pa = Math.min(93, ca + headroom);
    const tier = pa >= 92 ? 'S+' : (pa >= 88 ? 'S' : (pa >= 84 ? 'A+' : 'A'));
    const mv = Number(Math.max(1.5, Math.round((isTop5 ? 12 : 4) * Math.pow(1.14, ca - 70) * 10) / 10));
    const posGroup = item.posGroup || 'MID';

    return {
      id: `espn-${item.espnId}`,
      espnId: String(item.espnId),
      name: item.displayName,
      en: item.displayName,
      club: item.club || item.clubEn || '未知俱乐部',
      clubEn: item.clubEn || item.club || '',
      league: item.league || '国际联赛',
      continent: item.continent || '欧洲',
      clubColor: item.clubColor || '#10b981',
      clubAccent: '#06b6d4',
      clubTier: isTop5 ? '欧战劲旅' : '潜力舞台',
      nat: item.citizenship || '国际',
      flag: '⚽',
      dob,
      pos: (item.posAbbr || 'MF').toUpperCase(),
      posGroup,
      secPos: [],
      height: item.heightCm || 180,
      foot: '右脚',
      number: item.jersey || '—',
      contract: '2029',
      ca,
      pa,
      tier,
      marketValue: mv,
      releaseClause: null,
      weeklyWageK: Math.max(10, Math.round(mv * 1.8)),
      stats: {
        apps, mins: apps * 74, goals, assists,
        xg: Number((goals * 0.88).toFixed(1)),
        xa: Number((assists * 0.85).toFixed(1)),
        passAcc: 83.2, keyPass90: 1.7, dribbles90: 2.3,
        defAct90: posGroup === 'DEF' ? 5.5 : 2.4,
        avgRating: Number((7.0 + Math.min(1.1, (goals + assists) * 0.08 + apps * 0.015)).toFixed(2))
      },
      attrs: {
        pac: Math.min(93, ca + 6),
        sho: Math.min(92, posGroup === 'DEF' ? ca - 15 : ca + 1),
        pas: Math.min(92, ca + 2),
        dri: Math.min(93, ca + 4),
        def: Math.min(92, posGroup === 'DEF' ? ca + 5 : ca - 18),
        phy: Math.min(90, ca)
      },
      archetype: 'ESPN 全球实时导入新星',
      strengths: ['2026/27 实时在编 U25', '年龄成长红利', '已接入在线实况追踪'],
      weaknesses: ['待补充人工球探考察评语'],
      injuryRisk: '低',
      adaptRisk: '中',
      scoutNote: `通过 ESPN 全球实时足球数据接口在线导入（${item.club || ''} · ${item.league || ''}），点击“实时更新”可随时刷新最新赛况与动态。`,
      recentMatches: []
    };
  }

  function configureAutoRefresh(minutes, callback) {
    if (autoTimerId) {
      clearInterval(autoTimerId);
      autoTimerId = null;
    }
    const mins = Number(minutes) || 0;
    if (mins > 0 && typeof callback === 'function') {
      autoTimerId = setInterval(() => {
        if (!batchRunning && document.visibilityState !== 'hidden') {
          callback();
        }
      }, mins * 60 * 1000);
    }
  }

  global.ScoutLive = {
    GLOBAL_LEAGUES,
    isAndroidApp,
    initLiveCache,
    getLiveRecord,
    getSyncedCount,
    getLatestSyncTime,
    isStale,
    applyLiveOverlay,
    syncPlayer,
    batchSync,
    cancelBatch,
    isBatchRunning,
    searchGlobalPlayers,
    fetchLeagueTeams,
    fetchTeamU25,
    buildPlayerFromLive,
    configureAutoRefresh
  };
})(window);

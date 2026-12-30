/**
 * PitchPulse U25 — 主交互应用控制器
 */
(function (global) {
  'use strict';

  const A = global.ScoutAnalytics;
  const S = global.ScoutStorage;
  const L = global.ScoutLive;
  const DB = global.SCOUT_DB;

  const ui = {
    view: 'players',           // players | clubs | ages | compare | budget | live
    listMode: 'cards',         // cards | table
    search: '',
    liveAvailable: false,
    liveSyncingPlayerId: null,
    liveCenter: {
      progress: null,          // { index, total, current, success, failed, done }
      logs: [],
      searchQuery: '',
      searchLoading: false,
      searchResults: null,
      leagueSlug: 'eng.1',
      teamsLoading: false,
      teams: [],
      selectedTeamId: '',
      rosterLoading: false,
      teamRoster: null
    },
    filters: {
      club: 'ALL',
      ageBracket: 'ALL',       // ALL | U18 | U20 | U22 | U25
      minAge: 16,
      maxAge: 24,
      continent: 'ALL',
      league: 'ALL',
      posGroup: 'ALL',
      tier: 'ALL',
      budgetBand: 'ALL',       // ALL | under20 | 20to60 | 60to100 | over100
      sortBy: 'pa'             // pa | ca | ageAsc | valueDesc | roiDesc | formDesc | goalsDesc | assistsDesc
    },
    clubView: {
      continent: 'ALL',
      league: 'ALL',
      sortBy: 'valueDesc',     // valueDesc | countDesc | paDesc | ageAsc
      selectedClub: null
    },
    ageView: {
      exactAge: null,          // null or 16..24
      bracket: 'ALL',
      sortBy: 'pa'
    },
    compare: {
      p1: 'lamine-yamal',
      p2: 'estevao-willian',
      chartMode: 'value'       // value | ability
    },
    modal: {
      playerId: null,
      tab: 'overview',         // overview | matches | potential | budget
      trajMode: 'value',
      stance: null,            // null inherits budgetConfig.stance
      contractYears: null
    }
  };

  let appState = null;
  let storageMode = 'offline';

  /* ==================== 工具函数 ==================== */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const FIFA_CODES = {
    '西班牙': 'ESP', '英格兰': 'ENG', '德国': 'GER', '法国': 'FRA', '葡萄牙': 'POR',
    '巴西': 'BRA', '阿根廷': 'ARG', '荷兰': 'NED', '意大利': 'ITA', '土耳其': 'TUR',
    '瑞典': 'SWE', '挪威': 'NOR', '比利时': 'BEL', '希腊': 'GRE', '斯洛文尼亚': 'SVN',
    '喀麦隆': 'CMR', '摩洛哥': 'MAR', '塞内加尔': 'SEN', '科特迪瓦': 'CIV', '冈比亚': 'GAM',
    '中国': 'CHN', '日本': 'JPN', '韩国': 'KOR', '乌兹别克斯坦': 'UZB', '哈萨克斯坦': 'KAZ',
    '美国': 'USA', '墨西哥': 'MEX', '厄瓜多尔': 'ECU', '澳大利亚': 'AUS'
  };

  function natBadge(p) {
    const code = FIFA_CODES[p.nat] || String(p.nat || 'INT').slice(0, 3).toUpperCase();
    return `<span class="nat-code" title="${esc(p.nat)}">${esc(code)}</span>`;
  }

  function showToast(msg) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function getAllPlayers() {
    const base = DB.players || [];
    const custom = (appState && appState.customPlayers) || [];
    const extras = (appState && appState.extraMatches) || {};
    const notes = (appState && appState.scoutNotes) || {};

    return base.concat(custom).map(p => {
      const liveMerged = L ? L.applyLiveOverlay(p) : p;
      const addedMatches = extras[p.id] || [];
      const mergedMatches = addedMatches.length
        ? addedMatches.concat(liveMerged.recentMatches || [])
        : (liveMerged.recentMatches || []);
      const age = A.calcAge(liveMerged.dob);
      return Object.assign({}, liveMerged, {
        age,
        ageBracket: A.getAgeBracket(age),
        recentMatches: mergedMatches,
        userNote: notes[p.id] != null ? notes[p.id] : ''
      });
    }).filter(p => p.age < 25);
  }

  function getPlayerById(id) {
    return getAllPlayers().find(p => p.id === id) || null;
  }

  function getClubGroups(players) {
    const map = {};
    players.forEach(p => {
      if (!map[p.club]) {
        map[p.club] = {
          name: p.club,
          en: p.clubEn || p.club,
          league: p.league,
          continent: p.continent,
          color: p.clubColor || '#10b981',
          accent: p.clubAccent || '#06b6d4',
          tier: p.clubTier || '职业俱乐部',
          players: []
        };
      }
      map[p.club].players.push(p);
    });
    return Object.values(map).map(g => {
      const count = g.players.length;
      const totalVal = g.players.reduce((s, p) => s + (p.marketValue || 0), 0);
      const avgAge = g.players.reduce((s, p) => s + p.age, 0) / count;
      const avgPA = g.players.reduce((s, p) => s + p.pa, 0) / count;
      const topPlayer = g.players.slice().sort((a, b) => b.pa - a.pa || b.marketValue - a.marketValue)[0];
      return Object.assign(g, {
        count,
        totalVal: Number(totalVal.toFixed(1)),
        avgAge: Number(avgAge.toFixed(1)),
        avgPA: Number(avgPA.toFixed(1)),
        topPlayer
      });
    });
  }

  function sortPlayers(list, sortBy) {
    const cfg = appState.budgetConfig;
    return list.slice().sort((a, b) => {
      switch (sortBy) {
        case 'ca': return b.ca - a.ca || b.pa - a.pa;
        case 'ageAsc': return a.age - b.age || b.pa - a.pa;
        case 'valueDesc': return b.marketValue - a.marketValue || b.pa - a.pa;
        case 'roiDesc': return A.computeBudgetPlan(b, cfg).roiPct - A.computeBudgetPlan(a, cfg).roiPct;
        case 'formDesc': return A.computeFormMetrics(b).avg - A.computeFormMetrics(a).avg;
        case 'goalsDesc': return (b.stats.goals || 0) - (a.stats.goals || 0) || (b.stats.assists || 0) - (a.stats.assists || 0);
        case 'assistsDesc': return (b.stats.assists || 0) - (a.stats.assists || 0) || (b.stats.goals || 0) - (a.stats.goals || 0);
        case 'pa':
        default:
          return b.pa - a.pa || b.ca - a.ca || b.marketValue - a.marketValue;
      }
    });
  }

  function filterPlayers(allPlayers) {
    const f = ui.filters;
    const q = ui.search.trim().toLowerCase();
    const cfg = appState.budgetConfig;

    const filtered = allPlayers.filter(p => {
      if (f.club !== 'ALL' && p.club !== f.club) return false;
      if (f.continent !== 'ALL' && p.continent !== f.continent) return false;
      if (f.league !== 'ALL' && p.league !== f.league) return false;
      if (f.posGroup !== 'ALL' && p.posGroup !== f.posGroup) return false;
      if (f.tier !== 'ALL' && p.tier !== f.tier) return false;
      if (f.ageBracket !== 'ALL' && p.ageBracket.key !== f.ageBracket) return false;
      if (p.age < f.minAge || p.age > f.maxAge) return false;

      if (f.budgetBand !== 'ALL') {
        const fee = A.computeBudgetPlan(p, cfg).estimatedFee;
        if (f.budgetBand === 'under20' && fee > 20) return false;
        if (f.budgetBand === '20to60' && (fee <= 20 || fee > 60)) return false;
        if (f.budgetBand === '60to100' && (fee <= 60 || fee > 100)) return false;
        if (f.budgetBand === 'over100' && fee <= 100) return false;
      }

      if (q) {
        const hay = [
          p.name, p.en, p.club, p.clubEn, p.league, p.continent, p.nat,
          p.pos, A.getPositionLabel(p.posGroup), p.archetype, p.scoutNote,
          (p.strengths || []).join(' ')
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return sortPlayers(filtered, f.sortBy);
  }

  function ratingClass(r) {
    if (r >= 8.2) return 'rating-elite';
    if (r >= 7.6) return 'rating-good';
    if (r >= 7.1) return 'rating-ok';
    return 'rating-low';
  }

  function updateSidebarBadges(allPlayers) {
    const clubs = getClubGroups(allPlayers);
    const bP = document.getElementById('badge-players');
    const bC = document.getElementById('badge-clubs');
    const bS = document.getElementById('badge-shortlist');
    const mbS = document.getElementById('mb-badge-shortlist');
    const bL = document.getElementById('badge-live');
    if (bP) bP.textContent = allPlayers.length;
    if (bC) bC.textContent = clubs.length;
    if (bS) bS.textContent = appState.shortlist.length;
    if (mbS) {
      mbS.textContent = appState.shortlist.length;
      mbS.style.display = appState.shortlist.length > 0 ? 'inline-flex' : 'none';
    }
    const syncedCount = L ? L.getSyncedCount() : 0;
    if (bL) bL.textContent = syncedCount > 0 ? `LIVE ${syncedCount}` : 'LIVE';

    const dateTag = document.getElementById('topbar-date-tag');
    if (dateTag) {
      const last = L ? L.getLatestSyncTime() : '';
      dateTag.textContent = last
        ? `动态基准 ${A.getTodayDateStr()} · 已同步 ${syncedCount} 人 (${last.slice(11, 16)})`
        : `动态基准 ${A.getTodayDateStr()} · 严格 <25岁`;
    }

    // 同步 datalist 供录入新球员选择已有球队
    const dl = document.getElementById('club-datalist');
    if (dl) {
      dl.innerHTML = clubs.map(c => `<option value="${esc(c.name)}">${esc(c.league)} · ${esc(c.continent)}</option>`).join('');
    }
  }

  function saveAppState() {
    S.persistState(appState);
  }

  /* ==================== 通用球员卡片渲染 ==================== */
  function renderPlayerCard(p) {
    const tier = A.getTierMeta(p.tier);
    const form = A.computeFormMetrics(p);
    const budget = A.computeBudgetPlan(p, appState.budgetConfig);
    const inShortlist = appState.shortlist.includes(p.id);
    const headroom = Math.max(0, p.pa - p.ca);
    const spark = A.renderFormSparklineSVG(p.recentMatches);
    const roiClass = budget.valueTone === 'gold' ? 'roi-gold' : (budget.valueTone === 'emerald' ? 'roi-emerald' : '');
    const formIcon = form.trend === 'hot' ? '🔥' : (form.trend === 'rising' ? '📈' : (form.trend === 'cooling' ? '📉' : '●'));

    return `
      <article class="player-card" data-open-player="${esc(p.id)}">
        <div class="card-accent-bar" style="background: linear-gradient(90deg, ${esc(p.clubColor)}, ${esc(p.clubAccent)})"></div>
        <div class="card-body">
          <div class="card-head">
            <div class="avatar-badge" style="background: linear-gradient(145deg, ${esc(p.clubColor)}, #0f172a)">
              <span class="avatar-num">${esc(p.number || '—')}</span>
              <span class="avatar-pos">${esc(p.pos)}</span>
            </div>
            <div class="player-meta">
              <div class="player-name-row">
                ${natBadge(p)}
                <span class="player-name">${esc(p.name)}</span>
                <span class="tier-badge" style="color:${tier.color};background:${tier.bg};border-color:${tier.border}">${esc(p.tier)}</span>
                ${p.isLive ? `<span class="live-pill" title="已于 ${esc(p.syncedAt)} 从 ESPN 实时同步"><span class="live-dot"></span>LIVE</span>` : ''}
              </div>
              <div class="player-en">${esc(p.en)}</div>
              <div class="club-line">
                <span class="club-dot" style="background:${esc(p.clubColor)}"></span>
                <strong>${esc(p.club)}</strong>
                <span>·</span>
                <span>${esc(p.league)}</span>
                <span>·</span>
                <span>${esc(p.nat)}</span>
              </div>
            </div>
          </div>

          <div class="tags-row">
            <span class="mini-tag age">${p.age}岁 · ${esc(p.ageBracket.key)}</span>
            <span class="mini-tag">${esc(A.getPositionLabel(p.posGroup))} (${esc(p.pos)})</span>
            <span class="mini-tag ${roiClass}">${esc(budget.valueTag)} · ROI ${budget.roiPct >= 0 ? '+' : ''}${budget.roiPct}%</span>
          </div>

          <div class="ability-block">
            <div class="ability-top">
              <span class="muted">当前能力 → 潜力上限</span>
              <div class="ability-nums">
                <span class="ca-num">CA ${p.ca}</span>
                <span class="muted">→</span>
                <span class="pa-num">PA ${p.pa}</span>
                <span class="delta-pill">+${headroom}</span>
              </div>
            </div>
            <div class="ability-track">
              <div class="ability-pa-bar" style="width:${p.pa}%"></div>
              <div class="ability-ca-bar" style="width:${p.ca}%"></div>
            </div>
          </div>

          <div class="card-stats-grid">
            <div class="stat-cell"><div class="stat-val">${p.stats.apps}</div><div class="stat-lbl">出场</div></div>
            <div class="stat-cell"><div class="stat-val">${p.stats.goals}</div><div class="stat-lbl">进球</div></div>
            <div class="stat-cell"><div class="stat-val">${p.stats.assists}</div><div class="stat-lbl">助攻</div></div>
            <div class="stat-cell"><div class="stat-val">${Number(p.stats.avgRating).toFixed(2)}</div><div class="stat-lbl">场均分</div></div>
          </div>

          <div class="form-strip">
            <div class="form-left">
              <span class="form-title">近5场状态 · ${form.goals}球${form.assists}助</span>
              <span class="form-score ${form.trend}">${formIcon} 均分 ${form.avg.toFixed(2)}</span>
            </div>
            ${spark}
          </div>

          <div class="budget-strip">
            <div class="budget-item">
              <span>参考身价 / 预估转会费</span>
              <strong>${A.formatEuro(p.marketValue)} / <span style="color:var(--emerald)">${A.formatEuro(budget.estimatedFee)}</span></strong>
            </div>
            <div class="budget-item right">
              <span>${budget.contractYears}年总预算</span>
              <strong style="color:var(--gold)">${A.formatEuro(budget.totalBudgetM)}</strong>
            </div>
          </div>
        </div>
        <div class="card-footer">
          <button class="btn btn-outline btn-xs" data-open-player="${esc(p.id)}">深度报告</button>
          <button class="btn btn-ghost btn-xs" data-compare-add="${esc(p.id)}">对比</button>
          <button class="btn ${inShortlist ? 'btn-gold' : 'btn-ghost'} btn-xs" data-toggle-shortlist="${esc(p.id)}">
            ${inShortlist ? '★ 已入预算池' : '☆ 加入预算池'}
          </button>
        </div>
      </article>
    `;
  }

  function renderPlayersTable(players) {
    const cfg = appState.budgetConfig;
    const rows = players.map(p => {
      const tier = A.getTierMeta(p.tier);
      const form = A.computeFormMetrics(p);
      const b = A.computeBudgetPlan(p, cfg);
      const inList = appState.shortlist.includes(p.id);
      return `
        <tr data-open-player="${esc(p.id)}">
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              ${natBadge(p)}
              <div>
                <strong>${esc(p.name)}</strong>
                <div style="font-size:11px;color:var(--text-muted)">${esc(p.en)}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="club-dot" style="background:${esc(p.clubColor)};margin-right:5px"></span>
            <strong>${esc(p.club)}</strong>
            <div style="font-size:11px;color:var(--text-muted)">${esc(p.league)} · ${esc(p.continent)}</div>
          </td>
          <td><strong>${p.age}岁</strong><div style="font-size:11px;color:var(--cyan)">${esc(p.ageBracket.key)}</div></td>
          <td><span class="mini-tag">${esc(p.pos)}</span></td>
          <td>
            <strong>${p.ca}</strong> → <strong style="color:var(--emerald)">${p.pa}</strong>
            <span class="tier-badge" style="margin-left:5px;color:${tier.color};background:${tier.bg}">${esc(p.tier)}</span>
          </td>
          <td>${p.stats.apps}场 · <strong>${p.stats.goals}</strong>球 <strong>${p.stats.assists}</strong>助</td>
          <td><span class="rating-pill ${ratingClass(form.avg)}">${form.avg.toFixed(2)}</span></td>
          <td><strong>${A.formatEuro(p.marketValue)}</strong></td>
          <td style="color:var(--emerald);font-weight:800">${A.formatEuro(b.estimatedFee)}</td>
          <td style="color:var(--gold);font-weight:800">${A.formatEuro(b.totalBudgetM)}</td>
          <td style="font-weight:800;color:${b.roiPct >= 35 ? 'var(--emerald)' : 'var(--text-secondary)'}">${b.roiPct >= 0 ? '+' : ''}${b.roiPct}%</td>
          <td>
            <button class="btn ${inList ? 'btn-gold' : 'btn-ghost'} btn-xs" data-toggle-shortlist="${esc(p.id)}">${inList ? '★' : '☆'}</button>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>球员</th>
              <th>球队 / 联赛</th>
              <th>年龄</th>
              <th>位置</th>
              <th>CA → PA / 评级</th>
              <th>26/27 赛季数据</th>
              <th>近5场均分</th>
              <th>参考身价</th>
              <th>预估转会费</th>
              <th>${cfg.contractYears}年总预算</th>
              <th>预估ROI</th>
              <th>预算池</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  /* ==================== 视图 1：全球球员数据库 ==================== */
  function renderPlayersView(allPlayers) {
    const filtered = filterPlayers(allPlayers);
    const clubs = getClubGroups(allPlayers).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'));
    const leagues = Array.from(new Set(allPlayers.map(p => p.league))).sort((a, b) => a.localeCompare(b, 'zh'));
    const continents = ['欧洲', '南美洲', '亚洲', '非洲', '北美洲', '大洋洲'];

    const hitClubs = new Set(filtered.map(p => p.club)).size;
    const avgAge = filtered.length ? (filtered.reduce((s, p) => s + p.age, 0) / filtered.length).toFixed(1) : '—';
    const avgHeadroom = filtered.length ? (filtered.reduce((s, p) => s + (p.pa - p.ca), 0) / filtered.length).toFixed(1) : '—';
    const totalValue = filtered.reduce((s, p) => s + (p.marketValue || 0), 0);
    const avgFee = filtered.length
      ? filtered.reduce((s, p) => s + A.computeBudgetPlan(p, appState.budgetConfig).estimatedFee, 0) / filtered.length
      : 0;
    const hottest = filtered.length
      ? filtered.slice().sort((a, b) => A.computeFormMetrics(b).avg - A.computeFormMetrics(a).avg)[0]
      : null;

    const f = ui.filters;
    const ageOpts = [16, 17, 18, 19, 20, 21, 22, 23, 24];

    return `
      <div class="view-header">
        <div>
          <h1 class="view-title">全球 U25 足球运动员数据库</h1>
          <p class="view-subtitle">覆盖全球六大洲 ${clubs.length} 家俱乐部、${leagues.length} 大联赛的严格 25 岁以下球员数据、近期 5 场战绩与潜力预算测算</p>
        </div>
        <div class="view-toggle">
          <button class="${ui.listMode === 'cards' ? 'active' : ''}" data-list-mode="cards">▦ 球探卡片</button>
          <button class="${ui.listMode === 'table' ? 'active' : ''}" data-list-mode="table">☰ 专业数据表</button>
        </div>
      </div>

      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">当前命中 U25 球员</div>
          <div class="kpi-value emerald">${filtered.length} <span style="font-size:13px;font-weight:600;color:var(--text-muted)">/ ${allPlayers.length}人</span></div>
          <div class="kpi-sub">分布于 ${hitClubs} 家全球俱乐部</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">平均年龄 / 平均成长空间</div>
          <div class="kpi-value cyan">${avgAge}岁 <span style="font-size:14px;color:var(--emerald)">+${avgHeadroom} PA</span></div>
          <div class="kpi-sub">全部球员出生日期均 ≥ 2002 年</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">筛选总身价 / 均价转会预算</div>
          <div class="kpi-value gold">${A.formatEuro(totalValue)}</div>
          <div class="kpi-sub">单人预估成交转会费均价 ${A.formatEuro(avgFee)}</div>
        </div>
        <div class="kpi-card ${hottest ? 'clickable' : ''}" ${hottest ? `data-open-player="${esc(hottest.id)}"` : ''}>
          <div class="kpi-label">近 5 场状态之星 (点击看报告)</div>
          <div class="kpi-value">${hottest ? `${natBadge(hottest)} ${esc(hottest.name)}` : '—'}</div>
          <div class="kpi-sub">${hottest ? `${esc(hottest.club)} · 近5场均分 ${A.computeFormMetrics(hottest).avg.toFixed(2)} 🔥` : '暂无匹配球员'}</div>
        </div>
      </section>

      <section class="filter-panel">
        <div class="filter-row">
          <span class="filter-label">年龄段：</span>
          <div class="pill-group">
            ${[
              ['ALL', '全部 U25'],
              ['U18', 'U18 神童 (≤18)'],
              ['U20', 'U20 新星 (19-20)'],
              ['U22', 'U22 主力 (21-22)'],
              ['U25', 'U25 青年 (23-24)']
            ].map(([k, lbl]) => `<button class="pill ${f.ageBracket === k ? 'active' : ''}" data-filter-age="${k}">${lbl}</button>`).join('')}
          </div>
          <div class="age-range-box">
            <span>精确年龄</span>
            <select id="f-min-age">
              ${ageOpts.map(a => `<option value="${a}" ${f.minAge === a ? 'selected' : ''}>${a}岁</option>`).join('')}
            </select>
            <span>–</span>
            <select id="f-max-age">
              ${ageOpts.map(a => `<option value="${a}" ${f.maxAge === a ? 'selected' : ''}>${a}岁</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="filter-row">
          <span class="filter-label">场上位置：</span>
          <div class="pill-group">
            ${[
              ['ALL', '全部位置'],
              ['FWD', '前锋 FWD'],
              ['WNG', '边锋 WNG'],
              ['MID', '中场 MID'],
              ['DEF', '后卫 DEF'],
              ['GK', '门将 GK']
            ].map(([k, lbl]) => `<button class="pill ${f.posGroup === k ? 'active' : ''}" data-filter-pos="${k}">${lbl}</button>`).join('')}
          </div>
        </div>

        <div class="filter-row">
          <div class="filter-select-group">
            <label class="filter-item">
              <span>球队</span>
              <select id="f-club">
                <option value="ALL">全部球队 (${clubs.length})</option>
                ${clubs.map(c => `<option value="${esc(c.name)}" ${f.club === c.name ? 'selected' : ''}>${esc(c.name)} (${c.count}人 · ${esc(c.league)})</option>`).join('')}
              </select>
            </label>
            <label class="filter-item">
              <span>大洲</span>
              <select id="f-continent">
                <option value="ALL">全球六大洲</option>
                ${continents.map(ct => `<option value="${ct}" ${f.continent === ct ? 'selected' : ''}>${ct}</option>`).join('')}
              </select>
            </label>
            <label class="filter-item">
              <span>联赛</span>
              <select id="f-league">
                <option value="ALL">全部联赛 (${leagues.length})</option>
                ${leagues.map(lg => `<option value="${esc(lg)}" ${f.league === lg ? 'selected' : ''}>${esc(lg)}</option>`).join('')}
              </select>
            </label>
            <label class="filter-item">
              <span>潜力评级</span>
              <select id="f-tier">
                <option value="ALL">全部评级</option>
                ${['S+', 'S', 'A+', 'A'].map(t => `<option value="${t}" ${f.tier === t ? 'selected' : ''}>${t} 级</option>`).join('')}
              </select>
            </label>
            <label class="filter-item">
              <span>转会预算</span>
              <select id="f-budget">
                <option value="ALL" ${f.budgetBand === 'ALL' ? 'selected' : ''}>不限预算</option>
                <option value="under20" ${f.budgetBand === 'under20' ? 'selected' : ''}>≤ €20M 潜力淘宝</option>
                <option value="20to60" ${f.budgetBand === '20to60' ? 'selected' : ''}>€20M – €60M 中坚</option>
                <option value="60to100" ${f.budgetBand === '60to100' ? 'selected' : ''}>€60M – €100M 核心</option>
                <option value="over100" ${f.budgetBand === 'over100' ? 'selected' : ''}>> €100M 亿元超巨</option>
              </select>
            </label>
            <label class="filter-item">
              <span>排序</span>
              <select id="f-sort">
                <option value="pa" ${f.sortBy === 'pa' ? 'selected' : ''}>潜力上限 PA 优先</option>
                <option value="ca" ${f.sortBy === 'ca' ? 'selected' : ''}>当前能力 CA 优先</option>
                <option value="ageAsc" ${f.sortBy === 'ageAsc' ? 'selected' : ''}>年龄最轻优先</option>
                <option value="valueDesc" ${f.sortBy === 'valueDesc' ? 'selected' : ''}>参考身价最高</option>
                <option value="roiDesc" ${f.sortBy === 'roiDesc' ? 'selected' : ''}>潜力预算 ROI 最高</option>
                <option value="formDesc" ${f.sortBy === 'formDesc' ? 'selected' : ''}>近 5 场状态最火热</option>
                <option value="goalsDesc" ${f.sortBy === 'goalsDesc' ? 'selected' : ''}>本季进球最多</option>
                <option value="assistsDesc" ${f.sortBy === 'assistsDesc' ? 'selected' : ''}>本季助攻最多</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      ${filtered.length
        ? (ui.listMode === 'cards'
            ? `<section class="player-grid">${filtered.map(renderPlayerCard).join('')}</section>`
            : renderPlayersTable(filtered))
        : `<div class="empty-state">
            <div style="font-size:36px">🔎</div>
            <h3>没有找到符合当前筛选条件的 U25 球员</h3>
            <p class="muted">尝试放宽球队、年龄段或转会预算筛选条件，或点击右上角“重置筛选”。</p>
            <button class="btn btn-primary" id="btn-empty-reset" style="margin-top:10px">恢复全部全球 U25 球员</button>
          </div>`
      }
    `;
  }

  /* ==================== 视图 2：按球队分类检索 ==================== */
  function renderClubsView(allPlayers) {
    const q = ui.search.trim().toLowerCase();
    const cv = ui.clubView;
    const allClubs = getClubGroups(allPlayers);
    const leagues = Array.from(new Set(allClubs.map(c => c.league))).sort((a, b) => a.localeCompare(b, 'zh'));

    let clubs = allClubs.filter(c => {
      if (cv.continent !== 'ALL' && c.continent !== cv.continent) return false;
      if (cv.league !== 'ALL' && c.league !== cv.league) return false;
      if (q) {
        const hay = `${c.name} ${c.en} ${c.league} ${c.continent} ${c.players.map(p => p.name + ' ' + p.en).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    clubs.sort((a, b) => {
      if (cv.sortBy === 'countDesc') return b.count - a.count || b.totalVal - a.totalVal;
      if (cv.sortBy === 'paDesc') return b.avgPA - a.avgPA || b.totalVal - a.totalVal;
      if (cv.sortBy === 'ageAsc') return a.avgAge - b.avgAge || b.avgPA - a.avgPA;
      return b.totalVal - a.totalVal || b.count - a.count;
    });

    const selectedClubObj = cv.selectedClub ? allClubs.find(c => c.name === cv.selectedClub) : null;

    let selectedPanel = '';
    if (selectedClubObj) {
      const clubPlayers = sortPlayers(selectedClubObj.players, 'pa');
      const totalAcqFee = clubPlayers.reduce((s, p) => s + A.computeBudgetPlan(p, appState.budgetConfig).estimatedFee, 0);
      selectedPanel = `
        <section class="club-detail-panel">
          <div class="view-header" style="margin-bottom:14px">
            <div style="display:flex;align-items:center;gap:12px">
              <div class="club-shield" style="background:linear-gradient(135deg,${esc(selectedClubObj.color)},#0f172a)">
                ${esc(selectedClubObj.name.slice(0, 2))}
              </div>
              <div>
                <h2 style="margin:0;font-size:19px">${esc(selectedClubObj.name)} <span class="muted" style="font-size:13px;font-weight:600">${esc(selectedClubObj.en)}</span></h2>
                <div class="muted" style="font-size:12.5px">
                  ${esc(selectedClubObj.league)} · ${esc(selectedClubObj.continent)} · ${esc(selectedClubObj.tier)} ·
                  收录 <strong>${selectedClubObj.count}</strong> 名 U25 球员 · 均龄 <strong>${selectedClubObj.avgAge}岁</strong> ·
                  总参考身价 <strong style="color:var(--gold)">${A.formatEuro(selectedClubObj.totalVal)}</strong> ·
                  整批预估转会预算 <strong style="color:var(--emerald)">${A.formatEuro(totalAcqFee)}</strong>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <button class="btn btn-outline btn-sm" data-jump-club-filter="${esc(selectedClubObj.name)}">在总库中筛选此队</button>
              <button class="btn btn-ghost btn-sm" id="btn-close-club-panel">收起阵容</button>
            </div>
          </div>
          <div class="player-grid">${clubPlayers.map(renderPlayerCard).join('')}</div>
        </section>
      `;
    }

    return `
      <div class="view-header">
        <div>
          <h1 class="view-title">按球队分类检索</h1>
          <p class="view-subtitle">按大洲、联赛与俱乐部维度浏览全球 ${allClubs.length} 家足球俱乐部的 U25 青年军实力与身价储备</p>
        </div>
      </div>

      <section class="filter-panel">
        <div class="filter-row">
          <span class="filter-label">大洲分布：</span>
          <div class="pill-group">
            ${['ALL', '欧洲', '南美洲', '亚洲', '北美洲'].map(ct =>
              `<button class="pill ${cv.continent === ct ? 'active' : ''}" data-club-continent="${ct}">${ct === 'ALL' ? '全球大洲' : ct}</button>`
            ).join('')}
          </div>
          <div class="filter-select-group" style="justify-content:flex-end">
            <label class="filter-item">
              <span>联赛</span>
              <select id="cv-league">
                <option value="ALL">全部联赛</option>
                ${leagues.map(lg => `<option value="${esc(lg)}" ${cv.league === lg ? 'selected' : ''}>${esc(lg)}</option>`).join('')}
              </select>
            </label>
            <label class="filter-item">
              <span>球队排序</span>
              <select id="cv-sort">
                <option value="valueDesc" ${cv.sortBy === 'valueDesc' ? 'selected' : ''}>U25 总身价最高</option>
                <option value="countDesc" ${cv.sortBy === 'countDesc' ? 'selected' : ''}>U25 球员数量最多</option>
                <option value="paDesc" ${cv.sortBy === 'paDesc' ? 'selected' : ''}>平均潜力 PA 最高</option>
                <option value="ageAsc" ${cv.sortBy === 'ageAsc' ? 'selected' : ''}>平均年龄最年轻</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      ${selectedPanel}

      <section class="club-grid">
        ${clubs.map(c => `
          <div class="club-card ${cv.selectedClub === c.name ? 'selected' : ''}" data-select-club="${esc(c.name)}">
            <div class="club-card-top">
              <div class="club-shield" style="background:linear-gradient(135deg,${esc(c.color)},#0f172a)">
                ${esc(c.name.slice(0, 2))}
              </div>
              <div>
                <div class="club-name">${esc(c.name)}</div>
                <div class="club-sub">${esc(c.league)} · ${esc(c.continent)} · ${esc(c.tier)}</div>
              </div>
            </div>
            <div class="club-kpis">
              <div class="club-kpi"><strong>${c.count}人</strong><span>U25人数</span></div>
              <div class="club-kpi"><strong style="color:var(--cyan)">${c.avgAge}岁</strong><span>平均年龄</span></div>
              <div class="club-kpi"><strong style="color:var(--gold)">${A.formatEuro(c.totalVal)}</strong><span>U25总身价</span></div>
            </div>
            <div class="club-roster-chips">
              ${c.players.slice(0, 4).map(p => `<span class="roster-chip">${esc(p.name)} (${p.age}岁 · PA${p.pa})</span>`).join('')}
              ${c.players.length > 4 ? `<span class="roster-chip">+${c.players.length - 4}人</span>` : ''}
            </div>
          </div>
        `).join('')}
      </section>
    `;
  }

  /* ==================== 视图 3：按年龄梯队检索 ==================== */
  function renderAgesView(allPlayers) {
    const av = ui.ageView;
    const q = ui.search.trim().toLowerCase();
    const cfg = appState.budgetConfig;

    const ages = [16, 17, 18, 19, 20, 21, 22, 23, 24];
    const ageBuckets = ages.map(a => {
      const list = allPlayers.filter(p => p.age === a);
      const avgVal = list.length ? list.reduce((s, p) => s + p.marketValue, 0) / list.length : 0;
      const avgPA = list.length ? list.reduce((s, p) => s + p.pa, 0) / list.length : 0;
      return { age: a, count: list.length, avgVal, avgPA };
    });
    const maxCount = Math.max(1, ...ageBuckets.map(b => b.count));

    const tiers = [
      { key: 'U18', title: 'U18 超级神童', range: '16–18岁', desc: '超高成长空间与长线翻倍潜力' },
      { key: 'U20', title: 'U20 潜力新星', range: '19–20岁', desc: '崭露头角的一线队爆发窗口期' },
      { key: 'U22', title: 'U22 崛起主力', range: '21–22岁', desc: '即战力与升值并重的黄金中坚' },
      { key: 'U25', title: 'U25 当打青年', range: '23–24岁', desc: '成熟球星即插即用与冠军拼图' }
    ].map(t => {
      const list = allPlayers.filter(p => p.ageBracket.key === t.key);
      const avgCA = list.length ? (list.reduce((s, p) => s + p.ca, 0) / list.length).toFixed(1) : '—';
      const avgPA = list.length ? (list.reduce((s, p) => s + p.pa, 0) / list.length).toFixed(1) : '—';
      const avgHead = list.length ? (list.reduce((s, p) => s + (p.pa - p.ca), 0) / list.length).toFixed(1) : '—';
      const avgROI = list.length ? Math.round(list.reduce((s, p) => s + A.computeBudgetPlan(p, cfg).roiPct, 0) / list.length) : 0;
      const top2 = list.slice().sort((a, b) => b.pa - a.pa || b.marketValue - a.marketValue).slice(0, 2);
      return Object.assign(t, { count: list.length, avgCA, avgPA, avgHead, avgROI, top2 });
    });

    let matched = allPlayers.filter(p => {
      if (av.exactAge != null && p.age !== av.exactAge) return false;
      if (av.bracket !== 'ALL' && p.ageBracket.key !== av.bracket) return false;
      if (q) {
        const hay = `${p.name} ${p.en} ${p.club} ${p.league} ${p.nat}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    matched = sortPlayers(matched, av.sortBy);

    return `
      <div class="view-header">
        <div>
          <h1 class="view-title">按年龄梯队分类检索</h1>
          <p class="view-subtitle">点击任意具体年龄柱（16岁–24岁）或年龄梯队卡片，精确对比各年龄段潜力空间与投资回报率</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <select id="av-sort">
            <option value="pa" ${av.sortBy === 'pa' ? 'selected' : ''}>按潜力上限 PA</option>
            <option value="roiDesc" ${av.sortBy === 'roiDesc' ? 'selected' : ''}>按投资 ROI 最高</option>
            <option value="valueDesc" ${av.sortBy === 'valueDesc' ? 'selected' : ''}>按身价最高</option>
            <option value="formDesc" ${av.sortBy === 'formDesc' ? 'selected' : ''}>按近5场状态</option>
          </select>
          ${(av.exactAge != null || av.bracket !== 'ALL')
            ? `<button class="btn btn-outline btn-sm" id="btn-clear-age-filter">查看全部年龄</button>` : ''}
        </div>
      </div>

      <section class="age-bars-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <strong>16岁 – 24岁精确年龄分布</strong>
            <span class="muted" style="font-size:12px;margin-left:8px">
              ${av.exactAge != null ? `当前已锁定：${av.exactAge}岁（再次点击取消）` : '点击任意年龄柱即可精准筛选该岁数球员'}
            </span>
          </div>
          <span class="mini-tag age">严格基准日 2026-12-29 · 全部 &lt;25岁</span>
        </div>
        <div class="age-bar-grid">
          ${ageBuckets.map(b => {
            const pct = b.count ? Math.max(14, Math.round((b.count / maxCount) * 100)) : 4;
            return `
              <div class="age-col ${av.exactAge === b.age ? 'active' : ''}" data-exact-age="${b.age}">
                <span class="age-col-count">${b.count}人</span>
                <div class="age-col-bar-wrap">
                  <div class="age-col-fill" style="height:${pct}%"></div>
                </div>
                <span class="age-col-lbl">${b.age}岁</span>
                <span class="age-col-val">均价 ${b.count ? A.formatEuro(b.avgVal) : '—'}</span>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <section class="tier-cards-grid">
        ${tiers.map(t => `
          <div class="age-tier-card ${av.bracket === t.key ? 'active' : ''}" data-age-tier="${t.key}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <strong>${t.title}</strong>
              <span class="mini-tag age">${t.range}</span>
            </div>
            <div class="muted" style="font-size:12px;margin-bottom:10px">${t.desc}</div>
            <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:8px">
              <span>收录 <strong>${t.count}人</strong></span>
              <span>CA/PA <strong>${t.avgCA}/${t.avgPA}</strong></span>
              <span style="color:var(--emerald)">+${t.avgHead}</span>
            </div>
            <div style="font-size:11.5px;color:var(--gold);font-weight:700;margin-bottom:8px">
              梯队平均预期 ROI：${t.avgROI >= 0 ? '+' : ''}${t.avgROI}%
            </div>
            <div class="club-roster-chips">
              ${t.top2.map(p => `<span class="roster-chip">${natBadge(p)} ${esc(p.name)}</span>`).join('')}
            </div>
          </div>
        `).join('')}
      </section>

      <div style="margin-bottom:12px;font-weight:700;font-size:14px">
        ${av.exactAge != null ? `${av.exactAge}岁 全球球员` : (av.bracket !== 'ALL' ? `${av.bracket} 梯队全球球员` : '全部 U25 全球球员')}
        <span class="muted">（共 ${matched.length} 人）</span>
      </div>
      <section class="player-grid">${matched.map(renderPlayerCard).join('')}</section>
    `;
  }

  /* ==================== 视图 4：双人球探对比台 ==================== */
  function renderCompareView(allPlayers) {
    const p1 = getPlayerById(ui.compare.p1) || allPlayers[0];
    const p2 = getPlayerById(ui.compare.p2) || allPlayers[1] || allPlayers[0];
    const cfg = appState.budgetConfig;
    const b1 = A.computeBudgetPlan(p1, cfg);
    const b2 = A.computeBudgetPlan(p2, cfg);
    const f1 = A.computeFormMetrics(p1);
    const f2 = A.computeFormMetrics(p2);

    const presets = [
      ['lamine-yamal', 'estevao-willian', '亚马尔 vs 埃斯特旺'],
      ['florian-wirtz', 'jamal-musiala', '维尔茨 vs 穆西亚拉'],
      ['pau-cubarsi', 'dean-huijsen', '库巴西 vs 赫伊森'],
      ['wang-yudong', 'yang-min-hyeok', '王钰栋 vs 杨民赫'],
      ['benjamin-sesko', 'samu-aghehowa', '谢什科 vs 阿格霍瓦']
    ];

    const compareRows = [
      { lbl: '年龄', v1: `${p1.age}岁`, v2: `${p2.age}岁`, n1: 25 - p1.age, n2: 25 - p2.age, max: 10 },
      { lbl: '当前能力 CA', v1: p1.ca, v2: p2.ca, n1: p1.ca, n2: p2.ca, max: 100 },
      { lbl: '潜力上限 PA', v1: p1.pa, v2: p2.pa, n1: p1.pa, n2: p2.pa, max: 100 },
      { lbl: '成长空间', v1: `+${p1.pa - p1.ca}`, v2: `+${p2.pa - p2.ca}`, n1: p1.pa - p1.ca, n2: p2.pa - p2.ca, max: 22 },
      { lbl: '本季进球', v1: p1.stats.goals, v2: p2.stats.goals, n1: p1.stats.goals, n2: p2.stats.goals, max: Math.max(10, p1.stats.goals, p2.stats.goals) },
      { lbl: '本季助攻', v1: p1.stats.assists, v2: p2.stats.assists, n1: p1.stats.assists, n2: p2.stats.assists, max: Math.max(10, p1.stats.assists, p2.stats.assists) },
      { lbl: '近5场均分', v1: f1.avg.toFixed(2), v2: f2.avg.toFixed(2), n1: f1.avg, n2: f2.avg, max: 10 },
      { lbl: '参考身价', v1: A.formatEuro(p1.marketValue), v2: A.formatEuro(p2.marketValue), n1: p1.marketValue, n2: p2.marketValue, max: Math.max(50, p1.marketValue, p2.marketValue) },
      { lbl: '预估转会费', v1: A.formatEuro(b1.estimatedFee), v2: A.formatEuro(b2.estimatedFee), n1: b1.estimatedFee, n2: b2.estimatedFee, max: Math.max(50, b1.estimatedFee, b2.estimatedFee) },
      { lbl: `${cfg.contractYears}年总预算`, v1: A.formatEuro(b1.totalBudgetM), v2: A.formatEuro(b2.totalBudgetM), n1: b1.totalBudgetM, n2: b2.totalBudgetM, max: Math.max(80, b1.totalBudgetM, b2.totalBudgetM) },
      { lbl: '峰值身价预测', v1: A.formatEuro(b1.peakValueM), v2: A.formatEuro(b2.peakValueM), n1: b1.peakValueM, n2: b2.peakValueM, max: Math.max(80, b1.peakValueM, b2.peakValueM) },
      { lbl: '投资预估ROI', v1: `${b1.roiPct >= 0 ? '+' : ''}${b1.roiPct}%`, v2: `${b2.roiPct >= 0 ? '+' : ''}${b2.roiPct}%`, n1: Math.max(0, b1.roiPct), n2: Math.max(0, b2.roiPct), max: Math.max(100, b1.roiPct, b2.roiPct) }
    ];

    const playerOpts = allPlayers.map(p => `<option value="${esc(p.id)}">[${esc(FIFA_CODES[p.nat] || p.nat)}] ${esc(p.name)} (${esc(p.club)} · ${p.age}岁 · PA${p.pa})</option>`).join('');

    return `
      <div class="view-header">
        <div>
          <h1 class="view-title">双人球探深度对比台</h1>
          <p class="view-subtitle">任意选取两名全球 U25 球员，叠加对比六维能力雷达、未来5年潜力与身价走势、近期比赛状态及转会预算 ROI</p>
        </div>
        <div class="pill-group">
          ${presets.map(([a, b, lbl]) => `<button class="pill" data-compare-preset="${a}|${b}">${lbl}</button>`).join('')}
        </div>
      </div>

      <section class="compare-selector-bar">
        <div class="compare-select-box p1">
          <label>● 对比球员 A（翡翠绿线）</label>
          <select id="cmp-p1">${playerOpts.replace(`value="${esc(p1.id)}"`, `value="${esc(p1.id)}" selected`)}</select>
        </div>
        <div class="vs-badge">VS</div>
        <div class="compare-select-box p2">
          <label>● 对比球员 B（电光青线）</label>
          <select id="cmp-p2">${playerOpts.replace(`value="${esc(p2.id)}"`, `value="${esc(p2.id)}" selected`)}</select>
        </div>
      </section>

      <div class="compare-grid" style="margin-bottom:16px">
        <section class="panel-card">
          <h3 class="panel-title">
            <span>六维技术能力叠加雷达</span>
            <span style="font-size:12px">
              <span style="color:var(--emerald)">■ ${esc(p1.name)}</span>
              <span style="color:var(--cyan);margin-left:10px">■ ${esc(p2.name)}</span>
            </span>
          </h3>
          ${A.renderRadarSVG(p1, p2, 290)}
        </section>

        <section class="panel-card">
          <h3 class="panel-title">
            <span>未来 5 年成长与身价预测对比 (2026–2031)</span>
            <div class="view-toggle">
              <button class="${ui.compare.chartMode === 'value' ? 'active' : ''}" data-cmp-chart="value">身价 €M</button>
              <button class="${ui.compare.chartMode === 'ability' ? 'active' : ''}" data-cmp-chart="ability">能力 CA→PA</button>
            </div>
          </h3>
          ${A.renderTrajectorySVG(p1, ui.compare.chartMode, p2)}
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-top:8px;color:var(--text-muted)">
            <span>${esc(p1.name)} 峰值预计：<strong style="color:var(--emerald)">${A.formatEuro(b1.peakValueM)} (${b1.peakYear})</strong></span>
            <span>${esc(p2.name)} 峰值预计：<strong style="color:var(--cyan)">${A.formatEuro(b2.peakValueM)} (${b2.peakYear})</strong></span>
          </div>
        </section>
      </div>

      <section class="panel-card" style="margin-bottom:16px">
        <h3 class="panel-title">全维度数据与潜力预算对决</h3>
        ${compareRows.map(r => {
          const w1 = Math.min(100, Math.max(4, Math.round((r.n1 / Math.max(1, r.max)) * 100)));
          const w2 = Math.min(100, Math.max(4, Math.round((r.n2 / Math.max(1, r.max)) * 100)));
          return `
            <div class="metric-compare-row">
              <span class="mc-val left">${r.v1}</span>
              <div class="mc-bar left"><div class="mc-fill-1" style="width:${w1}%"></div></div>
              <span class="mc-lbl">${r.lbl}</span>
              <div class="mc-bar"><div class="mc-fill-2" style="width:${w2}%"></div></div>
              <span class="mc-val right">${r.v2}</span>
            </div>
          `;
        }).join('')}
      </section>

      <div class="compare-grid">
        ${[p1, p2].map((p, idx) => `
          <section class="panel-card">
            <h3 class="panel-title">
              <span style="color:${idx === 0 ? 'var(--emerald)' : 'var(--cyan)'}">${natBadge(p)} ${esc(p.name)} 近期 5 场比赛</span>
              <button class="btn btn-ghost btn-xs" data-open-player="${esc(p.id)}">查看完整档案</button>
            </h3>
            ${renderMatchesTableCompact(p.recentMatches)}
          </section>
        `).join('')}
      </div>
    `;
  }

  function renderMatchesTableCompact(matches) {
    return `
      <table class="data-table compact-table">
        <thead>
          <tr><th>日期</th><th>赛事 / 对手</th><th>比分</th><th>贡献</th><th>评分</th></tr>
        </thead>
        <tbody>
          ${(matches || []).slice(0, 5).map(m => `
            <tr>
              <td style="white-space:nowrap;font-size:12px">${esc(m.date.slice(5))}</td>
              <td><strong>${esc(m.opp)}</strong> <span class="muted" style="font-size:11px">(${esc(m.comp)}·${esc(m.ha)})</span></td>
              <td><span class="res-pill res-${esc(m.res)}">${esc(m.res)}</span> ${esc(m.score)}</td>
              <td>${m.g ? `⚽${m.g} ` : ''}${m.a ? `🅰️${m.a}` : (!m.g ? '—' : '')}</td>
              <td><span class="rating-pill ${ratingClass(m.rating)}">${Number(m.rating).toFixed(1)}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  /* ==================== 视图 5：潜力预算引援池 ==================== */
  function renderBudgetView(allPlayers) {
    const cfg = appState.budgetConfig;
    const targets = appState.shortlist.map(id => allPlayers.find(p => p.id === id)).filter(Boolean);
    const plans = targets.map(p => ({ p, b: A.computeBudgetPlan(p, cfg) }));

    const totalTransferAndFees = plans.reduce((s, x) => s + x.b.estimatedFee + x.b.agentSignOnFee, 0);
    const totalAnnualWage = plans.reduce((s, x) => s + x.b.annualWageM, 0);
    const totalTCO = plans.reduce((s, x) => s + x.b.totalBudgetM, 0);
    const totalPeakVal = plans.reduce((s, x) => s + x.b.peakValueM, 0);
    const netProfit = totalPeakVal - totalTransferAndFees;
    const portfolioROI = totalTransferAndFees > 0 ? Math.round((netProfit / totalTransferAndFees) * 100) : 0;
    const avgAge = targets.length ? (targets.reduce((s, p) => s + p.age, 0) / targets.length).toFixed(1) : '—';

    const transferPct = Math.min(100, Math.round((totalTransferAndFees / Math.max(1, cfg.transferCapM)) * 100));
    const wagePct = Math.min(100, Math.round((totalAnnualWage / Math.max(1, cfg.annualWageCapM)) * 100));
    const remTransfer = Math.max(0, cfg.transferCapM - totalTransferAndFees);

    const tBarClass = totalTransferAndFees > cfg.transferCapM ? 'over' : (transferPct >= 82 ? 'warn' : 'ok');
    const wBarClass = totalAnnualWage > cfg.annualWageCapM ? 'over' : (wagePct >= 82 ? 'warn' : 'ok');

    // 智能推荐：未在预算池中、符合剩余预算且 ROI 最高的 6 名 U25 目标
    const recs = allPlayers
      .filter(p => !appState.shortlist.includes(p.id))
      .map(p => ({ p, b: A.computeBudgetPlan(p, cfg) }))
      .filter(x => x.b.estimatedFee <= Math.max(30, remTransfer))
      .sort((a, b) => b.b.roiPct - a.b.roiPct || b.p.pa - a.p.pa)
      .slice(0, 6);

    return `
      <div class="view-header">
        <div>
          <h1 class="view-title">潜力预算与引援规划池</h1>
          <p class="view-subtitle">设定俱乐部转会费与年薪预算上限，动态模拟谈判溢价、合同期总成本 (TCO) 及未来 5 年资产升值 ROI</p>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-outline btn-sm" id="btn-export-shortlist-csv">导出预算池 CSV</button>
          ${targets.length ? `<button class="btn btn-danger btn-sm" id="btn-clear-shortlist">清空预算池</button>` : ''}
        </div>
      </div>

      <section class="budget-controls-card">
        <div class="control-col">
          <label>俱乐部转会预算上限 (€M)</label>
          <div class="range-val">€${cfg.transferCapM}M</div>
          <input type="range" id="cfg-transfer-cap" min="30" max="500" step="10" value="${cfg.transferCapM}" />
        </div>
        <div class="control-col">
          <label>新增年薪预算上限 (€M/年)</label>
          <div class="range-val">€${cfg.annualWageCapM}M / 年</div>
          <input type="range" id="cfg-wage-cap" min="5" max="80" step="1" value="${cfg.annualWageCapM}" />
        </div>
        <div class="control-col">
          <label>转会谈判策略</label>
          <select id="cfg-stance">
            <option value="hard" ${cfg.stance === 'hard' ? 'selected' : ''}>强硬压价 (-12% 转会费)</option>
            <option value="fair" ${cfg.stance === 'fair' ? 'selected' : ''}>市场公允价 (基准估值)</option>
            <option value="premium" ${cfg.stance === 'premium' ? 'selected' : ''}>豪门溢价抢签 (+18%)</option>
          </select>
        </div>
        <div class="control-col">
          <label>签约合同年限</label>
          <select id="cfg-years">
            ${[3, 4, 5, 6].map(y => `<option value="${y}" ${cfg.contractYears === y ? 'selected' : ''}>${y} 年长约</option>`).join('')}
          </select>
        </div>
      </section>

      <section class="budget-progress-wrap">
        <div>
          <div class="progress-head">
            <span>转会费 + 佣金占用</span>
            <span style="color:${tBarClass === 'over' ? 'var(--rose)' : 'var(--emerald)'}">
              ${A.formatEuro(totalTransferAndFees)} / €${cfg.transferCapM}M (${transferPct}%)
            </span>
          </div>
          <div class="progress-track"><div class="progress-fill ${tBarClass}" style="width:${transferPct}%"></div></div>
          <div class="muted" style="font-size:12px;margin-top:5px">
            ${totalTransferAndFees > cfg.transferCapM
              ? `⚠️ 已超出转会预算 ${A.formatEuro(totalTransferAndFees - cfg.transferCapM)}，建议切换压价策略或优化人选`
              : `✅ 剩余可用转会额度：${A.formatEuro(remTransfer)}`}
          </div>
        </div>
        <div>
          <div class="progress-head">
            <span>新增年薪占用</span>
            <span style="color:${wBarClass === 'over' ? 'var(--rose)' : 'var(--cyan)'}">
              €${totalAnnualWage.toFixed(1)}M / €${cfg.annualWageCapM}M (${wagePct}%)
            </span>
          </div>
          <div class="progress-track"><div class="progress-fill ${wBarClass}" style="width:${wagePct}%"></div></div>
          <div class="muted" style="font-size:12px;margin-top:5px">
            ${cfg.contractYears} 年合同期累计薪资：€${(totalAnnualWage * cfg.contractYears).toFixed(1)}M
          </div>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">预算池目标人数 / 均龄</div>
          <div class="kpi-value">${targets.length}人 <span style="font-size:14px;color:var(--cyan)">均龄 ${avgAge}岁</span></div>
          <div class="kpi-sub">跨洲多元年轻化引援组合</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${cfg.contractYears} 年期总投入预算 (TCO)</div>
          <div class="kpi-value gold">${A.formatEuro(totalTCO)}</div>
          <div class="kpi-sub">含转会费 + 8%佣金 + ${cfg.contractYears}年全额薪资</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">未来 5 年预期峰值总身价</div>
          <div class="kpi-value emerald">${A.formatEuro(totalPeakVal)}</div>
          <div class="kpi-sub">基于年龄曲线与能力收敛预测</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">组合预计转售净盈余 / ROI</div>
          <div class="kpi-value ${netProfit >= 0 ? 'emerald' : ''}">${netProfit >= 0 ? '+' : ''}${A.formatEuro(netProfit)}</div>
          <div class="kpi-sub">资本预期回报率：<strong>${portfolioROI >= 0 ? '+' : ''}${portfolioROI}%</strong></div>
        </div>
      </section>

      ${plans.length ? `
        <div class="table-wrap" style="margin-bottom:22px">
          <table class="data-table">
            <thead>
              <tr>
                <th>目标球员</th>
                <th>球队 / 年龄</th>
                <th>CA → PA</th>
                <th>参考身价</th>
                <th>预估转会费</th>
                <th>佣金(8%)</th>
                <th>预估年薪</th>
                <th>${cfg.contractYears}年总预算</th>
                <th>峰值预期身价</th>
                <th>预估ROI</th>
                <th>谈判难度</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${plans.map(({ p, b }) => `
                <tr data-open-player="${esc(p.id)}">
                  <td><strong>${natBadge(p)} ${esc(p.name)}</strong><div style="font-size:11px;color:var(--text-muted)">${esc(p.pos)} · ${esc(b.valueTag)}</div></td>
                  <td>${esc(p.club)}<div style="font-size:11px;color:var(--cyan)">${p.age}岁 · 合同至${esc(p.contract)}</div></td>
                  <td>${p.ca} → <strong style="color:var(--emerald)">${p.pa}</strong></td>
                  <td>${A.formatEuro(p.marketValue)}</td>
                  <td style="color:var(--emerald);font-weight:800">${A.formatEuro(b.estimatedFee)}</td>
                  <td>${A.formatEuro(b.agentSignOnFee)}</td>
                  <td>€${b.annualWageM.toFixed(1)}M/年<div style="font-size:10.5px;color:var(--text-muted)">€${b.expectedWeeklyWageK}K/周</div></td>
                  <td style="color:var(--gold);font-weight:800">${A.formatEuro(b.totalBudgetM)}</td>
                  <td><strong>${A.formatEuro(b.peakValueM)}</strong><div style="font-size:10.5px;color:var(--text-muted)">${b.peakYear}年</div></td>
                  <td style="font-weight:800;color:${b.roiPct >= 35 ? 'var(--emerald)' : 'var(--text-secondary)'}">${b.roiPct >= 0 ? '+' : ''}${b.roiPct}%</td>
                  <td style="font-size:12px">${esc(b.difficulty)}</td>
                  <td><button class="btn btn-danger btn-xs" data-toggle-shortlist="${esc(p.id)}">移出</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state" style="margin-bottom:22px">
          <div style="font-size:32px">💼</div>
          <h3>当前潜力预算引援池为空</h3>
          <p class="muted">在下方“高 ROI 推荐补强”或球员数据库中点击“☆ 加入预算池”，即可进行组合资金测算。</p>
        </div>
      `}

      <section class="panel-card">
        <h3 class="panel-title">
          <span>💎 适配剩余预算的高 ROI 推荐补强（按预期回报率排序）</span>
          <span class="muted" style="font-size:12px">点击“一键加入”立即纳入资金测算</span>
        </h3>
        <div class="club-grid">
          ${recs.map(({ p, b }) => `
            <div class="club-card" style="cursor:default">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
                <div>
                  <strong style="font-size:14.5px;cursor:pointer" data-open-player="${esc(p.id)}">${natBadge(p)} ${esc(p.name)}</strong>
                  <div class="muted" style="font-size:12px">${esc(p.club)} · ${p.age}岁 · ${esc(p.pos)} · PA ${p.pa}</div>
                </div>
                <span class="mini-tag roi-gold">ROI +${b.roiPct}%</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:10px">
                <span>预估转会费 <strong style="color:var(--emerald)">${A.formatEuro(b.estimatedFee)}</strong></span>
                <span>峰值预期 <strong>${A.formatEuro(b.peakValueM)}</strong></span>
              </div>
              <div style="display:flex;gap:7px">
                <button class="btn btn-outline btn-xs" style="flex:1" data-open-player="${esc(p.id)}">看档案</button>
                <button class="btn btn-primary btn-xs" style="flex:1" data-toggle-shortlist="${esc(p.id)}">＋ 一键加入</button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  /* ==================== 球员深度报告 Modal ==================== */
  function openPlayerModal(playerId, initialTab) {
    ui.modal.playerId = playerId;
    ui.modal.tab = initialTab || 'overview';
    ui.modal.stance = appState.budgetConfig.stance;
    ui.modal.contractYears = appState.budgetConfig.contractYears;
    renderPlayerModal();
    document.getElementById('player-modal').hidden = false;

    // 若开启“打开档案自动刷新”且该球员超过30分钟未同步，后台静默拉取最新资料
    const autoOpen = appState.liveSettings && appState.liveSettings.autoSyncOnOpen;
    if (ui.liveAvailable && autoOpen && L.isStale(playerId, 30) && !L.isBatchRunning()) {
      const p = getPlayerById(playerId);
      if (p) triggerSinglePlayerSync(p, true);
    }
  }

  async function triggerSinglePlayerSync(player, silent) {
    if (!ui.liveAvailable) {
      if (!silent) showToast('请通过“启动全球U25球探系统.bat”或本地服务模式运行以启用实时更新');
      return;
    }
    ui.liveSyncingPlayerId = player.id;
    render();
    const res = await L.syncPlayer(player);
    ui.liveSyncingPlayerId = null;
    if (res.ok) {
      ui.liveCenter.logs.unshift({
        playerId: player.id,
        name: player.name,
        ok: true,
        time: res.data.syncedAt,
        summary: res.changes.join(' · ')
      });
      render();
      showToast(`✅ ${player.name} 实时更新成功：${res.changes.slice(0, 2).join(' · ')}`);
    } else {
      render();
      if (!silent) showToast(`同步未匹配：${res.error}`);
    }
  }

  async function runBatchSync(playersList, label) {
    if (!ui.liveAvailable) {
      showToast('本地实时服务未连接，无法拉取在线数据');
      return;
    }
    if (!playersList.length) {
      showToast('没有可同步的球员');
      return;
    }
    showToast(`开始实时同步 ${label}（共 ${playersList.length} 人）...`);
    await L.batchSync(playersList, prog => {
      ui.liveCenter.progress = prog;
      if (prog.logs && prog.logs.length) ui.liveCenter.logs = prog.logs;
      render();
    });
    const finalProg = ui.liveCenter.progress;
    if (finalProg && finalProg.done) {
      showToast(`实时同步结束：成功 ${finalProg.success} 人，未匹配 ${finalProg.failed} 人`);
    }
  }

  function importLivePlayer(item) {
    const all = getAllPlayers();
    const exists = all.some(p => String(p.espnId) === String(item.espnId) || (p.en && p.en.toLowerCase() === String(item.displayName || '').toLowerCase()));
    if (exists) {
      showToast(`${item.displayName} 已在数据库中`);
      return null;
    }
    if (item.age >= 25) {
      showToast(`${item.displayName} 已满 25 岁，不符合 U25 收录标准`);
      return null;
    }
    const newP = L.buildPlayerFromLive(item);
    appState.customPlayers.unshift(newP);
    saveAppState();
    render();
    return newP;
  }

  function closePlayerModal() {
    ui.modal.playerId = null;
    document.getElementById('player-modal').hidden = true;
  }

  function renderPlayerModal() {
    if (!ui.modal.playerId) return;
    const p = getPlayerById(ui.modal.playerId);
    if (!p) return closePlayerModal();

    const tier = A.getTierMeta(p.tier);
    const form = A.computeFormMetrics(p);
    const pot = A.computePotentialModel(p);
    const stance = ui.modal.stance || appState.budgetConfig.stance;
    const years = ui.modal.contractYears || appState.budgetConfig.contractYears;
    const b = A.computeBudgetPlan(p, { stance, contractYears: years });
    const inList = appState.shortlist.includes(p.id);

    let tabBody = '';
    if (ui.modal.tab === 'overview') {
      tabBody = `
        <div class="dossier-two-col">
          <div class="panel-card" style="text-align:center">
            <h4 class="panel-title" style="justify-content:center">六维核心能力雷达</h4>
            ${A.renderRadarSVG(p, null, 270)}
            <div style="margin-top:8px;font-size:12px;color:var(--text-muted)">
              球风模板：<strong style="color:var(--text-primary)">${esc(p.archetype)}</strong>
            </div>
            <div style="display:flex;justify-content:center;gap:12px;margin-top:10px;font-size:12px">
              <span>伤病风险：<strong>${esc(p.injuryRisk)}</strong></span>
              <span>联赛适应风险：<strong>${esc(p.adaptRisk)}</strong></span>
            </div>
          </div>
          <div>
            <h4 style="margin:0 0 10px;font-size:14.5px">2026/27 赛季核心数据统计</h4>
            <div class="stats-matrix">
              <div class="matrix-item"><span>出场 / 分钟</span><strong>${p.stats.apps} / ${p.stats.mins}'</strong></div>
              <div class="matrix-item"><span>进球 / xG</span><strong>${p.stats.goals} <small class="muted">(${p.stats.xg})</small></strong></div>
              <div class="matrix-item"><span>助攻 / xA</span><strong>${p.stats.assists} <small class="muted">(${p.stats.xa})</small></strong></div>
              <div class="matrix-item"><span>赛季场均分</span><strong style="color:var(--emerald)">${Number(p.stats.avgRating).toFixed(2)}</strong></div>
              <div class="matrix-item"><span>传球成功率</span><strong>${p.stats.passAcc}%</strong></div>
              <div class="matrix-item"><span>关键传球 /90</span><strong>${p.stats.keyPass90}</strong></div>
              <div class="matrix-item"><span>成功过人 /90</span><strong>${p.stats.dribbles90}</strong></div>
              <div class="matrix-item"><span>防守动作 /90</span><strong>${p.stats.defAct90}</strong></div>
            </div>

            <div class="panel-card" style="margin-bottom:14px">
              <div style="margin-bottom:10px">
                <strong style="font-size:12.5px">核心技术优势</strong>
                <div class="tag-cloud">${(p.strengths || []).map(s => `<span class="tag-pro">✓ ${esc(s)}</span>`).join('')}</div>
              </div>
              <div style="margin-bottom:10px">
                <strong style="font-size:12.5px">待打磨短板</strong>
                <div class="tag-cloud">${(p.weaknesses || []).map(w => `<span class="tag-con">△ ${esc(w)}</span>`).join('')}</div>
              </div>
              <div style="font-size:13px;color:var(--text-secondary);line-height:1.65;border-top:1px solid var(--border);padding-top:10px">
                <strong>官方球探总评：</strong>${esc(p.scoutNote)}
              </div>
            </div>

            ${(p.liveNews && p.liveNews.length) || p.nextGame ? `
              <div class="panel-card" style="margin-bottom:14px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <strong style="font-size:13px">📰 实时球探情报与赛程（ESPN Live）</strong>
                  <span class="muted" style="font-size:11.5px">同步于 ${esc(p.syncedAt || '')}</span>
                </div>
                ${p.nextGame && p.nextGame.name ? `
                  <div style="margin-top:8px;padding:7px 10px;border-radius:8px;background:var(--emerald-soft);font-size:12px;color:var(--emerald);font-weight:700">
                    📅 下场预告：${esc(p.nextGame.date)} · ${esc(p.nextGame.name)} ${p.nextGame.comp ? `(${esc(p.nextGame.comp)})` : ''}
                  </div>
                ` : ''}
                ${p.liveNews && p.liveNews.length ? `
                  <div class="news-list">
                    ${p.liveNews.map(n => `
                      <a class="news-item" href="${esc(n.url || '#')}" target="_blank" rel="noopener noreferrer">
                        <span>${esc(n.headline)}</span>
                        <span class="news-date">${esc(n.published)}</span>
                      </a>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            ` : ''}

            <div class="panel-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <strong style="font-size:13px">我的私人球探笔记（自动持久化）</strong>
                <button class="btn btn-primary btn-xs" id="btn-save-note">保存笔记</button>
              </div>
              <textarea id="input-scout-note" rows="2" style="width:100%" placeholder="记录考察意见、推荐阵型或转会谈判备忘...">${esc(p.userNote)}</textarea>
            </div>
          </div>
        </div>
      `;
    } else if (ui.modal.tab === 'matches') {
      tabBody = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px">
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <span class="mini-tag age">近期收录 ${p.recentMatches.length} 场</span>
            <span>近5场均分：<strong style="color:var(--gold);font-size:16px">${form.avg.toFixed(2)}</strong> (${esc(form.trendLabel)})</span>
            <span>战绩统计：<strong>${form.wins}胜</strong> · <strong>${form.goals}球 ${form.assists}助</strong></span>
          </div>
          ${A.renderFormSparklineSVG(p.recentMatches)}
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>比赛日期</th>
                <th>赛事</th>
                <th>对手 (主/客)</th>
                <th>比分</th>
                <th>出场</th>
                <th>进/助</th>
                <th>赛后评分</th>
                <th>球探赛况简评</th>
              </tr>
            </thead>
            <tbody>
              ${p.recentMatches.map(m => `
                <tr>
                  <td style="white-space:nowrap">${esc(m.date)} ${m.live ? '<span class="live-pill" style="margin-left:4px">LIVE</span>' : ''}</td>
                  <td><span class="mini-tag">${esc(m.comp)}</span></td>
                  <td><strong>${esc(m.opp)}</strong> <span class="muted">(${esc(m.ha)})</span></td>
                  <td><span class="res-pill res-${esc(m.res)}">${esc(m.res)}</span> <strong>${esc(m.score)}</strong></td>
                  <td>${m.min}'</td>
                  <td>${m.g ? `⚽${m.g} ` : ''}${m.a ? `🅰️${m.a}` : (!m.g ? '—' : '')}</td>
                  <td><span class="rating-pill ${ratingClass(m.rating)}">${Number(m.rating).toFixed(1)}</span></td>
                  <td class="wrap-cell" style="font-size:12.5px;color:var(--text-secondary)">${esc(m.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <form id="add-match-form" class="inline-match-form">
          <div style="grid-column:1 / -1;font-weight:700;font-size:13px">＋ 追加一场最新比赛记录</div>
          <div class="inline-field"><label>比赛日期</label><input type="date" name="date" value="2026-12-28" required /></div>
          <div class="inline-field"><label>赛事名称</label><input type="text" name="comp" value="${esc(p.league)}" placeholder="赛事" required /></div>
          <div class="inline-field"><label>对手球队 *</label><input type="text" name="opp" placeholder="对手球队名称" required /></div>
          <div class="inline-field"><label>比分</label><input type="text" name="score" value="2-1" placeholder="如 2-1" required /></div>
          <div class="inline-field"><label>胜平负</label><select name="res"><option value="W">胜 (W)</option><option value="D">平 (D)</option><option value="L">负 (L)</option></select></div>
          <div class="inline-field"><label>进球数</label><input type="number" name="g" min="0" max="6" value="1" /></div>
          <div class="inline-field"><label>助攻数</label><input type="number" name="a" min="0" max="6" value="0" /></div>
          <div class="inline-field"><label>赛后评分 (4–10)</label><input type="number" name="rating" min="4" max="10" step="0.1" value="8.0" required /></div>
          <div class="inline-field" style="grid-column:1 / span 3"><label>战术点评（可选）</label><input type="text" name="note" placeholder="简短记录本场表现亮点..." /></div>
          <button type="submit" class="btn btn-primary btn-sm" style="height:34px">追加比赛</button>
        </form>
      `;
    } else if (ui.modal.tab === 'potential') {
      tabBody = `
        <div class="budget-cards-4">
          <div class="budget-box">
            <span>当前能力 / 潜力上限</span>
            <strong>${p.ca} → <span style="color:var(--emerald)">${p.pa}</span></strong>
            <small>剩余成长空间 +${pot.headroom} 点</small>
          </div>
          <div class="budget-box">
            <span>综合潜力爆发指数</span>
            <strong style="color:var(--gold)">${pot.breakoutIndex} / 100</strong>
            <small>评级：${esc(tier.label)}</small>
          </div>
          <div class="budget-box">
            <span>预计峰值身价 (${pot.peakYear}年)</span>
            <strong style="color:var(--emerald)">${A.formatEuro(pot.peakValueM)}</strong>
            <small>较当前身价 ${pot.peakValueM >= p.marketValue ? '+' : ''}${Math.round(((pot.peakValueM - p.marketValue) / Math.max(1, p.marketValue)) * 100)}%</small>
          </div>
          <div class="budget-box">
            <span>2031 年年龄 / 预期 CA</span>
            <strong style="color:var(--cyan)">${p.age + 5}岁 · ${Math.round(pot.expectedCA[5])}</strong>
            <small>乐观上限可达 ${Math.round(pot.ceilingCA[5])}</small>
          </div>
        </div>

        <div class="panel-card" style="margin-bottom:16px">
          <h4 class="panel-title">
            <span>未来 5 年成长与估值预测曲线（含乐观上限虚线与置信区间）</span>
            <div class="view-toggle">
              <button class="${ui.modal.trajMode === 'value' ? 'active' : ''}" data-modal-traj="value">身价预测 (€M)</button>
              <button class="${ui.modal.trajMode === 'ability' ? 'active' : ''}" data-modal-traj="ability">能力成长 (CA→PA)</button>
            </div>
          </h4>
          ${A.renderTrajectorySVG(p, ui.modal.trajMode, null)}
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>年份</th>
                <th>届时年龄</th>
                <th>保守能力</th>
                <th>预期能力 CA</th>
                <th>爆发上限</th>
                <th>保守身价</th>
                <th>预期身价 (€M)</th>
                <th>乐观身价 (€M)</th>
              </tr>
            </thead>
            <tbody>
              ${pot.years.map((yr, i) => `
                <tr>
                  <td><strong>${yr}年</strong></td>
                  <td>${p.age + i}岁</td>
                  <td class="muted">${pot.floorCA[i]}</td>
                  <td style="color:var(--emerald);font-weight:800">${pot.expectedCA[i]}</td>
                  <td style="color:var(--gold)">${pot.ceilingCA[i]}</td>
                  <td class="muted">${A.formatEuro(pot.floorVal[i])}</td>
                  <td style="color:var(--emerald);font-weight:800">${A.formatEuro(pot.expectedVal[i])}</td>
                  <td style="color:var(--gold)">${A.formatEuro(pot.ceilingVal[i])}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (ui.modal.tab === 'budget') {
      tabBody = `
        <div class="panel-card" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <strong style="font-size:13px">实时谈判模拟器：</strong>
            <div class="pill-group">
              ${[
                ['hard', '强硬压价 (-12%)'],
                ['fair', '市场公允价'],
                ['premium', '溢价抢签 (+18%)']
              ].map(([k, lbl]) => `<button class="pill ${stance === k ? 'active' : ''}" data-modal-stance="${k}">${lbl}</button>`).join('')}
            </div>
          </div>
          <label class="filter-item">
            <span>合同年限</span>
            <select id="modal-contract-years">
              ${[3, 4, 5, 6].map(y => `<option value="${y}" ${years === y ? 'selected' : ''}>${y} 年</option>`).join('')}
            </select>
          </label>
        </div>

        <div class="budget-cards-4">
          <div class="budget-box">
            <span>预估成交转会费</span>
            <strong style="color:var(--emerald)">${A.formatEuro(b.estimatedFee)}</strong>
            <small>谈判区间 ${A.formatEuro(b.minFee)} – ${A.formatEuro(b.maxFee)}</small>
          </div>
          <div class="budget-box">
            <span>签字费与经纪人佣金</span>
            <strong>${A.formatEuro(b.agentSignOnFee)}</strong>
            <small>按成交额 8% 行业标准估算</small>
          </div>
          <div class="budget-box">
            <span>预估新合同年薪 / 周薪</span>
            <strong style="color:var(--cyan)">€${b.annualWageM.toFixed(2)}M/年</strong>
            <small>约 €${b.expectedWeeklyWageK}K/周（现 €${b.currentWeeklyWageK}K）</small>
          </div>
          <div class="budget-box">
            <span>${years}年期总投入预算 (TCO)</span>
            <strong style="color:var(--gold)">${A.formatEuro(b.totalBudgetM)}</strong>
            <small>含转会费 + 佣金 + ${years}年薪资</small>
          </div>
        </div>

        <div class="panel-card">
          <h4 class="panel-title">
            <span>潜力资产回报与谈判可行性评估</span>
            <span class="mini-tag ${b.valueTone === 'gold' ? 'roi-gold' : 'roi-emerald'}">${esc(b.valueTag)} · 预估 ROI ${b.roiPct >= 0 ? '+' : ''}${b.roiPct}%</span>
          </h4>
          <table class="data-table">
            <tbody>
              <tr><td class="muted">当前德转参考身价</td><td><strong>${A.formatEuro(p.marketValue)}</strong></td><td class="muted">当前合同剩余</td><td><strong>${b.yearsLeft} 年（至 ${esc(p.contract)}）</strong></td></tr>
              <tr><td class="muted">违约金条款参考</td><td><strong>${p.releaseClause ? A.formatEuro(p.releaseClause) : '无公开违约金'}</strong></td><td class="muted">转会谈判难度</td><td><strong>${esc(b.difficulty)}</strong></td></tr>
              <tr><td class="muted">${years} 年累计薪资支出</td><td><strong>${A.formatEuro(b.totalContractWagesM)}</strong></td><td class="muted">峰值预期身价 (${b.peakYear}年)</td><td style="color:var(--emerald);font-weight:800">${A.formatEuro(b.peakValueM)}</td></tr>
              <tr><td class="muted">预计峰值转售净盈余</td><td style="font-weight:800;color:${b.netResaleProfitM >= 0 ? 'var(--emerald)' : 'var(--rose)'}">${b.netResaleProfitM >= 0 ? '+' : ''}${A.formatEuro(b.netResaleProfitM)}</td><td class="muted">资本回报率 (ROI)</td><td style="font-weight:800;color:var(--gold)">${b.roiPct >= 0 ? '+' : ''}${b.roiPct}%</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    document.getElementById('player-modal-body').innerHTML = `
      <div class="dossier-hero" style="background:linear-gradient(125deg, color-mix(in srgb, ${esc(p.clubColor)} 24%, var(--bg-card)), var(--bg-sidebar))">
        <div class="dossier-hero-top">
          <div class="dossier-identity">
            <div class="dossier-avatar" style="background:linear-gradient(145deg, ${esc(p.clubColor)}, #090e16)">
              <span>${esc(p.number || '—')}</span>
              <span style="font-size:10px;opacity:0.9">${esc(p.pos)}</span>
            </div>
            <div>
              <h2 class="dossier-name" id="modal-player-title">
                ${natBadge(p)}
                <span>${esc(p.name)}</span>
                <span class="tier-badge" style="color:${tier.color};background:${tier.bg};border-color:${tier.border}">${esc(tier.label)}</span>
                ${p.isLive ? `<span class="live-pill"><span class="live-dot"></span>LIVE · ${esc((p.syncedAt || '').slice(5, 16))}</span>` : ''}
                ${ui.liveSyncingPlayerId === p.id ? `<span class="live-syncing-pill">🔄 正在实时同步最新资料...</span>` : ''}
              </h2>
              <div class="dossier-sub">
                ${esc(p.en)} · <strong>${esc(p.club)}</strong> (${esc(p.league)} · ${esc(p.continent)})
                ${p.previousClub ? `<span class="mini-tag roi-gold" style="margin-left:6px">🔄 实况转会变动：原 ${esc(p.previousClub)}</span>` : ''}
              </div>
              <div class="dossier-bio-pills">
                <span class="bio-pill">年龄：<strong>${p.age}岁</strong> (${esc(p.dob)})</span>
                <span class="bio-pill">位置：<strong>${esc(p.pos)}</strong>${p.secPos && p.secPos.length ? ' / ' + esc(p.secPos.join('/')) : ''}</span>
                <span class="bio-pill">身高：${p.height}cm · ${esc(p.foot)}</span>
                <span class="bio-pill">合同至：${esc(p.contract)}</span>
                <span class="bio-pill">参考身价：<strong style="color:var(--gold)">${A.formatEuro(p.marketValue)}</strong></span>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button class="btn btn-outline btn-sm" id="btn-sync-single-player" data-sync-player="${esc(p.id)}" ${ui.liveSyncingPlayerId === p.id ? 'disabled' : ''}>
              ${ui.liveSyncingPlayerId === p.id ? '同步中...' : '🔄 实时更新'}
            </button>
            <button class="btn ${inList ? 'btn-gold' : 'btn-primary'} btn-sm" data-toggle-shortlist="${esc(p.id)}">
              ${inList ? '★ 已在预算池' : '＋ 加入预算池'}
            </button>
            <button class="btn btn-outline btn-sm" data-compare-add="${esc(p.id)}">加入对比</button>
            <button class="icon-btn" id="btn-close-player-modal" aria-label="关闭">✕</button>
          </div>
        </div>
      </div>

      <div class="dossier-tabs">
        <button class="dossier-tab ${ui.modal.tab === 'overview' ? 'active' : ''}" data-modal-tab="overview">📋 综合数据与雷达</button>
        <button class="dossier-tab ${ui.modal.tab === 'matches' ? 'active' : ''}" data-modal-tab="matches">🏟️ 近期比赛 (${p.recentMatches.length}场)</button>
        <button class="dossier-tab ${ui.modal.tab === 'potential' ? 'active' : ''}" data-modal-tab="potential">📈 潜力评估与5年预测</button>
        <button class="dossier-tab ${ui.modal.tab === 'budget' ? 'active' : ''}" data-modal-tab="budget">💰 转会预算与ROI测算</button>
      </div>

      <div class="dossier-body">${tabBody}</div>
    `;
  }

  /* ==================== 视图 6：实时数据中心 ==================== */
  function renderLiveCenterView(allPlayers) {
    const lc = ui.liveCenter;
    const syncedCount = L.getSyncedCount();
    const lastSync = L.getLatestSyncTime();
    const ls = appState.liveSettings || { autoRefreshMin: 30, autoSyncOnOpen: true };
    const running = L.isBatchRunning();
    const prog = lc.progress;
    const progPct = prog && prog.total ? Math.round((prog.index / prog.total) * 100) : 0;

    return `
      <div class="view-header">
        <div>
          <h1 class="view-title">🌐 全球实时足球数据更新中心</h1>
          <p class="view-subtitle">直连 ESPN 全球公开足球实况接口（免 API Key），实时同步球员最新所属球队、球衣号、2026/27 赛季数据、近期真实比赛、新闻动态，并支持在线拉取全球 15 大联赛任意 U25 球员</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="live-pill"><span class="live-dot"></span>${ui.liveAvailable ? '实时引擎在线' : '离线模式（请通过批处理启动）'}</span>
        </div>
      </div>

      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">实时数据源引擎</div>
          <div class="kpi-value emerald">${ui.liveAvailable ? 'ESPN Live' : '未连接'}</div>
          <div class="kpi-sub">覆盖全球 15 大联赛官方阵容与赛况</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">已实况同步球员</div>
          <div class="kpi-value cyan">${syncedCount} <span style="font-size:13px;color:var(--text-muted)">/ ${allPlayers.length}人</span></div>
          <div class="kpi-sub">${lastSync ? `最近同步：${esc(lastSync)}` : '点击下方按钮立即拉取最新数据'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">自动定时刷新策略</div>
          <div class="kpi-value" style="font-size:16px;margin-top:8px">
            <select id="live-auto-interval" style="width:100%">
              <option value="0" ${Number(ls.autoRefreshMin) === 0 ? 'selected' : ''}>关闭后台定时刷新</option>
              <option value="15" ${Number(ls.autoRefreshMin) === 15 ? 'selected' : ''}>每 15 分钟自动刷新预算池</option>
              <option value="30" ${Number(ls.autoRefreshMin) === 30 ? 'selected' : ''}>每 30 分钟自动刷新预算池</option>
              <option value="60" ${Number(ls.autoRefreshMin) === 60 ? 'selected' : ''}>每 60 分钟自动刷新预算池</option>
            </select>
          </div>
          <div class="kpi-sub">自动同步结果将持久化至本地磁盘</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">打开球员档案自动刷新</div>
          <div class="kpi-value" style="font-size:15px;margin-top:10px">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" id="live-auto-open" ${ls.autoSyncOnOpen ? 'checked' : ''} />
              <span>${ls.autoSyncOnOpen ? '已开启（超过30分钟自动更新）' : '已关闭（仅手动点击刷新）'}</span>
            </label>
          </div>
          <div class="kpi-sub">点击任意球员即自动拉取最新比赛与新闻</div>
        </div>
      </section>

      <section class="panel-card" style="margin-bottom:18px">
        <h3 class="panel-title">
          <span>⚡ 批量实时同步当前数据库球员</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary btn-sm" id="btn-sync-priority" ${running || !ui.liveAvailable ? 'disabled' : ''}>🚀 同步预算池 & S+ 焦点球员</button>
            <button class="btn btn-outline btn-sm" id="btn-sync-filtered" ${running || !ui.liveAvailable ? 'disabled' : ''}>🔍 同步当前筛选列表</button>
            <button class="btn btn-ghost btn-sm" id="btn-sync-all" ${running || !ui.liveAvailable ? 'disabled' : ''}>🌍 全量同步全部 (${allPlayers.length}人)</button>
            ${running ? `<button class="btn btn-danger btn-sm" id="btn-sync-cancel">⏹ 停止同步</button>` : ''}
          </div>
        </h3>

        ${prog ? `
          <div style="margin-bottom:10px">
            <div class="progress-head">
              <span>${prog.done ? (prog.aborted ? '已手动中止同步' : '✅ 批量实时同步完成') : `🔄 正在同步 (${prog.index}/${prog.total})：${esc(prog.current ? prog.current.name : '')}`}</span>
              <span>成功 <strong style="color:var(--emerald)">${prog.success}</strong> · 未匹配 <strong style="color:var(--rose)">${prog.failed}</strong> (${progPct}%)</span>
            </div>
            <div class="progress-track"><div class="progress-fill ok" style="width:${progPct}%"></div></div>
          </div>
        ` : `<p class="muted" style="margin:0;font-size:12.5px">每次同步将实时核对球员最新俱乐部、球衣号、本赛季出场/进球/助攻、最近 5 场真实赛况及最新新闻动态，并自动缓存到 data/live-cache.json。</p>`}

        ${lc.logs.length ? `
          <div class="sync-log-list">
            ${lc.logs.slice(0, 20).map(item => `
              <div class="sync-log-item ${item.ok ? '' : 'fail'}">
                <div>
                  <strong>${item.ok ? '✅' : '⚠️'} <span style="cursor:pointer;text-decoration:underline" data-open-player="${esc(item.playerId)}">${esc(item.name)}</span></strong>
                  <span class="muted" style="margin-left:8px">${esc(item.summary)}</span>
                </div>
                <span class="muted" style="font-size:11px;white-space:nowrap">${esc(item.time)}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>

      <div class="live-grid-2">
        <!-- 左侧：全球任意球员在线检索导入 -->
        <section class="panel-card">
          <h3 class="panel-title"><span>🔎 全球在线搜索并导入任意 U25 球员</span></h3>
          <p class="muted" style="margin:0 0 10px;font-size:12.5px">输入任意全球球员英文名（如 <code>Rico Lewis</code>、<code>Malo Gusto</code>、<code>Saka</code>、<code>Endrick</code>），实时联网检索并校验严格 &lt;25 岁后一键导入本软件。</p>
          <form id="live-search-form" class="live-search-row">
            <input type="text" id="live-search-input" value="${esc(lc.searchQuery)}" placeholder="输入球员英文名搜索 ESPN 全球库..." required />
            <button type="submit" class="btn btn-primary btn-sm" ${lc.searchLoading || !ui.liveAvailable ? 'disabled' : ''}>${lc.searchLoading ? '检索中...' : '实时搜索'}</button>
          </form>
          ${lc.searchResults ? (
            lc.searchResults.length ? `
              <div class="live-result-list">
                ${lc.searchResults.map((it, idx) => {
                  const exists = allPlayers.some(p => String(p.espnId) === String(it.espnId) || (p.en && p.en.toLowerCase() === String(it.displayName || '').toLowerCase()));
                  return `
                    <div class="live-result-row">
                      <div>
                        <strong>${esc(it.displayName)}</strong>
                        <span class="mini-tag ${it.isU25 ? 'age' : ''}" style="margin-left:6px">${it.age != null ? it.age + '岁' : '年龄未知'}</span>
                        <div class="muted" style="font-size:12px">${esc(it.club)} · ${esc(it.league)} · ${esc(it.citizenship)} · ${esc(it.posAbbr)}</div>
                      </div>
                      ${!it.isU25
                        ? `<span class="mini-tag" style="color:var(--rose)">已满25岁</span>`
                        : (exists
                            ? `<span class="mini-tag roi-emerald">已在库中</span>`
                            : `<button class="btn btn-primary btn-xs" data-import-search-idx="${idx}">＋ 实时导入</button>`)}
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `<div class="muted" style="font-size:12.5px;padding:12px 0">未搜索到匹配球员，请尝试输入球员英文全名或姓氏。</div>`
          ) : ''}
        </section>

        <!-- 右侧：15大联赛按球队实时拉取 U25 全阵容 -->
        <section class="panel-card">
          <h3 class="panel-title"><span>🛡️ 按全球 15 大联赛 · 球队实时拉取 U25 全阵容</span></h3>
          <p class="muted" style="margin:0 0 10px;font-size:12.5px">直接拉取全球各大联赛任意球队当前 2026/27 官方注册名单中的全部 25 岁以下球员，实现球队阵容级实时扩充。</p>
          <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
            <select id="live-league-select" style="flex:1;min-width:150px">
              ${L.GLOBAL_LEAGUES.map(lg => `<option value="${lg.slug}" ${lc.leagueSlug === lg.slug ? 'selected' : ''}>${esc(lg.name)} · ${esc(lg.continent)}</option>`).join('')}
            </select>
            <button class="btn btn-outline btn-sm" id="btn-load-league-teams" ${lc.teamsLoading || !ui.liveAvailable ? 'disabled' : ''}>${lc.teamsLoading ? '加载球队...' : '拉取联赛球队'}</button>
          </div>

          ${lc.teams.length ? `
            <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
              <select id="live-team-select" style="flex:1;min-width:160px">
                ${lc.teams.map(t => `<option value="${esc(t.id)}" ${lc.selectedTeamId === t.id ? 'selected' : ''}>${esc(t.name)} (${esc(t.en)})</option>`).join('')}
              </select>
              <button class="btn btn-primary btn-sm" id="btn-load-team-u25" ${lc.rosterLoading ? 'disabled' : ''}>${lc.rosterLoading ? '拉取名单...' : '拉取该队 U25 阵容'}</button>
            </div>
          ` : ''}

          ${lc.teamRoster ? `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12.5px">
              <span><strong>${esc(lc.teamRoster.team.name)}</strong> 一线队共 ${lc.teamRoster.totalSquad} 人，其中 U25 共 <strong style="color:var(--emerald)">${lc.teamRoster.u25Count} 人</strong></span>
              ${lc.teamRoster.players.length ? `<button class="btn btn-gold btn-xs" id="btn-import-all-team-u25">⚡ 一键全部导入入库</button>` : ''}
            </div>
            <div class="live-result-list">
              ${lc.teamRoster.players.map((pl, idx) => {
                const exists = allPlayers.some(p => String(p.espnId) === String(pl.espnId) || (p.en && p.en.toLowerCase() === String(pl.displayName || '').toLowerCase()));
                return `
                  <div class="live-result-row">
                    <div>
                      <strong>#${esc(pl.jersey)} ${esc(pl.displayName)}</strong>
                      <span class="mini-tag age" style="margin-left:6px">${pl.age}岁</span>
                      <div class="muted" style="font-size:11.5px">${esc(pl.posAbbr)} · ${esc(pl.citizenship)} · 出场${pl.apps} 进${pl.goals} 助${pl.assists}</div>
                    </div>
                    ${exists
                      ? `<span class="mini-tag roi-emerald">已在库中</span>`
                      : `<button class="btn btn-outline btn-xs" data-import-roster-idx="${idx}">＋ 导入</button>`}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </section>
      </div>
    `;
  }

  /* ==================== 主渲染调度 ==================== */
  function render() {
    const allPlayers = getAllPlayers();
    updateSidebarBadges(allPlayers);

    document.querySelectorAll('.nav-item, .mb-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === ui.view);
    });

    const mount = document.getElementById('main-content');
    if (ui.view === 'players') mount.innerHTML = renderPlayersView(allPlayers);
    else if (ui.view === 'clubs') mount.innerHTML = renderClubsView(allPlayers);
    else if (ui.view === 'ages') mount.innerHTML = renderAgesView(allPlayers);
    else if (ui.view === 'compare') mount.innerHTML = renderCompareView(allPlayers);
    else if (ui.view === 'budget') mount.innerHTML = renderBudgetView(allPlayers);
    else if (ui.view === 'live') mount.innerHTML = renderLiveCenterView(allPlayers);

    if (ui.modal.playerId) renderPlayerModal();
  }

  /* ==================== 事件委托绑定 ==================== */
  function toggleShortlist(id) {
    const p = getPlayerById(id);
    const idx = appState.shortlist.indexOf(id);
    if (idx >= 0) {
      appState.shortlist.splice(idx, 1);
      showToast(`已将 ${p ? p.name : '球员'} 移出潜力预算池`);
    } else {
      appState.shortlist.push(id);
      showToast(`已将 ${p ? p.name : '球员'} 加入潜力预算池`);
    }
    saveAppState();
    render();
  }

  function addToCompare(id) {
    const p = getPlayerById(id);
    if (ui.compare.p1 !== id) {
      ui.compare.p2 = ui.compare.p1;
      ui.compare.p1 = id;
    }
    closePlayerModal();
    ui.view = 'compare';
    showToast(`已将 ${p ? p.name : '球员'} 载入双人对比台`);
    render();
  }

  function resetAllFilters() {
    ui.search = '';
    ui.filters = {
      club: 'ALL', ageBracket: 'ALL', minAge: 16, maxAge: 24,
      continent: 'ALL', league: 'ALL', posGroup: 'ALL', tier: 'ALL',
      budgetBand: 'ALL', sortBy: 'pa'
    };
    ui.ageView.exactAge = null;
    ui.ageView.bracket = 'ALL';
    ui.clubView.continent = 'ALL';
    ui.clubView.league = 'ALL';
    const inp = document.getElementById('global-search');
    if (inp) inp.value = '';
    document.getElementById('btn-clear-search').hidden = true;
    render();
  }

  function applyPreset(preset) {
    resetAllFilters();
    ui.view = 'players';
    if (preset === 'splus') { ui.filters.tier = 'S+'; ui.filters.sortBy = 'pa'; }
    else if (preset === 'u18') { ui.filters.ageBracket = 'U18'; ui.filters.sortBy = 'pa'; }
    else if (preset === 'value') { ui.filters.budgetBand = 'under20'; ui.filters.sortBy = 'roiDesc'; }
    else if (preset === 'hot') { ui.filters.sortBy = 'formDesc'; }
    else if (preset === 'china') {
      ui.search = '中国';
      const inp = document.getElementById('global-search');
      if (inp) inp.value = '中国';
      document.getElementById('btn-clear-search').hidden = false;
    }
    document.getElementById('sidebar').classList.remove('open');
    render();
  }

  function bindGlobalEvents() {
    function setMobileDrawer(open) {
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('sidebar-backdrop');
      if (sb) sb.classList.toggle('open', open);
      if (bd) bd.hidden = !open;
    }

    // 侧边栏导航 & 手机底部导航
    document.querySelectorAll('.nav-item, .mb-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.view = btn.dataset.view;
        setMobileDrawer(false);
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (ui.view === 'live' && ui.liveAvailable && !ui.liveCenter.teams.length) {
          loadLiveLeagueTeams(ui.liveCenter.leagueSlug);
        }
      });
    });

    document.querySelectorAll('.shortcut-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setMobileDrawer(false);
        applyPreset(btn.dataset.preset);
      });
    });

    const backdrop = document.getElementById('sidebar-backdrop');
    if (backdrop) backdrop.addEventListener('click', () => setMobileDrawer(false));

    // 安卓原生返回键处理钩子（由 MainActivity.kt 调用）
    global.__pitchPulseHandleBack = function () {
      const pModal = document.getElementById('player-modal');
      if (pModal && !pModal.hidden) { closePlayerModal(); return true; }
      const addM = document.getElementById('add-modal');
      if (addM && !addM.hidden) { addM.hidden = true; return true; }
      const sb = document.getElementById('sidebar');
      if (sb && sb.classList.contains('open')) { setMobileDrawer(false); return true; }
      if (ui.view !== 'players') {
        ui.view = 'players';
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
        return true;
      }
      return false;
    };

    // 搜索框
    const searchInput = document.getElementById('global-search');
    const clearBtn = document.getElementById('btn-clear-search');
    searchInput.addEventListener('input', e => {
      ui.search = e.target.value;
      clearBtn.hidden = !ui.search;
      render();
    });
    clearBtn.addEventListener('click', () => {
      ui.search = '';
      searchInput.value = '';
      clearBtn.hidden = true;
      render();
    });

    // 快捷键 "/" 聚焦搜索 & Esc 关闭弹窗
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape') {
        closePlayerModal();
        document.getElementById('add-modal').hidden = true;
      }
    });

    // 移动端菜单 & 顶部实时更新 & 重置 & 主题切换
    document.getElementById('btn-mobile-menu').addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      const next = !sb.classList.contains('open');
      sb.classList.toggle('open', next);
      const bd = document.getElementById('sidebar-backdrop');
      if (bd) bd.hidden = !next;
    });
    document.getElementById('btn-topbar-live-sync').addEventListener('click', () => {
      ui.view = 'live';
      render();
      if (ui.liveAvailable && !ui.liveCenter.teams.length) {
        loadLiveLeagueTeams(ui.liveCenter.leagueSlug);
      }
    });
    document.getElementById('btn-reset-filters').addEventListener('click', () => {
      resetAllFilters();
      showToast('已重置全部筛选条件');
    });
    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
      const next = appState.theme === 'dark' ? 'light' : 'dark';
      appState.theme = next;
      applyTheme(next);
      saveAppState();
    });

    // 导出 / 备份 / 导入
    document.getElementById('btn-export-csv').addEventListener('click', () => {
      const list = filterPlayers(getAllPlayers());
      S.exportCSV(list, appState.budgetConfig);
      showToast(`已导出 ${list.length} 名 U25 球员 CSV 表格`);
    });
    document.getElementById('btn-export-json').addEventListener('click', () => {
      S.exportJSON(getAllPlayers(), appState);
      showToast('已导出 JSON 备份文件');
    });
    document.getElementById('btn-import-json').addEventListener('click', () => {
      document.getElementById('file-import-json').click();
    });
    document.getElementById('file-import-json').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (Array.isArray(data.customPlayers)) appState.customPlayers = data.customPlayers;
          if (data.extraMatches && typeof data.extraMatches === 'object') appState.extraMatches = data.extraMatches;
          if (data.scoutNotes && typeof data.scoutNotes === 'object') appState.scoutNotes = data.scoutNotes;
          if (Array.isArray(data.shortlist)) appState.shortlist = data.shortlist;
          if (data.budgetConfig) appState.budgetConfig = Object.assign(appState.budgetConfig, data.budgetConfig);
          saveAppState();
          render();
          showToast('备份导入成功！');
        } catch (err) {
          showToast('导入失败：JSON 文件格式不正确');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // 录入新球员 Modal
    const addModal = document.getElementById('add-modal');
    const addForm = document.getElementById('add-player-form');
    const addErr = document.getElementById('add-form-error');
    document.getElementById('btn-open-add').addEventListener('click', () => {
      addErr.hidden = true;
      addModal.hidden = false;
    });
    document.getElementById('btn-close-add').addEventListener('click', () => { addModal.hidden = true; });
    document.getElementById('btn-cancel-add').addEventListener('click', () => { addModal.hidden = true; });
    addModal.addEventListener('click', e => { if (e.target === addModal) addModal.hidden = true; });

    addForm.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(addForm);
      const dob = String(fd.get('dob') || '');
      const dobDate = new Date(dob);
      const refDate = new Date(A.REF_DATE_STR);
      let realAge = refDate.getFullYear() - dobDate.getFullYear();
      const mDiff = refDate.getMonth() - dobDate.getMonth();
      if (mDiff < 0 || (mDiff === 0 && refDate.getDate() < dobDate.getDate())) realAge--;

      if (isNaN(realAge) || realAge >= 25 || realAge < 14) {
        addErr.textContent = `出生日期校验未通过：计算年龄为 ${realAge} 岁，本系统仅收录严格 25 岁以下（14–24岁）球员。`;
        addErr.hidden = false;
        return;
      }

      const ca = Math.min(95, Math.max(50, Number(fd.get('ca')) || 74));
      const pa = Math.min(99, Math.max(ca, Number(fd.get('pa')) || 86));
      const gaParts = String(fd.get('ga') || '5,4').split(/[,，/\s]+/).map(n => parseInt(n, 10) || 0);
      const clubName = String(fd.get('club')).trim();
      const clubMeta = DB.clubs[clubName] || { en: clubName, color: '#10b981', accent: '#06b6d4', tier: '潜力舞台' };
      const posGroup = String(fd.get('posGroup'));
      const tier = pa >= 94 ? 'S+' : (pa >= 89 ? 'S' : (pa >= 85 ? 'A+' : 'A'));

      const newPlayer = {
        id: 'custom-' + Date.now(),
        name: String(fd.get('name')).trim(),
        en: String(fd.get('en')).trim(),
        club: clubName,
        clubEn: clubMeta.en,
        league: String(fd.get('league')).trim(),
        continent: String(fd.get('continent')),
        clubColor: clubMeta.color,
        clubAccent: clubMeta.accent,
        clubTier: clubMeta.tier,
        nat: String(fd.get('nat')).trim(),
        flag: '⚽',
        dob,
        pos: String(fd.get('pos') || 'AM').trim().toUpperCase(),
        posGroup,
        secPos: [],
        height: 180,
        foot: String(fd.get('foot') || '右脚'),
        number: Math.floor(10 + Math.random() * 35),
        contract: String(fd.get('contract') || '2029'),
        ca,
        pa,
        tier,
        marketValue: Math.max(0.5, Number(fd.get('marketValue')) || 10),
        releaseClause: null,
        weeklyWageK: Math.max(2, Number(fd.get('weeklyWageK')) || 20),
        stats: {
          apps: 18, mins: 1380, goals: gaParts[0] || 0, assists: gaParts[1] || 0,
          xg: Number(((gaParts[0] || 0) * 0.85).toFixed(1)),
          xa: Number(((gaParts[1] || 0) * 0.85).toFixed(1)),
          passAcc: 83.5, keyPass90: 1.9, dribbles90: 2.8, defAct90: posGroup === 'DEF' ? 5.6 : 2.3,
          avgRating: Number((6.9 + (ca - 65) * 0.035).toFixed(2))
        },
        attrs: {
          pac: Math.min(95, ca + 7),
          sho: Math.min(95, posGroup === 'DEF' ? ca - 12 : ca + 2),
          pas: Math.min(95, ca + 3),
          dri: Math.min(95, ca + 5),
          def: Math.min(95, posGroup === 'DEF' ? ca + 6 : ca - 20),
          phy: Math.min(95, ca)
        },
        archetype: '球探自定义追踪新星',
        strengths: ['高成长潜力', '积极跑动', '战术可塑性强'],
        weaknesses: ['高水平大赛历练'],
        injuryRisk: '低',
        adaptRisk: '中',
        scoutNote: String(fd.get('scoutNote') || '').trim() || '由球探团队手动录入的全球 U25 重点追踪标的。',
        recentMatches: [
          { date: '2026-12-21', comp: String(fd.get('league')).trim(), opp: '联赛强敌', ha: '主', score: '2-1', res: 'W', min: 85, g: 1, a: 0, rating: 7.9, note: '录入基准战：攻防两端表现亮眼' },
          { date: '2026-12-14', comp: String(fd.get('league')).trim(), opp: '客场对手', ha: '客', score: '1-1', res: 'D', min: 78, g: 0, a: 1, rating: 7.5, note: '送出关键助攻，跑动积极' },
          { date: '2026-12-07', comp: String(fd.get('league')).trim(), opp: '传统劲旅', ha: '主', score: '3-0', res: 'W', min: 90, g: 1, a: 0, rating: 8.1, note: '全场发挥稳健，潜力尽显' }
        ]
      };

      appState.customPlayers.unshift(newPlayer);
      saveAppState();
      addModal.hidden = true;
      addForm.reset();
      ui.view = 'players';
      render();
      openPlayerModal(newPlayer.id, 'potential');
      showToast(`已录入 ${newPlayer.name} (${realAge}岁) 并生成潜力预算模型！`);
    });

    // 球员详情 Modal 事件委托
    const pModal = document.getElementById('player-modal');
    pModal.addEventListener('click', e => {
      if (e.target === pModal || e.target.closest('#btn-close-player-modal')) {
        closePlayerModal();
        return;
      }
      const tabBtn = e.target.closest('[data-modal-tab]');
      if (tabBtn) {
        ui.modal.tab = tabBtn.dataset.modalTab;
        renderPlayerModal();
        return;
      }
      const trajBtn = e.target.closest('[data-modal-traj]');
      if (trajBtn) {
        ui.modal.trajMode = trajBtn.dataset.modalTraj;
        renderPlayerModal();
        return;
      }
      const stanceBtn = e.target.closest('[data-modal-stance]');
      if (stanceBtn) {
        ui.modal.stance = stanceBtn.dataset.modalStance;
        renderPlayerModal();
        return;
      }
      const slBtn = e.target.closest('[data-toggle-shortlist]');
      if (slBtn) {
        e.stopPropagation();
        toggleShortlist(slBtn.dataset.toggleShortlist);
        return;
      }
      const cmpBtn = e.target.closest('[data-compare-add]');
      if (cmpBtn) {
        e.stopPropagation();
        addToCompare(cmpBtn.dataset.compareAdd);
        return;
      }
      if (e.target.closest('#btn-sync-single-player')) {
        const pid = e.target.closest('#btn-sync-single-player').dataset.syncPlayer;
        const p = getPlayerById(pid);
        if (p) triggerSinglePlayerSync(p, false);
        return;
      }
      if (e.target.closest('#btn-save-note')) {
        const txt = document.getElementById('input-scout-note').value;
        appState.scoutNotes[ui.modal.playerId] = txt;
        saveAppState();
        showToast('私人球探笔记已保存');
      }
    });

    pModal.addEventListener('change', e => {
      if (e.target.id === 'modal-contract-years') {
        ui.modal.contractYears = Number(e.target.value);
        renderPlayerModal();
      }
    });

    pModal.addEventListener('submit', e => {
      if (e.target.id === 'add-match-form') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const matchObj = {
          date: String(fd.get('date')),
          comp: String(fd.get('comp')).trim(),
          opp: String(fd.get('opp')).trim(),
          ha: '主',
          score: String(fd.get('score')).trim(),
          res: String(fd.get('res')),
          min: 90,
          g: Number(fd.get('g')) || 0,
          a: Number(fd.get('a')) || 0,
          rating: Number(fd.get('rating')) || 7.5,
          note: String(fd.get('note') || '').trim() || '球探手动追加的近期比赛表现'
        };
        const pid = ui.modal.playerId;
        if (!appState.extraMatches[pid]) appState.extraMatches[pid] = [];
        appState.extraMatches[pid].unshift(matchObj);
        saveAppState();
        render();
        showToast(`已追加对阵 ${matchObj.opp} 的最新比赛记录`);
      }
    });

    // 主内容区事件委托
    const main = document.getElementById('main-content');
    main.addEventListener('click', e => {
      // 优先拦截操作按钮，防止触发卡片打开
      const slBtn = e.target.closest('[data-toggle-shortlist]');
      if (slBtn) { e.stopPropagation(); toggleShortlist(slBtn.dataset.toggleShortlist); return; }

      const cmpBtn = e.target.closest('[data-compare-add]');
      if (cmpBtn) { e.stopPropagation(); addToCompare(cmpBtn.dataset.compareAdd); return; }

      const modeBtn = e.target.closest('[data-list-mode]');
      if (modeBtn) { ui.listMode = modeBtn.dataset.listMode; render(); return; }

      const agePill = e.target.closest('[data-filter-age]');
      if (agePill) {
        ui.filters.ageBracket = agePill.dataset.filterAge;
        ui.filters.minAge = 16; ui.filters.maxAge = 24;
        render();
        return;
      }

      const posPill = e.target.closest('[data-filter-pos]');
      if (posPill) { ui.filters.posGroup = posPill.dataset.filterPos; render(); return; }

      if (e.target.closest('#btn-empty-reset')) { resetAllFilters(); return; }

      // 球队视图交互
      const ctBtn = e.target.closest('[data-club-continent]');
      if (ctBtn) { ui.clubView.continent = ctBtn.dataset.clubContinent; render(); return; }

      const jumpBtn = e.target.closest('[data-jump-club-filter]');
      if (jumpBtn) {
        resetAllFilters();
        ui.filters.club = jumpBtn.dataset.jumpClubFilter;
        ui.view = 'players';
        render();
        return;
      }
      if (e.target.closest('#btn-close-club-panel')) { ui.clubView.selectedClub = null; render(); return; }

      const clubCard = e.target.closest('[data-select-club]');
      if (clubCard) {
        const cName = clubCard.dataset.selectClub;
        ui.clubView.selectedClub = (ui.clubView.selectedClub === cName) ? null : cName;
        render();
        if (ui.clubView.selectedClub) window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // 年龄视图交互
      const exactAgeEl = e.target.closest('[data-exact-age]');
      if (exactAgeEl) {
        const a = Number(exactAgeEl.dataset.exactAge);
        ui.ageView.exactAge = (ui.ageView.exactAge === a) ? null : a;
        ui.ageView.bracket = 'ALL';
        render();
        return;
      }
      const tierCard = e.target.closest('[data-age-tier]');
      if (tierCard) {
        const k = tierCard.dataset.ageTier;
        ui.ageView.bracket = (ui.ageView.bracket === k) ? 'ALL' : k;
        ui.ageView.exactAge = null;
        render();
        return;
      }
      if (e.target.closest('#btn-clear-age-filter')) {
        ui.ageView.exactAge = null;
        ui.ageView.bracket = 'ALL';
        render();
        return;
      }

      // 对比视图交互
      const presetBtn = e.target.closest('[data-compare-preset]');
      if (presetBtn) {
        const [a, b] = presetBtn.dataset.comparePreset.split('|');
        ui.compare.p1 = a; ui.compare.p2 = b;
        render();
        return;
      }
      const cmpChartBtn = e.target.closest('[data-cmp-chart]');
      if (cmpChartBtn) { ui.compare.chartMode = cmpChartBtn.dataset.cmpChart; render(); return; }

      // 预算视图操作
      if (e.target.closest('#btn-export-shortlist-csv')) {
        const targets = appState.shortlist.map(id => getPlayerById(id)).filter(Boolean);
        S.exportCSV(targets, appState.budgetConfig);
        showToast(`已导出预算池 ${targets.length} 名目标球员 CSV`);
        return;
      }
      if (e.target.closest('#btn-clear-shortlist')) {
        appState.shortlist = [];
        saveAppState();
        render();
        showToast('已清空潜力预算池');
        return;
      }

      // 实时数据中心按钮事件
      if (e.target.closest('#btn-sync-priority')) {
        const all = getAllPlayers();
        const priority = all.filter(p => appState.shortlist.includes(p.id) || p.tier === 'S+');
        runBatchSync(priority, '预算池与 S+ 焦点球员');
        return;
      }
      if (e.target.closest('#btn-sync-filtered')) {
        const list = filterPlayers(getAllPlayers());
        runBatchSync(list, '当前筛选列表');
        return;
      }
      if (e.target.closest('#btn-sync-all')) {
        runBatchSync(getAllPlayers(), '全部 U25 球员');
        return;
      }
      if (e.target.closest('#btn-sync-cancel')) {
        L.cancelBatch();
        showToast('正在中止批量同步...');
        return;
      }
      if (e.target.closest('#btn-load-league-teams')) {
        loadLiveLeagueTeams(ui.liveCenter.leagueSlug);
        return;
      }
      if (e.target.closest('#btn-load-team-u25')) {
        if (ui.liveCenter.selectedTeamId) {
          loadLiveTeamRoster(ui.liveCenter.leagueSlug, ui.liveCenter.selectedTeamId);
        }
        return;
      }
      if (e.target.closest('#btn-import-all-team-u25')) {
        const roster = ui.liveCenter.teamRoster;
        if (roster && roster.players) {
          let added = 0;
          roster.players.forEach(pl => { if (importLivePlayer(pl)) added++; });
          showToast(added ? `⚡ 成功导入 ${roster.team.name} ${added} 名 U25 新星！` : '该队 U25 球员均已在库中');
        }
        return;
      }
      const impSearch = e.target.closest('[data-import-search-idx]');
      if (impSearch) {
        const idx = Number(impSearch.dataset.importSearchIdx);
        const item = ui.liveCenter.searchResults && ui.liveCenter.searchResults[idx];
        if (item) {
          const created = importLivePlayer(item);
          if (created) {
            showToast(`已导入 ${created.name}，正在拉取最新赛季与赛况...`);
            triggerSinglePlayerSync(created, false);
          }
        }
        return;
      }
      const impRoster = e.target.closest('[data-import-roster-idx]');
      if (impRoster) {
        const idx = Number(impRoster.dataset.importRosterIdx);
        const item = ui.liveCenter.teamRoster && ui.liveCenter.teamRoster.players[idx];
        if (item) {
          const created = importLivePlayer(item);
          if (created) {
            showToast(`已导入 ${created.name}，正在拉取详细比赛数据...`);
            triggerSinglePlayerSync(created, true);
          }
        }
        return;
      }

      // 打开球员详情报告
      const openEl = e.target.closest('[data-open-player]');
      if (openEl) {
        openPlayerModal(openEl.dataset.openPlayer);
      }
    });

    main.addEventListener('change', e => {
      const id = e.target.id;
      const val = e.target.value;
      if (id === 'f-club') { ui.filters.club = val; render(); }
      else if (id === 'f-continent') { ui.filters.continent = val; render(); }
      else if (id === 'f-league') { ui.filters.league = val; render(); }
      else if (id === 'f-tier') { ui.filters.tier = val; render(); }
      else if (id === 'f-budget') { ui.filters.budgetBand = val; render(); }
      else if (id === 'f-sort') { ui.filters.sortBy = val; render(); }
      else if (id === 'f-min-age') {
        ui.filters.minAge = Number(val);
        if (ui.filters.minAge > ui.filters.maxAge) ui.filters.maxAge = ui.filters.minAge;
        ui.filters.ageBracket = 'ALL';
        render();
      }
      else if (id === 'f-max-age') {
        ui.filters.maxAge = Number(val);
        if (ui.filters.maxAge < ui.filters.minAge) ui.filters.minAge = ui.filters.maxAge;
        ui.filters.ageBracket = 'ALL';
        render();
      }
      else if (id === 'cv-league') { ui.clubView.league = val; render(); }
      else if (id === 'cv-sort') { ui.clubView.sortBy = val; render(); }
      else if (id === 'av-sort') { ui.ageView.sortBy = val; render(); }
      else if (id === 'cmp-p1') { ui.compare.p1 = val; render(); }
      else if (id === 'cmp-p2') { ui.compare.p2 = val; render(); }
      else if (id === 'cfg-stance') { appState.budgetConfig.stance = val; saveAppState(); render(); }
      else if (id === 'cfg-years') { appState.budgetConfig.contractYears = Number(val); saveAppState(); render(); }
      else if (id === 'cfg-transfer-cap') {
        appState.budgetConfig.transferCapM = Number(val);
        saveAppState();
        render();
      }
      else if (id === 'cfg-wage-cap') {
        appState.budgetConfig.annualWageCapM = Number(val);
        saveAppState();
        render();
      }
      else if (id === 'live-auto-interval') {
        appState.liveSettings.autoRefreshMin = Number(val);
        saveAppState();
        setupAutoRefreshTimer();
        render();
        showToast(Number(val) > 0 ? `已设定每 ${val} 分钟后台自动同步预算池球员` : '已关闭后台定时刷新');
      }
      else if (id === 'live-auto-open') {
        appState.liveSettings.autoSyncOnOpen = Boolean(e.target.checked);
        saveAppState();
        render();
      }
      else if (id === 'live-league-select') {
        ui.liveCenter.leagueSlug = val;
        loadLiveLeagueTeams(val);
      }
      else if (id === 'live-team-select') {
        ui.liveCenter.selectedTeamId = val;
      }
    });

    main.addEventListener('submit', async e => {
      if (e.target.id === 'live-search-form') {
        e.preventDefault();
        const q = (document.getElementById('live-search-input').value || '').trim();
        if (!q) return;
        ui.liveCenter.searchQuery = q;
        ui.liveCenter.searchLoading = true;
        render();
        try {
          const res = await L.searchGlobalPlayers(q);
          ui.liveCenter.searchResults = (res && res.ok) ? (res.items || []) : [];
        } catch (err) {
          ui.liveCenter.searchResults = [];
          showToast('在线检索失败，请检查网络连接');
        }
        ui.liveCenter.searchLoading = false;
        render();
      }
    });

    main.addEventListener('input', e => {
      if (e.target.id === 'cfg-transfer-cap') {
        appState.budgetConfig.transferCapM = Number(e.target.value);
        const label = e.target.parentElement && e.target.parentElement.querySelector('.range-val');
        if (label) label.textContent = `€${e.target.value}M`;
      } else if (e.target.id === 'cfg-wage-cap') {
        appState.budgetConfig.annualWageCapM = Number(e.target.value);
        const label = e.target.parentElement && e.target.parentElement.querySelector('.range-val');
        if (label) label.textContent = `€${e.target.value}M / 年`;
      }
    });
  }

  async function loadLiveLeagueTeams(leagueSlug) {
    if (!ui.liveAvailable) return;
    ui.liveCenter.teamsLoading = true;
    ui.liveCenter.teamRoster = null;
    render();
    try {
      const res = await L.fetchLeagueTeams(leagueSlug);
      if (res && res.ok && Array.isArray(res.teams)) {
        ui.liveCenter.teams = res.teams;
        ui.liveCenter.selectedTeamId = res.teams[0] ? res.teams[0].id : '';
      } else {
        ui.liveCenter.teams = [];
      }
    } catch (e) {
      ui.liveCenter.teams = [];
      showToast('拉取联赛球队列表失败');
    }
    ui.liveCenter.teamsLoading = false;
    render();
  }

  async function loadLiveTeamRoster(leagueSlug, teamId) {
    if (!ui.liveAvailable) return;
    ui.liveCenter.rosterLoading = true;
    render();
    try {
      const res = await L.fetchTeamU25(leagueSlug, teamId);
      if (res && res.ok) {
        ui.liveCenter.teamRoster = res;
      } else {
        showToast('拉取球队 U25 阵容失败');
      }
    } catch (e) {
      showToast('网络请求异常，请重试');
    }
    ui.liveCenter.rosterLoading = false;
    render();
  }

  function setupAutoRefreshTimer() {
    const mins = (appState.liveSettings && appState.liveSettings.autoRefreshMin) || 0;
    L.configureAutoRefresh(mins, () => {
      const all = getAllPlayers();
      const targets = all.filter(p => appState.shortlist.includes(p.id));
      if (targets.length) {
        runBatchSync(targets, '后台定时预算池');
      }
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#080d13' : '#f1f5f9');
    if (global.AndroidScoutBridge && typeof global.AndroidScoutBridge.setTheme === 'function') {
      try { global.AndroidScoutBridge.setTheme(theme); } catch (e) {}
    }
  }

  async function bootstrap() {
    const [res, liveInfo] = await Promise.all([
      S.initState(),
      L.initLiveCache()
    ]);
    appState = res.state;
    storageMode = res.mode;
    ui.liveAvailable = Boolean(liveInfo && liveInfo.available);
    applyTheme(appState.theme || 'dark');

    const statusEl = document.getElementById('sync-status');
    if (statusEl) {
      if (liveInfo && liveInfo.mode === 'android-direct') {
        statusEl.innerHTML = '<span class="pulse-dot"></span> 手机直连 · 实时引擎在线';
      } else if (ui.liveAvailable && liveInfo && liveInfo.mode === 'server') {
        statusEl.innerHTML = '<span class="pulse-dot"></span> 本地实时足球服务在线';
      } else if (ui.liveAvailable) {
        statusEl.innerHTML = '<span class="pulse-dot"></span> 直连 ESPN 实时引擎在线';
      } else {
        statusEl.innerHTML = '<span class="pulse-dot" style="background:var(--cyan)"></span> 离线存储模式';
      }
    }

    bindGlobalEvents();
    setupAutoRefreshTimer();
    render();
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window);

/**
 * PitchPulse U25 — 混合持久化存储层 (本地 HTTP 服务 JSON + localStorage 离线双保险) + CSV/JSON 导入导出
 */
(function (global) {
  'use strict';

  const LS_KEY = 'pitchpulse_u25_state_v1';
  const isHttp = typeof location !== 'undefined' &&
    /^https?:$/i.test(location.protocol) &&
    !/appassets\.androidplatform\.net/i.test(location.hostname) &&
    !global.AndroidScoutBridge;

  const DEFAULT_STATE = {
    customPlayers: [],
    extraMatches: {},     // { playerId: [matchObj, ...] }
    scoutNotes: {},       // { playerId: "custom note" }
    shortlist: ['estevao-willian', 'wang-yudong', 'nico-paz', 'samu-aghehowa'],
    budgetConfig: {
      transferCapM: 220,
      annualWageCapM: 28,
      stance: 'fair',
      contractYears: 5
    },
    liveSettings: {
      autoRefreshMin: 30,
      autoSyncOnOpen: true
    },
    theme: 'dark'
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return clone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return Object.assign(clone(DEFAULT_STATE), parsed, {
        budgetConfig: Object.assign(clone(DEFAULT_STATE.budgetConfig), parsed.budgetConfig || {}),
        liveSettings: Object.assign(clone(DEFAULT_STATE.liveSettings), parsed.liveSettings || {})
      });
    } catch (e) {
      return clone(DEFAULT_STATE);
    }
  }

  function saveLocal(state) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch (e) {
      // ignore quota errors
    }
  }

  async function initState() {
    const local = loadLocal();
    if (!isHttp) return { state: local, mode: 'offline' };
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object' && Object.keys(data).length > 0) {
          const merged = Object.assign(clone(DEFAULT_STATE), data, {
            budgetConfig: Object.assign(clone(DEFAULT_STATE.budgetConfig), data.budgetConfig || {}),
            liveSettings: Object.assign(clone(DEFAULT_STATE.liveSettings), data.liveSettings || {})
          });
          saveLocal(merged);
          return { state: merged, mode: 'server' };
        }
        // Server has empty state; seed with local state
        await persistState(local);
        return { state: local, mode: 'server' };
      }
    } catch (e) {
      // fallback to localStorage
    }
    return { state: local, mode: 'offline' };
  }

  async function persistState(state) {
    saveLocal(state);
    if (!isHttp) return false;
    try {
      const res = await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(state)
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  function downloadFile(filename, content, mime) {
    // 安卓独立 APK 环境优先调用原生文件保存/分享桥接，避免 WebView Blob 下载失效
    if (global.AndroidScoutBridge && typeof global.AndroidScoutBridge.saveExportFile === 'function') {
      try {
        const res = global.AndroidScoutBridge.saveExportFile(filename, content, mime);
        if (res) return;
      } catch (e) {}
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  function exportCSV(players, budgetConfig) {
    const A = global.ScoutAnalytics;
    const headers = [
      '姓名', '英文名', '年龄', '出生日期', '国籍', '大洲', '联赛', '球队', '位置',
      '当前能力CA', '潜力上限PA', '潜力评级', '参考身价(€M)', '预估转会费(€M)',
      '预估年薪(€M)', '5年总预算(€M)', '峰值预测身价(€M)', '预估ROI(%)',
      '本季出场', '本季进球', '本季助攻', '场均评分', '近5场均分', '合同到期'
    ];
    const rows = players.map(p => {
      const age = A.calcAge(p.dob);
      const form = A.computeFormMetrics(p);
      const b = A.computeBudgetPlan(p, budgetConfig);
      return [
        p.name, p.en, age, p.dob, p.nat, p.continent, p.league, p.club, p.pos,
        p.ca, p.pa, p.tier, p.marketValue, b.estimatedFee,
        b.annualWageM, b.totalBudgetM, b.peakValueM, b.roiPct,
        p.stats.apps, p.stats.goals, p.stats.assists, p.stats.avgRating, form.avg, p.contract
      ].map(v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',');
    });
    const bom = '\uFEFF';
    downloadFile(`PitchPulse_U25_球探数据与潜力预算_${A.REF_DATE_STR}.csv`, bom + headers.join(',') + '\n' + rows.join('\n'), 'text/csv;charset=utf-8;');
  }

  function exportJSON(allPlayers, state) {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'PitchPulse U25 Global Football Scout',
      season: '2026/27',
      customPlayers: state.customPlayers,
      extraMatches: state.extraMatches,
      scoutNotes: state.scoutNotes,
      shortlist: state.shortlist,
      budgetConfig: state.budgetConfig,
      totalPlayers: allPlayers.length
    };
    downloadFile(`PitchPulse_U25_备份_${global.ScoutAnalytics.REF_DATE_STR}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8;');
  }

  global.ScoutStorage = {
    DEFAULT_STATE,
    initState,
    persistState,
    exportCSV,
    exportJSON
  };
})(window);

/**
 * PitchPulse U25 — 潜力评估、转会预算测算与 SVG 数据可视化引擎
 */
(function (global) {
  'use strict';

  function getTodayDateStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const REF_DATE_STR = getTodayDateStr();

  function parseDate(str) {
    const parts = String(str || '2005-01-01').split('-').map(Number);
    return new Date(parts[0] || 2005, (parts[1] || 1) - 1, parts[2] || 1);
  }

  function calcAge(dobStr, refStr) {
    const dob = parseDate(dobStr);
    const ref = refStr ? parseDate(refStr) : new Date();
    let age = ref.getFullYear() - dob.getFullYear();
    const m = ref.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && ref.getDate() < dob.getDate())) age--;
    return Math.max(15, age);
  }

  function getAgeBracket(age) {
    if (age <= 18) return { key: 'U18', label: 'U18 超级神童', range: '16–18岁', color: '#f59e0b' };
    if (age <= 20) return { key: 'U20', label: 'U20 潜力新星', range: '19–20岁', color: '#10b981' };
    if (age <= 22) return { key: 'U22', label: 'U22 崛起主力', range: '21–22岁', color: '#06b6d4' };
    return { key: 'U25', label: 'U25 当打青年', range: '23–24岁', color: '#8b5cf6' };
  }

  function getPositionLabel(posGroup) {
    const map = { GK: '门将', DEF: '后卫', MID: '中场', WNG: '边锋', FWD: '前锋' };
    return map[posGroup] || posGroup;
  }

  function getTierMeta(tier) {
    const map = {
      'S+': { label: 'S+ 世代天才', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)', border: 'rgba(245, 158, 11, 0.45)' },
      'S':  { label: 'S 世界级潜力', color: '#10b981', bg: 'rgba(16, 185, 129, 0.16)', border: 'rgba(16, 185, 129, 0.45)' },
      'A+': { label: 'A+ 豪门轮换', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.16)', border: 'rgba(6, 182, 212, 0.45)' },
      'A':  { label: 'A 联赛精英', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.16)', border: 'rgba(139, 92, 246, 0.45)' },
      'B+': { label: 'B+ 潜力新锐', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.16)', border: 'rgba(148, 163, 184, 0.4)' }
    };
    return map[tier] || map['A'];
  }

  function computeFormMetrics(player) {
    const matches = player.recentMatches || [];
    if (!matches.length) return { avg: 7.2, trend: 'steady', trendLabel: '状态稳定', goals: 0, assists: 0, wins: 0 };
    const ratings = matches.map(m => Number(m.rating) || 7.0);
    const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    const recent2 = (ratings[0] + (ratings[1] || ratings[0])) / 2;
    const prev2 = ((ratings[ratings.length - 1] || avg) + (ratings[ratings.length - 2] || avg)) / 2;
    const diff = recent2 - prev2;

    let trend = 'steady', trendLabel = '状态稳定';
    if (avg >= 8.15 || (recent2 >= 8.3 && diff >= 0.2)) { trend = 'hot'; trendLabel = '状态火热'; }
    else if (diff >= 0.35) { trend = 'rising'; trendLabel = '强势攀升'; }
    else if (diff <= -0.35) { trend = 'cooling'; trendLabel = '小幅波动'; }

    const goals = matches.reduce((s, m) => s + (m.g || 0), 0);
    const assists = matches.reduce((s, m) => s + (m.a || 0), 0);
    const wins = matches.filter(m => m.res === 'W').length;

    return {
      avg: Number(avg.toFixed(2)),
      trend,
      trendLabel,
      goals,
      assists,
      wins,
      count: matches.length
    };
  }

  /**
   * 未来5年能力与身价预测模型 (2026 -> 2031)
   */
  function computePotentialModel(player) {
    const age = calcAge(player.dob);
    const headroom = Math.max(0, player.pa - player.ca);
    const baseYear = new Date().getFullYear();
    const years = [0, 1, 2, 3, 4, 5].map(i => baseYear + i);

    const expectedCA = [];
    const ceilingCA = [];
    const floorCA = [];
    const expectedVal = [];
    const ceilingVal = [];
    const floorVal = [];

    const baseVal = Math.max(1, Number(player.marketValue) || 5);
    const isEuroTop5 = ['英超', '西甲', '德甲', '意甲', '法甲'].includes(player.league);
    // 非五大联赛高潜力球员登陆欧洲后存在平台溢价跃迁系数
    const platformBoost = isEuroTop5 ? 1.0 : (player.pa >= 88 ? 1.55 : 1.32);

    for (let i = 0; i <= 5; i++) {
      const targetAge = age + i;
      // 成长收敛速度：年轻球员前期增速更快
      const k = age <= 19 ? 0.34 : (age <= 21 ? 0.42 : 0.52);
      const progress = i === 0 ? 0 : (1 - Math.exp(-k * i));
      const caExp = Math.min(99, player.ca + headroom * progress);
      const caCeil = Math.min(99, player.ca + (headroom + Math.min(3, Math.max(1, 22 - age))) * Math.min(1, progress * 1.18));
      const caFloor = Math.min(player.pa, player.ca + headroom * progress * 0.62);

      expectedCA.push(Number(caExp.toFixed(1)));
      ceilingCA.push(Number(caCeil.toFixed(1)));
      floorCA.push(Number(caFloor.toFixed(1)));

      // 身价成长系数：能力提升 + 黄金年龄曲线(23-26岁达到身价峰值) + 联赛跃迁
      const caDelta = caExp - player.ca;
      const abilityMult = Math.pow(1.078, caDelta);
      const peakAgeCurve = targetAge <= 25
        ? (1 + (targetAge - age) * 0.032)
        : Math.max(0.84, 1 + (25 - age) * 0.032 - (targetAge - 25) * 0.045);
      const platFactor = i === 0 ? 1 : (1 + (platformBoost - 1) * Math.min(1, i / 2.5));

      let valExp = i === 0 ? baseVal : baseVal * abilityMult * peakAgeCurve * platFactor;
      // 防止超巨身价指数爆炸超过现实上限
      valExp = Math.min(310, Math.max(baseVal * 0.78, valExp));
      const valCeil = Math.min(350, valExp * (i === 0 ? 1 : (1 + 0.08 * Math.sqrt(i))));
      const valFloor = Math.max(1, valExp * (i === 0 ? 1 : Math.max(0.68, 1 - 0.085 * Math.sqrt(i))));

      expectedVal.push(Number(valExp.toFixed(1)));
      ceilingVal.push(Number(valCeil.toFixed(1)));
      floorVal.push(Number(valFloor.toFixed(1)));
    }

    const peakValueM = Math.max.apply(null, expectedVal);
    const peakYearIdx = expectedVal.indexOf(peakValueM);
    const form = computeFormMetrics(player);
    // 综合爆发指数 (0-100)
    const breakoutIndex = Math.min(99, Math.round(
      player.pa * 0.48 +
      headroom * 1.45 +
      (25 - age) * 2.1 +
      (form.avg - 6.8) * 9.5
    ));

    return {
      age,
      headroom,
      years,
      expectedCA,
      ceilingCA,
      floorCA,
      expectedVal,
      ceilingVal,
      floorVal,
      peakValueM: Number(peakValueM.toFixed(1)),
      peakYear: years[peakYearIdx],
      breakoutIndex
    };
  }

  /**
   * 转会预算、薪资预算与 ROI 测算模型
   */
  function computeBudgetPlan(player, options) {
    const opts = Object.assign({ stance: 'fair', contractYears: 5 }, options || {});
    const age = calcAge(player.dob);
    const pot = computePotentialModel(player);
    const mv = Math.max(1, Number(player.marketValue) || 5);
    const contractEnd = parseInt(player.contract, 10) || (new Date().getFullYear() + 3);
    const yearsLeft = Math.max(1, contractEnd - new Date().getFullYear());

    // 合同剩余年限与俱乐部议价系数
    const contractFactor = yearsLeft >= 5 ? 1.18 : (yearsLeft >= 4 ? 1.12 : (yearsLeft === 3 ? 1.05 : (yearsLeft === 2 ? 0.94 : 0.78)));
    const clubFactor = player.clubTier === '豪门' ? 1.10 : (player.clubTier === '欧战劲旅' ? 1.05 : (player.clubTier === '黑马青训' ? 1.03 : 0.96));
    const agePremium = age <= 19 ? 1.08 : (age <= 21 ? 1.04 : 1.0);

    const rawMult = contractFactor * clubFactor * agePremium;
    // 超巨身价基数大，溢价系数平滑收敛，避免不现实的 1.6x 叠加
    const effMult = mv >= 120 ? (1 + (rawMult - 1) * 0.58) : rawMult;

    let fairFee = mv * effMult;
    let minFee = fairFee * 0.86;
    let maxFee = fairFee * 1.18;

    if (player.releaseClause && player.releaseClause > 0) {
      // 若有合理违约金，作为谈判上限锚点
      if (player.releaseClause < maxFee) {
        maxFee = player.releaseClause;
        if (fairFee > player.releaseClause) fairFee = player.releaseClause * 0.96;
        if (minFee > fairFee) minFee = fairFee * 0.88;
      }
    }

    const stanceMult = opts.stance === 'hard' ? 0.88 : (opts.stance === 'premium' ? 1.18 : 1.0);
    let estimatedFee = fairFee * stanceMult;
    if (player.releaseClause && estimatedFee > player.releaseClause) {
      estimatedFee = player.releaseClause;
    }

    const agentSignOnFee = Math.max(0.5, estimatedFee * 0.08);
    const baseWeeklyK = Number(player.weeklyWageK) || Math.max(12, Math.round(mv * 1.6));
    const wageJump = opts.stance === 'premium' ? 1.38 : (opts.stance === 'hard' ? 1.12 : 1.24);
    const expectedWeeklyWageK = Math.round(baseWeeklyK * wageJump);
    const annualWageM = (expectedWeeklyWageK * 52) / 1000;
    const totalContractWagesM = annualWageM * opts.contractYears;
    const totalBudgetM = estimatedFee + agentSignOnFee + totalContractWagesM;

    const netResaleProfitM = pot.peakValueM - (estimatedFee + agentSignOnFee);
    const roiPct = estimatedFee > 0 ? ((pot.peakValueM - estimatedFee) / estimatedFee) * 100 : 0;

    let valueTag = '核心重投', valueTone = 'cyan';
    if (roiPct >= 65 && estimatedFee <= 40) { valueTag = '钻石捡漏'; valueTone = 'gold'; }
    else if (roiPct >= 35) { valueTag = '高性价比'; valueTone = 'emerald'; }
    else if (player.ca >= 86) { valueTag = '即战超巨'; valueTone = 'purple'; }
    else if (roiPct < 5) { valueTag = '溢价警戒'; valueTone = 'amber'; }

    // 谈判难度评估
    const difficulty = (player.clubTier === '豪门' && yearsLeft >= 4 && mv >= 90)
      ? '极难 (核心非卖品)'
      : (yearsLeft >= 4 || mv >= 65 ? '较难 (需溢价打动)' : (yearsLeft <= 2 ? '窗口期 (易压价)' : '适中 (可操作)'));

    return {
      marketValue: Number(mv.toFixed(1)),
      minFee: Number(minFee.toFixed(1)),
      fairFee: Number(fairFee.toFixed(1)),
      maxFee: Number(maxFee.toFixed(1)),
      estimatedFee: Number(estimatedFee.toFixed(1)),
      agentSignOnFee: Number(agentSignOnFee.toFixed(1)),
      currentWeeklyWageK: baseWeeklyK,
      expectedWeeklyWageK,
      annualWageM: Number(annualWageM.toFixed(2)),
      totalContractWagesM: Number(totalContractWagesM.toFixed(1)),
      totalBudgetM: Number(totalBudgetM.toFixed(1)),
      peakValueM: pot.peakValueM,
      peakYear: pot.peakYear,
      netResaleProfitM: Number(netResaleProfitM.toFixed(1)),
      roiPct: Math.round(roiPct),
      valueTag,
      valueTone,
      difficulty,
      yearsLeft,
      contractYears: opts.contractYears,
      stance: opts.stance
    };
  }

  /**
   * 六维能力雷达图 (支持单人 & 双人叠加对比)
   */
  function renderRadarSVG(player, comparePlayer, size) {
    const dim = size || 260;
    const cx = dim / 2;
    const cy = dim / 2;
    const rMax = dim * 0.34;
    const isGK = player.posGroup === 'GK' && (!comparePlayer || comparePlayer.posGroup === 'GK');
    const axes = isGK
      ? [
          { key: 'pac', label: '速度/出击' },
          { key: 'sho', label: '扑救反应' },
          { key: 'pas', label: '脚下出球' },
          { key: 'dri', label: '手控稳定' },
          { key: 'def', label: '门线站位' },
          { key: 'phy', label: '身体对抗' }
        ]
      : [
          { key: 'pac', label: '速度 PAC' },
          { key: 'sho', label: '射门 SHO' },
          { key: 'pas', label: '传球 PAS' },
          { key: 'dri', label: '盘带 DRI' },
          { key: 'def', label: '防守 DEF' },
          { key: 'phy', label: '身体 PHY' }
        ];

    const pointFor = (idx, val) => {
      const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / 6;
      const r = (Math.max(20, Math.min(99, val)) / 100) * rMax;
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    };

    const ringPolys = [25, 50, 75, 100].map(pct => {
      const pts = axes.map((_, i) => pointFor(i, pct).map(n => n.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="var(--chart-grid)" stroke-width="1"/>`;
    }).join('');

    const spokes = axes.map((_, i) => {
      const [x, y] = pointFor(i, 100);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1"/>`;
    }).join('');

    const buildPoly = (p, stroke, fill) => {
      const pts = axes.map((a, i) => pointFor(i, p.attrs[a.key] || 60));
      const str = pts.map(pt => pt.map(n => n.toFixed(1)).join(',')).join(' ');
      const dots = pts.map(pt => `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="3.5" fill="${stroke}" stroke="var(--bg-card)" stroke-width="1.5"/>`).join('');
      return `<polygon points="${str}" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>${dots}`;
    };

    const labels = axes.map((a, i) => {
      const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 6;
      const lx = cx + (rMax + 24) * Math.cos(angle);
      const ly = cy + (rMax + 20) * Math.sin(angle);
      const v1 = player.attrs[a.key] || 60;
      const v2 = comparePlayer ? (comparePlayer.attrs[a.key] || 60) : null;
      const valText = comparePlayer ? `${v1} / ${v2}` : `${v1}`;
      return `
        <text x="${lx.toFixed(1)}" y="${(ly - 4).toFixed(1)}" text-anchor="middle" fill="var(--text-muted)" font-size="10.5" font-weight="600">${a.label}</text>
        <text x="${lx.toFixed(1)}" y="${(ly + 10).toFixed(1)}" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="700">${valText}</text>
      `;
    }).join('');

    return `
      <svg viewBox="0 0 ${dim} ${dim}" class="svg-radar" role="img" aria-label="六维能力雷达图">
        ${ringPolys}
        ${spokes}
        ${comparePlayer ? buildPoly(comparePlayer, '#06b6d4', 'rgba(6, 182, 212, 0.20)') : ''}
        ${buildPoly(player, '#10b981', 'rgba(16, 185, 129, 0.24)')}
        ${labels}
      </svg>
    `;
  }

  /**
   * 未来5年潜力与身价走势预测图 (SVG 双折线 + 置信区间带)
   */
  function renderTrajectorySVG(player, mode, comparePlayer) {
    const pot1 = computePotentialModel(player);
    const pot2 = comparePlayer ? computePotentialModel(comparePlayer) : null;
    const isVal = mode !== 'ability';

    const w = 480, h = 215;
    const pad = { top: 24, right: 28, bottom: 32, left: 46 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;

    const arr1 = isVal ? pot1.expectedVal : pot1.expectedCA;
    const ceil1 = isVal ? pot1.ceilingVal : pot1.ceilingCA;
    const floor1 = isVal ? pot1.floorVal : pot1.floorCA;
    const arr2 = pot2 ? (isVal ? pot2.expectedVal : pot2.expectedCA) : null;

    let allNums = ceil1.concat(floor1);
    if (arr2) allNums = allNums.concat(arr2);
    const rawMax = Math.max.apply(null, allNums);
    const rawMin = Math.min.apply(null, allNums);
    const yMax = isVal ? Math.ceil((rawMax * 1.12) / 10) * 10 : Math.min(100, Math.ceil((rawMax + 3) / 5) * 5);
    const yMin = isVal ? Math.max(0, Math.floor((rawMin * 0.72) / 10) * 10) : Math.max(55, Math.floor((rawMin - 5) / 5) * 5);
    const ySpan = Math.max(1, yMax - yMin);

    const xAt = i => pad.left + (i / 5) * cw;
    const yAt = v => pad.top + ch - ((v - yMin) / ySpan) * ch;

    // 横向网格线
    let grid = '';
    for (let t = 0; t <= 4; t++) {
      const v = yMin + (ySpan * t) / 4;
      const y = yAt(v);
      const lbl = isVal ? `€${Math.round(v)}M` : `${Math.round(v)}`;
      grid += `
        <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-dasharray="3 3" stroke-width="1"/>
        <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--text-muted)" font-size="10.5">${lbl}</text>
      `;
    }

    // 年份 X 轴
    const xLabels = pot1.years.map((yr, i) =>
      `<text x="${xAt(i).toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">${yr}</text>`
    ).join('');

    // 置信区间阴影带 (仅单人模式)
    let band = '';
    if (!pot2) {
      const topPts = ceil1.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
      const botPts = floor1.slice().reverse().map((v, idx) => {
        const i = 5 - idx;
        return `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`;
      }).join(' ');
      band = `<polygon points="${topPts} ${botPts}" fill="rgba(16, 185, 129, 0.14)"/>`;
    }

    const linePath = arr => arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');

    const dots1 = arr1.map((v, i) => {
      const x = xAt(i), y = yAt(v);
      const lbl = isVal ? `€${v}M` : `${Math.round(v)}`;
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#10b981" stroke="var(--bg-card)" stroke-width="1.8"/>
        ${(i === 0 || i === 2 || i === 5) ? `<text x="${x.toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="middle" fill="#10b981" font-size="10.5" font-weight="700">${lbl}</text>` : ''}
      `;
    }).join('');

    let series2 = '';
    if (arr2) {
      const dots2 = arr2.map((v, i) => {
        const x = xAt(i), y = yAt(v);
        const lbl = isVal ? `€${v}M` : `${Math.round(v)}`;
        return `
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#06b6d4" stroke="var(--bg-card)" stroke-width="1.8"/>
          ${(i === 0 || i === 5) ? `<text x="${x.toFixed(1)}" y="${(y + 16).toFixed(1)}" text-anchor="middle" fill="#06b6d4" font-size="10.5" font-weight="700">${lbl}</text>` : ''}
        `;
      }).join('');
      series2 = `<path d="${linePath(arr2)}" fill="none" stroke="#06b6d4" stroke-width="2.6" stroke-linecap="round"/>${dots2}`;
    }

    const ceilLine = !pot2 ? `<path d="${linePath(ceil1)}" fill="none" stroke="rgba(245, 158, 11, 0.7)" stroke-width="1.4" stroke-dasharray="4 3"/>` : '';

    return `
      <svg viewBox="0 0 ${w} ${h}" class="svg-trajectory" role="img" aria-label="未来5年成长与身价预测曲线">
        ${grid}
        ${band}
        ${ceilLine}
        <path d="${linePath(arr1)}" fill="none" stroke="#10b981" stroke-width="2.8" stroke-linecap="round"/>
        ${dots1}
        ${series2}
        ${xLabels}
      </svg>
    `;
  }

  /**
   * 近期5场比赛评分柱状趋势微图
   */
  function renderFormSparklineSVG(matches) {
    const list = (matches || []).slice(0, 5).reverse(); // 从旧到新显示趋势
    if (!list.length) return '';
    const w = 132, h = 34;
    const barW = 16, gap = 10;
    const bars = list.map((m, i) => {
      const r = Math.max(5.5, Math.min(10, Number(m.rating) || 7.0));
      const bh = Math.max(6, ((r - 5.5) / 4.5) * 26);
      const x = 6 + i * (barW + gap);
      const y = h - bh - 2;
      const color = r >= 8.2 ? '#f59e0b' : (r >= 7.6 ? '#10b981' : (r >= 7.1 ? '#06b6d4' : '#64748b'));
      return `
        <rect x="${x}" y="${y.toFixed(1)}" width="${barW}" height="${bh.toFixed(1)}" rx="3" fill="${color}" opacity="0.9">
          <title>${m.date} vs ${m.opp}: ${r.toFixed(1)}分</title>
        </rect>
      `;
    }).join('');
    return `<svg viewBox="0 0 ${w} ${h}" class="svg-sparkline" width="${w}" height="${h}">${bars}</svg>`;
  }

  function formatEuro(val) {
    const n = Number(val) || 0;
    if (n >= 100) return `€${n.toFixed(0)}M`;
    if (n >= 10) return `€${n.toFixed(1)}M`;
    return `€${n.toFixed(1)}M`;
  }

  global.ScoutAnalytics = {
    REF_DATE_STR,
    getTodayDateStr,
    calcAge,
    getAgeBracket,
    getPositionLabel,
    getTierMeta,
    computeFormMetrics,
    computePotentialModel,
    computeBudgetPlan,
    renderRadarSVG,
    renderTrajectorySVG,
    renderFormSparklineSVG,
    formatEuro
  };
})(window);

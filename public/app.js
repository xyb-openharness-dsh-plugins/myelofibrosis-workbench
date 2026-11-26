/* 小髓纤宝（MfPal）· 原发性骨髓纤维化（PMF）工作台 · 核心交互应用 */
(function (global) {
  'use strict';

  var APP_INFO = { version: 'v0.1.0', build: '2026-11-27' };
  var D = global.DEMO_DATA;
  var MAX_CHART_METRICS = 3;

  var ROUTES = ['dashboard', 'workup', 'metrics', 'timeline', 'care', 'clinical', 'mind', 'reports'];
  var ROUTE_LABELS = {
    dashboard: '看板', workup: '基因与病理', metrics: '血象与脾脏指标', timeline: '一图秀',
    care: '治疗与移植评估', clinical: '临床研究', mind: '照护与随访', reports: '报告与设置'
  };

  var state = {
    page: 'dashboard',
    clinicalSub: 'match',
    reportsSub: 'archive',
    settingsSub: 'datadir',
    mindSub: 'feel',
    activeProfileKey: 'mf-a',
    profiles: D.clone(D.PROFILES),
    dataDir: '',
    dataDirSource: 'unmounted',
    selectedMetrics: ['spleen_cm', 'hb', 'plt'],
    showTxLane: true,
    flippedCards: {},
    expandedFolds: { 'ta-1': true, 'tb-1': true, 'tb-2': true, 'tb-3': true },
    pinnedPoint: null,
    searchKw: '',
    searchType: 'ALL',
    preferInterventionalOnly: false,
    dismissedTrials: {},
    importCandidates: [],
    importConflicts: [],
    lastBatchId: null,
    mineruStatus: null,
    modalOpen: null
  };

  function apiBase() {
    var b = global.MF_API_BASE;
    if (b === undefined || b === null) return null;
    return String(b).trim().replace(/\/$/, '');
  }

  async function apiGet(path) {
    var base = apiBase();
    if (base == null) return null;
    try {
      var res = await fetch(base + path, { headers: { Accept: 'application/json' } });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) return { ok: false, status: res.status, error: data.error || ('HTTP ' + res.status) };
      return Object.assign({ ok: true }, data);
    } catch (e) {
      return { ok: false, error: e.message || '网络请求失败' };
    }
  }

  async function apiPost(path, body) {
    var base = apiBase();
    if (base == null) return null;
    try {
      var res = await fetch(base + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body || {})
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) return { ok: false, status: res.status, error: data.error || ('HTTP ' + res.status) };
      return Object.assign({ ok: true }, data);
    } catch (e) {
      return { ok: false, error: e.message || '网络请求失败' };
    }
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast-root');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }

  function currentProfile() {
    return state.profiles[state.activeProfileKey] || Object.values(state.profiles)[0];
  }

  function sharedOnly(list) {
    return (list || []).filter(function (x) { return !x.is_private; });
  }

  function openExternalUrl(url) {
    if (!url) return;
    var opened = null;
    try { opened = global.open(url, '_blank', 'noopener'); } catch (_) {}
    if (!opened && global.parent && global.parent !== global) {
      global.parent.postMessage({ type: 'mf:open-external', url: url }, '*');
    }
  }

  function sendAgentDraft(title, bodyText) {
    var p = currentProfile();
    var payload = {
      type: 'mf:agent-draft',
      title: title,
      profileKey: p.profileKey,
      profileName: p.name,
      draft: bodyText + '\n\n（注：已按隐私规则自动排除私密记录；以下内容仅作整理草稿，请由你确认后再发送。）'
    };
    global.dispatchEvent(new CustomEvent('mf:agent-draft', { detail: payload }));
    if (global.parent && global.parent !== global) {
      global.parent.postMessage(payload, '*');
    }
    toast('已生成 AI 沟通草稿：' + title);
  }

  /* Fritsch-Carlson 单调三次样条平滑曲线 */
  function smoothPath(pts) {
    if (!pts || pts.length === 0) return '';
    if (pts.length === 1) return 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    if (pts.length === 2) {
      return 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1) +
        ' L ' + pts[1][0].toFixed(1) + ' ' + pts[1][1].toFixed(1);
    }
    var n = pts.length;
    var dx = [], dy = [], m = [];
    for (var i = 0; i < n - 1; i++) {
      dx[i] = pts[i + 1][0] - pts[i][0];
      dy[i] = pts[i + 1][1] - pts[i][1];
      m[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
    }
    var t = [m[0]];
    for (var j = 1; j < n - 1; j++) {
      if (m[j - 1] * m[j] <= 0) {
        t[j] = 0;
      } else {
        var common = dx[j - 1] + dx[j];
        t[j] = (3 * common) / ((common + dx[j]) / m[j - 1] + (common + dx[j - 1]) / m[j]);
      }
    }
    t[n - 1] = m[n - 2];
    var d = 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var k = 0; k < n - 1; k++) {
      var h = dx[k] / 3;
      var cp1x = pts[k][0] + h;
      var cp1y = pts[k][1] + t[k] * h;
      var cp2x = pts[k + 1][0] - h;
      var cp2y = pts[k + 1][1] - t[k + 1] * h;
      d += ' C ' + cp1x.toFixed(1) + ' ' + cp1y.toFixed(1) + ', ' +
        cp2x.toFixed(1) + ' ' + cp2y.toFixed(1) + ', ' +
        pts[k + 1][0].toFixed(1) + ' ' + pts[k + 1][1].toFixed(1);
    }
    return d;
  }

  function alertBadge(code, val) {
    if (code === 'plt') {
      if (val < 50) return '<span class="pill danger">PLT<50 · 须核对停/换药</span>';
      if (val < 100) return '<span class="pill warn">PLT 50–100 · 分层减量核对</span>';
      return '<span class="pill ok">PLT ≥100</span>';
    }
    if (code === 'hb') {
      if (val < 80) return '<span class="pill danger">显著贫血 · 核对输血</span>';
      if (val < 100) return '<span class="pill warn">贫血 · 关注支持</span>';
      return '<span class="pill ok">稳定</span>';
    }
    if (code === 'ferritin') {
      if (val >= 1000) return '<span class="pill warn">≥1000 · 评估祛铁</span>';
      return '<span class="pill ok">正常/轻度</span>';
    }
    if (code === 'blasts_pct') {
      if (val >= 2) return '<span class="pill warn">≥2% · 密切随访</span>';
      return '<span class="pill ok">稳定</span>';
    }
    if (code === 'spleen_cm') {
      if (val > 12) return '<span class="pill accent">动态缩脾监测</span>';
      return '<span class="pill ok">正常范围</span>';
    }
    return '<span class="pill">已记录</span>';
  }

  var NAV_ICONS = {
    dashboard: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
    workup: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M11 8v6M8 11h6"/></svg>',
    metrics: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l5-5 4 4 8-9"/><path d="M16 7h4v4"/></svg>',
    timeline: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v16h18"/><path d="M7 14c2-4 4 2 6-3s4-4 6-5"/></svg>',
    care: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12h6M12 9v6"/><rect x="4" y="4" width="16" height="16" rx="3"/></svg>',
    clinical: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v5l4 9a2 2 0 0 1-1.8 3H6.8A2 2 0 0 1 5 17l4-9V3z"/></svg>',
    mind: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.5-9-9.5A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9 5.5C19 16.5 12 21 12 21z"/></svg>',
    reports: '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>'
  };

  function renderNav() {
    var nav = document.getElementById('main-nav');
    if (!nav) return;
    nav.innerHTML = ROUTES.map(function (r) {
      var active = state.page === r;
      return '<button type="button" class="nav-btn' + (active ? ' active' : '') + '" data-nav="' + r + '" aria-current="' + (active ? 'page' : 'false') + '">' +
        (NAV_ICONS[r] || '') + '<span>' + esc(ROUTE_LABELS[r]) + '</span></button>';
    }).join('');
    var bc = document.getElementById('breadcrumb');
    if (bc) bc.textContent = ROUTE_LABELS[state.page] || '看板';
  }

  function updateChrome() {
    var p = currentProfile();
    var el = document.getElementById('top-status');
    var vc = document.getElementById('ver-chip');
    var fv = document.getElementById('footer-ver');
    if (vc) vc.textContent = APP_INFO.version;
    if (fv) fv.textContent = '版本 ' + APP_INFO.version + ' · 仅第①层事实与第②层解释';
    var isDirMounted = Boolean(state.dataDir);
    var dot = document.getElementById('dir-dot');
    var dotTxt = document.getElementById('dir-status-text');
    if (dot) dot.className = isDirMounted ? 'dot ok' : 'dot';
    if (dotTxt) dotTxt.textContent = isDirMounted ? '已激活' : '未挂载';

    var av = document.getElementById('profile-avatar');
    var pn = document.getElementById('profile-name');
    var pm = document.getElementById('profile-meta');
    if (av) av.textContent = (p.name || '患').charAt(0);
    if (pn) pn.textContent = p.name + '的资料';
    if (pm) pm.textContent = (p.meta && p.meta.stageLabel ? p.meta.stageLabel : '档案') + ' · ' + (p.is_demo ? '模拟资料' : '自建真实');

    if (!el) return;
    var dirTxt = state.dataDir ? state.dataDir : '未挂载';
    var modeTxt = apiBase() != null ? '本机 SQLite 已连接' : '演示模式';
    el.textContent = '当前档案：' + p.name + ' · 目录：' + dirTxt + ' · ' + modeTxt;
  }

  function renderDashboard(p) {
    var reps = p.reports || p.documents || [];
    var recentDocs = reps.slice(0, 4).map(function (r) {
      var title = r.title || r.name || '未命名材料';
      return '<tr><td>' + esc(title) + '</td><td>' + esc(r.date) + '</td><td>' + esc(r.type) +
        '</td><td><span class="pill ok">' + esc(r.status) + '</span></td>' +
        '<td><button type="button" class="btn sm" data-action="view-report" data-title="' + esc(title) + '">查看</button></td></tr>';
    }).join('');

    var demoTag = p.is_demo ? '<span class="pill warn">合成示例档案 · 不可删改</span>' : '<span class="pill ok">自建真实档案</span>';
    return '' +
      '<div class="demo-banner">' +
        '<span>' + esc(D.APP_INFO.notice) + '</span>' +
        demoTag +
      '</div>' +
      '<section class="hero">' +
        '<div>' +
          '<div class="hero-eyebrow">小髓纤宝 MfPal · 原发性骨髓纤维化（PMF · 罕见病 #67）</div>' +
          '<h1>' + esc(p.name) + '</h1>' +
          '<p>' + esc(p.meta.stageLabel) + ' · ' + esc(p.meta.subtypeNote) + '</p>' +
          '<div class="hero-actions">' +
            '<button type="button" class="btn primary" data-nav="metrics">血象与脾脏指标</button>' +
            '<button type="button" class="btn soft" data-nav="timeline">查看一图秀</button>' +
            '<button type="button" class="btn" data-primer-open data-primer-entry="status-card">疾病概要（?）</button>' +
            '<button type="button" class="btn" data-action="ask-ai-summary">带入 AI 沟通草稿</button>' +
          '</div>' +
          '<div id="style-picker-slot" style="margin-top:10px"></div>' +
        '</div>' +
        '<div class="hero-mascot">' +
          '<strong style="font-size:15px;color:var(--brand)">双安全红线提示</strong>' +
          '<span class="muted">严禁骤停芦可替尼（防撤药综合征反跳）；每次复查按 PLT 分层核对剂量</span>' +
        '</div>' +
      '</section>' +
      '<div class="grid three" style="margin-bottom:16px">' +
        '<div class="card"><h3>基因与病理建档</h3><div style="font-size:22px;font-weight:700">' + (p.workups || []).length + ' 项</div><div class="muted">JAK2/CALR/MPL · ASXL1 · MF-0~3</div></div>' +
        '<div class="card"><h3>血象脾脏点位</h3><div style="font-size:22px;font-weight:700">' + (p.labs || []).length + ' 条</div><div class="muted">Hb / PLT / 脾脏长径 / Ferritin / TSS</div></div>' +
        '<div class="card"><h3>待问医生清单</h3><div style="font-size:22px;font-weight:700">' + sharedOnly(p.questions).length + ' 条</div><div class="muted">一键填入右侧 AI 草稿</div></div>' +
      '</div>' +
      '<div class="grid two">' +
        '<div class="card accent">' +
          '<h2>近期行动提示</h2>' +
          '<ul>' + (p.actionPlan || []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
        '<div class="card">' +
          '<h2>最近报告与导入记录</h2>' +
          '<div class="table-wrap"><table><thead><tr><th>材料名称</th><th>日期</th><th>类型</th><th>状态</th><th>操作</th></tr></thead><tbody>' + recentDocs + '</tbody></table></div>' +
        '</div>' +
      '</div>';
  }

  function renderWorkup(p) {
    var rows = (p.workups || []).map(function (w) {
      var cls = w.status === '已确认' ? 'ok' : 'warn';
      return '<tr><td>' + esc(w.date) + '</td><td>' + esc(w.category) + '</td><td><strong>' + esc(w.title) + '</strong></td><td>' + esc(w.result) + '</td><td><span class="pill ' + cls + '">' + esc(w.status) + '</span></td><td>' + esc(w.source) + '</td></tr>';
    }).join('');
    return '<div class="card" style="margin-bottom:14px">' +
      '<h2>新增基因与骨髓病理记录（JAK2/CALR/MPL · ASXL1/EZH2/SRSF2/IDH1/2 · MF-0~3）</h2>' +
      '<form id="form-workup">' +
        '<div class="form-row">' +
          '<label class="field">日期<input name="date" type="date" value="2026-11-27" required /></label>' +
          '<label class="field">类别<select name="category"><option>骨髓病理</option><option>驱动与高危基因</option><option>脾脏影像</option><option>Allo-HSCT 移植评估</option><option>缩脾复查</option></select></label>' +
          '<label class="field">检查项目<input name="title" placeholder="例如：骨髓活检 MF 分级或腹部超声脾脏测量" required /></label>' +
          '<label class="field">状态<select name="status"><option>已确认</option><option>待确认</option></select></label>' +
        '</div>' +
        '<div class="form-row">' +
          '<label class="field">结果摘要<input name="result" placeholder="填写驱动/高危基因状态、MF-0~3 分级或脾脏长径原文" required /></label>' +
          '<label class="field">来源机构<input name="source" placeholder="例如：本院血液内科" value="本机录入" /></label>' +
        '</div>' +
        '<button type="submit" class="btn primary">保存检查记录</button>' +
      '</form></div>' +
      '<div class="card"><h2>基因分型、骨髓纤维化与脾脏随访台账</h2>' +
      '<div class="table-wrap"><table><thead><tr><th>日期</th><th>类别</th><th>项目</th><th>结果摘要</th><th>状态</th><th>来源</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function renderMetrics(p) {
    var html = '<div class="card" style="margin-bottom:14px">' +
      '<h2>新增血象、脾脏与铁蛋白指标（写库闭环）</h2>' +
      '<form id="form-lab"><div class="form-row">' +
      '<label class="field">指标<select name="code">' + D.METRIC_DEFS.map(function (m) {
        return '<option value="' + esc(m.code) + '">' + esc(m.title) + ' (' + esc(m.unit) + ')</option>';
      }).join('') + '</select></label>' +
      '<label class="field">数值<input name="value" type="number" step="0.01" required /></label>' +
      '<label class="field">日期<input name="date" type="date" value="2026-11-27" required /></label>' +
      '<label class="field">检测机构<input name="org" value="本院检验科" required /></label>' +
      '</div><button type="submit" class="btn primary">保存指标记录</button></form></div>';

    D.METRIC_GROUPS.forEach(function (grp) {
      var defs = D.METRIC_DEFS.filter(function (m) { return m.group === grp.key; });
      var cards = defs.map(function (def) {
        var pts = p.labs.filter(function (l) { return l.code === def.code; }).sort(function (a, b) {
          return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
        });
        var latest = pts[pts.length - 1];
        var prev = pts.length >= 2 ? pts[pts.length - 2] : null;
        var comparable = prev && latest && prev.org === latest.org && prev.unit === latest.unit;
        var deltaText = !latest ? '暂无记录' : (pts.length === 1 ? '单点样本（不连线）' : (comparable ? ('较上次 ' + ((latest.value - prev.value) >= 0 ? '+' : '') + (latest.value - prev.value).toFixed(2) + ' ' + def.unit) : '机构/场景变化（不可直接相减）'));
        var badge = latest ? alertBadge(def.code, latest.value) : '';
        var pressed = state.flippedCards[def.code] ? 'true' : 'false';

        var spark = '<div class="muted" style="padding:8px 0">' + esc(def.safetyNote) + '</div>';
        if (pts.length >= 2 && def.kind === 'numeric') {
          var vals = pts.map(function (x) { return x.value; });
          var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
          var span = mx - mn || 1;
          var coords = pts.map(function (x, i) {
            var sx = 8 + (i / (pts.length - 1)) * 164;
            var sy = 52 - ((x.value - mn) / span) * 40;
            return [sx, sy];
          });
          spark = '<svg class="spark" viewBox="0 0 180 64"><path class="sp-line" d="' + smoothPath(coords) + '" />' +
            coords.map(function (c) { return '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="3" fill="var(--brand)" />'; }).join('') +
            '</svg>' +
            '<div class="muted" style="font-size:11.5px;line-height:1.4">' + esc(def.safetyNote) + '</div>';
        }

        return '<button type="button" class="mcard" data-action="flip-card" data-code="' + esc(def.code) + '" aria-pressed="' + pressed + '">' +
          '<div class="mcard-inner">' +
            '<div class="mface front">' +
              '<div class="mcard-head"><strong>' + esc(def.title) + '</strong>' + badge + '</div>' +
              '<div class="mval">' + (latest ? esc(latest.value) : '—') + ' <small>' + esc(def.unit) + '</small></div>' +
              '<div class="mmeta">参考：' + esc(def.refRange) + ' · ' + esc(deltaText) + '</div>' +
              '<div class="mmeta">点击卡片翻转查看禁骤停/PLT核对说明 ↻</div>' +
            '</div>' +
            '<div class="mface back">' +
              '<div class="mcard-head"><strong>' + esc(def.title) + ' · 核对背板</strong><span class="pill">共 ' + pts.length + ' 点</span></div>' +
              spark +
              '<div class="mmeta">再次点击翻回正面 ↺</div>' +
            '</div>' +
          '</div>' +
        '</button>';
      }).join('');
      html += '<section style="margin-bottom:18px"><h2>' + esc(grp.title) + '</h2><p class="muted" style="margin-top:0">' + esc(grp.desc) + '</p><div class="mgrid">' + cards + '</div></section>';
    });
    return html;
  }

  function renderTimeline(p) {
    var selected = state.selectedMetrics.slice(0, MAX_CHART_METRICS);
    var CW = 900, CH = 360, ML = 64, MR = 110, MT = 60, MB = 46;
    var PW = CW - ML - MR;
    var PH = CH - MT - MB;

    var allPts = p.labs.filter(function (l) { return selected.indexOf(l.code) >= 0; });
    var dates = allPts.map(function (l) { return l.date; }).sort();
    var minD = dates[0] || '2026-05-01';
    var maxD = dates[dates.length - 1] || '2026-11-27';
    var t0 = Date.parse(minD) || Date.now();
    var t1 = Date.parse(maxD) || t0 + 86400000;
    var tSpan = Math.max(t1 - t0, 86400000);

    function xOf(dStr) {
      var t = Date.parse(dStr) || t0;
      return ML + ((t - t0) / tSpan) * PW;
    }

    var palette = ['#C25A3C', '#2E7D67', '#3B6EA5'];
    var gridLines = [0, 0.25, 0.5, 0.75, 1].map(function (f) {
      var y = MT + PH - f * PH;
      return '<line class="grid-line" x1="' + ML + '" y1="' + y.toFixed(1) + '" x2="' + (CW - MR) + '" y2="' + y.toFixed(1) + '" />';
    }).join('');

    var txLayer = '';
    if (state.showTxLane) {
      txLayer = '<g class="tx-lane">' +
        (p.treatments || []).map(function (tr, idx) {
          var sx = xOf(tr.date);
          var ex = Math.max(sx + 24, xOf(tr.endDate || tr.date));
          var rowY = 8 + (idx % 2) * 22;
          return '<rect class="tx-band" x="' + sx.toFixed(1) + '" y="' + rowY + '" width="' + Math.min(PW, ex - sx).toFixed(1) + '" height="17" rx="4" />' +
            '<text class="tx-label" x="' + (sx + 6).toFixed(1) + '" y="' + (rowY + 12) + '">' + esc(tr.category) + '</text>';
        }).join('') +
      '</g>';
    }

    var placedLabels = [];
    var seriesSvg = selected.map(function (code, idx) {
      var def = D.METRIC_DEFS.find(function (m) { return m.code === code; }) || { title: code, kind: 'numeric' };
      var color = palette[idx % palette.length];
      var pts = p.labs.filter(function (l) { return l.code === code; }).sort(function (a, b) {
        return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
      });
      if (!pts.length) return '';
      var vals = pts.map(function (x) { return x.value; });
      var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      var span = mx - mn || 1;
      var coords = pts.map(function (pt) {
        var x = xOf(pt.date);
        var y = MT + PH - ((pt.value - mn) / span) * (PH - 16) - 8;
        return [x, y, pt];
      });
      var pathEl = (def.kind === 'numeric' && coords.length >= 2)
        ? '<path class="line" data-code="' + esc(code) + '" d="' + smoothPath(coords) + '" stroke="' + color + '" />'
        : '';
      var dots = coords.map(function (c, i) {
        var label = '';
        if (i === coords.length - 1) {
          var lx = Math.min(CW - MR - 84, c[0] + 7);
          var ly = c[1] - 8;
          while (placedLabels.some(function (pl) { return Math.abs(pl.x - lx) < 110 && Math.abs(pl.y - ly) < 18; })) {
            ly -= 18;
          }
          placedLabels.push({ x: lx, y: ly });
          label = '<text class="delta-tag" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '">' + esc(def.title.split(' ')[0] + ' ' + c[2].value) + '</text>';
        }
        return '<circle class="pt" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="5" fill="' + color + '" data-action="pin-point" data-id="' + esc(c[2].id) + '" />' + label;
      }).join('');
      return pathEl + dots;
    }).join('');

    var checkboxes = D.METRIC_DEFS.map(function (m) {
      var chk = selected.indexOf(m.code) >= 0 ? 'checked' : '';
      return '<label style="display:inline-flex;align-items:center;gap:4px;font-size:12.5px"><input type="checkbox" class="metric-toggle" value="' + esc(m.code) + '" ' + chk + ' />' + esc(m.title) + '</label>';
    }).join('');

    var pinnedHtml = '';
    if (state.pinnedPoint) {
      var pt = p.labs.find(function (l) { return l.id === state.pinnedPoint; });
      if (pt) {
        pinnedHtml = '<div class="card accent" style="margin-top:12px"><strong>已固定节点：</strong>' +
          esc(pt.code.toUpperCase() + ' = ' + pt.value + ' ' + pt.unit + '（' + pt.date + ' · ' + pt.org + ' · 来源：' + pt.source + '）') +
          ' <button type="button" class="btn sm" data-nav="metrics">回源查看指标卡</button></div>';
      }
    }

    return '<div class="card" style="margin-bottom:12px">' +
      '<h2>一图秀 · 脾脏缩脾、血象与症状负荷归一化时间轴</h2>' +
      '<p class="muted">每条曲线按全期 min/max 独立归一化，同屏观察 JAK 抑制剂缩脾（脾脏长径）、Hb/PLT 波动与 MPN-SAF TSS 离散节点；开关顶部泳道不改变数值曲线坐标。</p>' +
      '<div class="chart-controls">' + checkboxes + '</div>' +
      '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600">' +
        '<input type="checkbox" id="toggle-tx-lane" ' + (state.showTxLane ? 'checked' : '') + ' /> 显示顶部 JAK 抑制剂/输血/移植评估泳道（开关不改变数值曲线坐标）' +
      '</label>' +
      '</div>' +
      '<div class="chart-wrap">' +
        '<svg class="chart" id="timeline-svg" viewBox="0 0 ' + CW + ' ' + CH + '" role="img" aria-label="多指标时间轴">' +
          gridLines +
          '<line class="axis" x1="' + ML + '" y1="' + (MT + PH) + '" x2="' + (CW - MR) + '" y2="' + (MT + PH) + '" />' +
          txLayer + seriesSvg +
        '</svg>' +
      '</div>' + pinnedHtml;
  }

  function renderCare(p) {
    var folds = (p.treatments || []).map(function (t) {
      var open = Boolean(state.expandedFolds[t.id]);
      return '<div class="fold-card">' +
        '<button type="button" class="fold-head" data-action="toggle-fold" data-id="' + esc(t.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
          '<span>' + esc(t.date + ' · ' + t.title) + '</span>' +
          '<span class="pill accent">' + esc(t.status) + (open ? ' ▲' : ' ▼') + '</span>' +
        '</button>' +
        '<div class="fold-body" ' + (open ? '' : 'hidden') + '>' +
          '<p><strong>类别：</strong>' + esc(t.category) + ' · <strong>机构：</strong>' + esc(t.org) + '</p>' +
          '<p>' + esc(t.detail) + '</p>' +
          '<p class="muted">双安全红线：严禁骤停芦可替尼（防撤药综合征反跳）；血小板分层调量或 Allo-HSCT 移植桥接时机，这一句需要问你的医生。</p>' +
        '</div>' +
      '</div>';
    }).join('');

    var qRows = sharedOnly(p.questions).map(function (q) {
      return '<li><strong>' + esc(q.date || '待问') + '</strong>：' + esc(q.text) + ' <span class="pill">' + esc(q.answered ? '已沟通' : '待提问') + '</span></li>';
    }).join('');

    return '<div class="grid two">' +
      '<div class="card"><h2>JAK 抑制剂、贫血支持与 Allo-HSCT 移植评估折叠卡（32号规范）</h2>' + folds +
        '<form id="form-treatment" style="margin-top:12px">' +
          '<div class="form-row">' +
            '<label class="field">事件/用药名称<input name="title" required placeholder="例如：芦可替尼 15mg BID 复诊核对或红细胞输血 2U" /></label>' +
            '<label class="field">开始日期<input name="date" type="date" value="2026-11-27" required /></label>' +
          '</div>' +
          '<label class="field" style="margin-bottom:8px">说明<input name="detail" required placeholder="记录 PLT 分层核对、输血后 Hb 或 HLA 移植评估进展" /></label>' +
          '<button type="submit" class="btn primary">保存治疗/随访事件</button>' +
        '</form>' +
      '</div>' +
      '<div class="card"><h2>就诊待问医生清单（自动排除私密记录）</h2>' +
        '<ul>' + (qRows || '<li class="muted">暂无待问问题</li>') + '</ul>' +
        '<form id="form-question" style="margin-top:10px">' +
          '<label class="field" style="margin-bottom:8px">新增待问医生问题<input name="text" required placeholder="例如：当前 PLT 水平下芦可替尼剂量是否需要调整？" /></label>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="submit" class="btn primary">保存问题</button>' +
            '<button type="button" class="btn soft" data-action="ask-ai-questions">带入 AI 对话草稿</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';
  }

  function renderClinical(p) {
    var pool = D.FICTIONAL_TRIALS.concat(D.REAL_SAMPLE_TRIALS || []);
    var meta = D.SNAPSHOT_META || {};
    var poolHeader = '<div class="card" style="margin-bottom:12px">' +
      '<strong>候选池口径声明：</strong>已载 ' + pool.length + ' 条（含 ' + D.FICTIONAL_TRIALS.length + ' 条示例）/ 快照 ' + (meta.recordCount || 0) + ' 条 · 相关 ' + (meta.relevant || 0) + ' 条 · 非全库扫描 · 快照日期 ' + esc(meta.snapshotDate || '未采集') +
      (meta.recordCount > 0 && meta.relevant === 0 ? ' · <span class="pill warn">相关 0 不代表「没有研究」，检索词命中才进池、通道召回有限</span>' : '') +
    '</div>';

    var subtabs = '<nav class="subnav" role="tablist" aria-label="临床研究子页面">' +
      [['match', '③ 登记字段匹配'], ['search', '② 条件检索'], ['saved', '④ 收藏与跟进']].map(function (item) {
        var isSel = state.clinicalSub === item[0];
        return '<button type="button" role="tab" aria-selected="' + isSel + '" class="subnav-btn' + (isSel ? ' active' : '') + '" data-clinical-sub="' + item[0] + '">' + item[1] + '</button>';
      }).join('') +
    '</nav>';

    if (state.clinicalSub === 'match') {
      var profileCard = '<div class="card accent" style="margin-bottom:12px">' +
        '<h3>① 已确认建档字段（仅用已确认事实，待确认按 0 计）</h3>' +
        '<p class="muted">记录摘要：' + esc(p.meta.conditionNote || '待确认') + ' ｜ 骨髓病理：' + esc(p.meta.pathologyConfirmed || '待确认') + ' ｜ 基因检测：' + esc(p.meta.genomicStatus || '待确认') + '</p>' +
        '<label style="font-size:12.5px"><input type="checkbox" id="pref-interventional" ' + (state.preferInterventionalOnly ? 'checked' : '') + ' /> 偏好干预性研究排前（仅影响排序，不改变符合度分数）</label>' +
      '</div>';

      var facts = {
        conditionNote: p.meta.conditionNote,
        pathologyConfirmed: p.meta.pathologyConfirmed,
        genomicStatus: p.meta.genomicStatus,
        preferInterventional: p.meta.preferInterventional
      };

      var scored = pool.filter(function (t) { return !state.dismissedTrials[t.trialKey]; }).map(function (t) {
        return { trial: t, res: global.TrialMatch.matchTrial(facts, t) };
      });
      if (state.preferInterventionalOnly) {
        scored.sort(function (a, b) {
          var ai = /interventional/i.test(a.trial.studyType) ? 0 : 1;
          var bi = /interventional/i.test(b.trial.studyType) ? 0 : 1;
          return ai - bi;
        });
      }

      var cards = scored.map(function (item) {
        var t = item.trial, r = item.res;
        var scoreVal = r.pct === null ? '待补充' : (r.pct + '%');
        var tierLabel = r.tier === 'high' ? '字段都对得上' : (r.tier === 'medium' ? '部分对得上' : (r.tier === 'low' ? '仅少量对得上' : '待补充'));
        var evHtml = r.evidence.map(function (ev) {
          var icon = ev.status === 'match' ? '✓' : (ev.status === 'mismatch' ? '✕' : '?');
          return '<li><strong>' + icon + ' ' + esc(ev.label) + '</strong>：记录里是「' + esc(ev.patientValue) + '」（' + esc(ev.source) + '）· 条件要求：' + esc(ev.requirement) + '</li>';
        }).join('');
        var isSaved = (p.savedTrials || []).some(function (s) { return s.trialKey === t.trialKey; });
        return '<div class="trial-card">' +
          '<div class="trial-head">' +
            '<div class="score-box"><div class="score">' + esc(scoreVal) + '</div><div class="score-sub">登记字段符合度 · ' + esc(tierLabel) + '</div></div>' +
            '<div style="flex:1;min-width:220px">' +
              '<strong>' + esc(t.title) + '</strong>' +
              '<div class="denom">' + esc(r.denomText) + '</div>' +
              '<div class="muted">' + esc(t.studyType + ' · ' + t.status + ' · ' + (t.country || '未标注')) + '</div>' +
            '</div>' +
          '</div>' +
          '<ul style="margin:6px 0 8px;padding-left:18px;font-size:12.5px">' + evHtml + '</ul>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="btn sm primary" data-action="save-trial" data-key="' + esc(t.trialKey) + '">' + (isSaved ? '已收藏' : '收藏并跟进') + '</button>' +
            '<button type="button" class="btn sm" data-action="ask-ai-trial" data-key="' + esc(t.trialKey) + '">带入 AI 就诊提问</button>' +
            '<button type="button" class="btn sm" data-action="open-url" data-url="' + esc(t.sourceUrl) + '">官方登记页 ↗</button>' +
            '<button type="button" class="btn sm" data-action="dismiss-trial" data-key="' + esc(t.trialKey) + '">忽略此条</button>' +
          '</div>' +
        '</div>';
      }).join('');
      return poolHeader + subtabs + profileCard + cards;
    }

    if (state.clinicalSub === 'search') {
      var kw = state.searchKw.trim().toLowerCase();
      var filtered = pool.filter(function (t) {
        if (state.searchType !== 'ALL' && t.studyType !== state.searchType) return false;
        if (!kw) return true;
        return (t.title + ' ' + t.trialKey + ' ' + (t.country || '')).toLowerCase().indexOf(kw) >= 0;
      });
      return poolHeader + subtabs +
        '<div class="card" style="margin-bottom:12px"><div class="form-row">' +
          '<label class="field">关键词<input id="trial-kw" value="' + esc(state.searchKw) + '" placeholder="例如：Myelofibrosis / Ruxolitinib / Momelotinib" /></label>' +
          '<label class="field">研究类型<select id="trial-type"><option value="ALL">全部</option><option value="Interventional">Interventional</option><option value="Observational">Observational</option></select></label>' +
        '</div></div>' +
        filtered.map(function (t) {
          return '<div class="trial-card"><strong>' + esc(t.title) + '</strong><div class="muted">' + esc(t.trialKey + ' · ' + t.studyType + ' · ' + t.status) + '</div></div>';
        }).join('');
    }

    var saved = p.savedTrials || [];
    return poolHeader + subtabs + (saved.length ? saved.map(function (s) {
      return '<div class="trial-card"><strong>' + esc(s.title) + '</strong><div class="muted">' + esc(s.trialKey + ' · 收藏于 ' + s.savedAt) + '</div></div>';
    }).join('') : '<div class="card"><p class="muted">暂无收藏的临床研究，请在「③ 登记字段匹配」中点击收藏。</p></div>');
  }

  function renderMind(p) {
    var subtabs = '<nav class="subnav" role="tablist" aria-label="照护与随访子页面">' +
      [['feel', '随访手记（含私密）'], ['coping', '用药与日常安全要点']].map(function (item) {
        var isSel = state.mindSub === item[0];
        return '<button type="button" role="tab" aria-selected="' + isSel + '" class="subnav-btn' + (isSel ? ' active' : '') + '" data-mind-sub="' + item[0] + '">' + item[1] + '</button>';
      }).join('') +
    '</nav>';

    if (state.mindSub === 'feel') {
      var list = (p.journal || []).map(function (j) {
        return '<li><strong>' + esc(j.date) + '</strong>（' + esc(j.mood) + '）' + (j.is_private ? '<span class="pill warn">仅自己可见·不进AI</span>' : '<span class="pill ok">可共享</span>') + '<p style="margin:4px 0">' + esc(j.note) + '</p></li>';
      }).join('');
      return subtabs + '<div class="grid two">' +
        '<div class="card"><h2>记录今日体感与症状变化</h2>' +
          '<form id="form-journal">' +
            '<div class="form-row">' +
              '<label class="field">状态<select name="mood"><option>平稳安心</option><option>稳步好转</option><option>乏力或早饱</option><option>需要沟通</option></select></label>' +
              '<label class="field">隐私边界<select name="is_private"><option value="0">允许整理到就诊草稿</option><option value="1">私密仅自己可见</option></select></label>' +
            '</div>' +
            '<label class="field" style="margin-bottom:8px">内容<textarea name="note" rows="3" required placeholder="记录早饱、盗汗、骨痛、输血后体感或服药依从情况"></textarea></label>' +
            '<button type="submit" class="btn primary">保存手记</button>' +
          '</form>' +
        '</div>' +
        '<div class="card"><h2>历史手记</h2><ul>' + (list || '<li class="muted">暂无记录</li>') + '</ul></div>' +
      '</div>';
    }

    return subtabs + '<div class="card"><h2>PMF 长期照护与双安全红线要点</h2>' +
      '<ul>' +
        '<li><strong>严禁骤停芦可替尼</strong>：外出或住院交接时提前备足药量，漏服或需减停前先与血液科主诊医生确认阶梯减量方案，防止撤药综合征反跳。</li>' +
        '<li><strong>血小板分层核对与出血观察</strong>：定期复查血常规，留意牙龈渗血、皮肤瘀斑或黑便；PLT < 100 或 < 50 时及时反馈医生调整剂量。</li>' +
        '<li><strong>贫血输血与感染防护</strong>：记录每次红细胞输注日期与铁蛋白水平；伴中性粒细胞偏低或脾大者注意手卫生与腹部保护，避免剧烈撞击左上腹。</li>' +
      '</ul></div>';
  }

  function renderReports(p) {
    var subtabs = '<nav class="subnav" role="tablist" aria-label="报告与设置子页面">' +
      [['archive', '资料档案'], ['import', 'MinerU 导入解析'], ['settings', '目录与设置']].map(function (item) {
        var isSel = state.reportsSub === item[0];
        return '<button type="button" role="tab" aria-selected="' + isSel + '" class="subnav-btn' + (isSel ? ' active' : '') + '" data-reports-sub="' + item[0] + '">' + item[1] + '</button>';
      }).join('') +
    '</nav>';

    if (state.reportsSub === 'archive') {
      var reps = p.reports || p.documents || [];
      var rows = reps.map(function (r) {
        var title = r.title || r.name || '未命名';
        return '<tr><td>' + esc(title) + '</td><td>' + esc(r.date) + '</td><td>' + esc(r.type) + '</td><td><span class="pill ok">' + esc(r.status) + '</span></td></tr>';
      }).join('');
      return subtabs + '<div class="card"><h2>已归档报告</h2><div class="table-wrap"><table><thead><tr><th>文件名</th><th>日期</th><th>类型</th><th>状态</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }

    if (state.reportsSub === 'import') {
      var candHtml = state.importCandidates.length ? state.importCandidates.map(function (c, i) {
        return '<tr><td>' + esc(c.code || c.category || '指标') + '</td><td>' + esc(c.value || c.result || '') + '</td><td>' + esc(c.date || '') + '</td><td><input type="checkbox" class="cand-pick" data-idx="' + i + '" checked /></td></tr>';
      }).join('') : '<tr><td colspan="4" class="muted">上传血常规化验单、骨髓活检、基因测序或脾脏超声 PDF 后，将在此展示 MinerU 提取的候选事实（待确认入库）。</td></tr>';

      return subtabs + '<div class="card" style="margin-bottom:14px">' +
        '<h2>MinerU 全链路报告解析（单文件上限 32MB）</h2>' +
        '<p class="muted">支持 PDF 与图片（JPG/PNG），解析结果先进入候选池核对，确认后写入本地 SQLite。</p>' +
        '<form id="form-upload">' +
          '<input type="file" id="upload-file" accept=".pdf,.png,.jpg,.jpeg" /> ' +
          '<button type="submit" class="btn primary">上传并解析</button>' +
        '</form>' +
      '</div>' +
      '<div class="card"><h2>解析候选池</h2>' +
        '<div class="table-wrap"><table><thead><tr><th>项目</th><th>提取值/摘要</th><th>日期</th><th>确认</th></tr></thead><tbody>' + candHtml + '</tbody></table></div>' +
        (state.importCandidates.length ? '<button type="button" class="btn primary" data-action="commit-import" style="margin-top:10px">确认入库</button>' : '') +
      '</div>';
    }

    return subtabs + '<div class="card">' +
      '<h2>本机数据目录与系统设置</h2>' +
      '<p>当前数据目录：<code>' + esc(state.dataDir || '未挂载（演示内存模式）') + '</code></p>' +
      '<form id="form-datadir">' +
        '<div class="form-row"><label class="field">指定数据目录路径<input name="dir" value="' + esc(state.dataDir || '') + '" placeholder="/Users/yourname/myelofibrosis-data" /></label></div>' +
        '<button type="submit" class="btn primary">挂载数据目录</button>' +
      '</form>' +
    '</div>';
  }

  function renderMain() {
    var main = document.getElementById('main');
    if (!main) return;
    var p = currentProfile();
    var html = '';
    if (state.page === 'dashboard') html = renderDashboard(p);
    else if (state.page === 'workup') html = renderWorkup(p);
    else if (state.page === 'metrics') html = renderMetrics(p);
    else if (state.page === 'timeline') html = renderTimeline(p);
    else if (state.page === 'care') html = renderCare(p);
    else if (state.page === 'clinical') html = renderClinical(p);
    else if (state.page === 'mind') html = renderMind(p);
    else if (state.page === 'reports') html = renderReports(p);

    main.innerHTML = html;
    renderNav();
    updateChrome();
    if (global.StylePicker && state.page === 'dashboard') {
      var slot = document.getElementById('style-picker-slot');
      if (slot && typeof global.StylePicker.mount === 'function') global.StylePicker.mount(slot);
    }
  }

  function openModal(title, bodyHtml) {
    var root = document.getElementById('modal-root');
    if (!root) return;
    root.hidden = false;
    root.innerHTML = '<div class="modal-backdrop" data-action="close-modal">' +
      '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '" onclick="event.stopPropagation()">' +
        '<div class="modal-head"><h3>' + esc(title) + '</h3><button type="button" class="btn sm" data-action="close-modal">关闭</button></div>' +
        '<div class="modal-body">' + bodyHtml + '</div>' +
      '</div></div>';
  }

  function closeModal() {
    var root = document.getElementById('modal-root');
    if (!root) return;
    root.hidden = true;
    root.innerHTML = '';
  }

  function openProfilesModal() {
    var cards = Object.keys(state.profiles).map(function (k) {
      var pr = state.profiles[k];
      var active = k === state.activeProfileKey;
      return '<div class="card" style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px">' +
        '<div><strong>' + esc(pr.name) + '</strong> ' + (pr.is_demo ? '<span class="pill warn">示例</span>' : '<span class="pill ok">真实</span>') +
        '<div class="muted">' + esc(pr.tag || (pr.meta && pr.meta.stageLabel) || '') + '</div></div>' +
        '<button type="button" class="btn sm ' + (active ? 'primary' : '') + '" data-action="switch-profile" data-key="' + esc(k) + '">' + (active ? '当前使用' : '切换') + '</button>' +
      '</div>';
    }).join('');

    var createForm = '<hr /><h4>新建真实患者档案</h4>' +
      '<form id="form-new-profile">' +
        '<div class="form-row">' +
          '<label class="field">姓名/称呼<input name="name" required placeholder="例如：李先生" /></label>' +
          '<label class="field">基因与病程摘要<input name="stageLabel" required placeholder="例如：JAK2 V617F 阳性 MF-2 级" /></label>' +
        '</div>' +
        '<button type="submit" class="btn primary">创建并切换档案</button>' +
      '</form>';
    openModal('切换或新建档案', cards + createForm);
  }

  async function hydrateFromApi() {
    var data = await apiGet('/api/bootstrap');
    if (!data || !data.ok) return;
    if (data.dataDir) state.dataDir = data.dataDir;
    if (data.profiles && Object.keys(data.profiles).length) {
      state.profiles = data.profiles;
      if (data.activeProfileKey && state.profiles[data.activeProfileKey]) {
        state.activeProfileKey = data.activeProfileKey;
      }
    }
    if (Array.isArray(data.realSampleTrials) && data.realSampleTrials.length) {
      D.REAL_SAMPLE_TRIALS = data.realSampleTrials;
    }
    if (data.snapshotMeta) D.SNAPSHOT_META = data.snapshotMeta;
    renderMain();
  }

  document.addEventListener('click', async function (e) {
    var navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      var target = navBtn.getAttribute('data-nav');
      if (ROUTES.indexOf(target) >= 0) {
        state.page = target;
        if (navBtn.getAttribute('data-action') === 'open-settings') {
          state.reportsSub = 'settings';
        }
        renderMain();
        return;
      }
    }

    var clinBtn = e.target.closest('[data-clinical-sub]');
    if (clinBtn) { state.clinicalSub = clinBtn.getAttribute('data-clinical-sub'); renderMain(); return; }

    var repBtn = e.target.closest('[data-reports-sub]');
    if (repBtn) { state.reportsSub = repBtn.getAttribute('data-reports-sub'); renderMain(); return; }

    var mindBtn = e.target.closest('[data-mind-sub]');
    if (mindBtn) { state.mindSub = mindBtn.getAttribute('data-mind-sub'); renderMain(); return; }

    var actEl = e.target.closest('[data-action]');
    if (!actEl) return;
    var act = actEl.getAttribute('data-action');

    if (act === 'close-modal') { closeModal(); return; }
    if (act === 'open-profiles') { openProfilesModal(); return; }
    if (act === 'switch-profile') {
      var key = actEl.getAttribute('data-key');
      if (state.profiles[key]) {
        state.activeProfileKey = key;
        await apiPost('/api/profile/select', { profileKey: key });
        closeModal();
        renderMain();
        toast('已切换至：' + state.profiles[key].name);
      }
      return;
    }
    if (act === 'toggle-font') {
      var isLarge = document.body.classList.toggle('large');
      actEl.setAttribute('aria-pressed', isLarge ? 'true' : 'false');
      return;
    }
    if (act === 'flip-card') {
      var code = actEl.getAttribute('data-code');
      state.flippedCards[code] = !state.flippedCards[code];
      actEl.setAttribute('aria-pressed', state.flippedCards[code] ? 'true' : 'false');
      return;
    }
    if (act === 'toggle-fold') {
      var fid = actEl.getAttribute('data-id');
      state.expandedFolds[fid] = !state.expandedFolds[fid];
      renderMain();
      return;
    }
    if (act === 'pin-point') {
      state.pinnedPoint = actEl.getAttribute('data-id');
      renderMain();
      return;
    }
    if (act === 'pick-data-dir') {
      state.page = 'reports';
      state.reportsSub = 'settings';
      renderMain();
      return;
    }
    if (act === 'about') {
      openModal('关于小髓纤宝 MfPal', '<p>小髓纤宝（MfPal）是小 X 宝罕见病社区工作台家族成员，面向原发性骨髓纤维化（PMF · JAK2/CALR/MPL）患者及照护者。</p><p class="muted">严格遵循第①层客观事实与第②层患者向解释边界，不输出诊断结论或风险定级。</p>');
      return;
    }
    if (act === 'ask-ai-summary') {
      var p = currentProfile();
      sendAgentDraft('病程与安全核对摘要', '当前档案：' + p.name + '（' + p.meta.stageLabel + '）\n基因/病理：' + p.meta.conditionNote + '\n请帮我梳理下次血液科复诊需要核对的 PLT 分层调量、严禁骤停芦可替尼及脾脏/贫血随访问题。');
      return;
    }
    if (act === 'ask-ai-questions') {
      var qs = sharedOnly(currentProfile().questions).map(function (q, i) { return (i + 1) + '. ' + q.text; }).join('\n');
      sendAgentDraft('就诊待问医生清单', qs || '暂无待问问题');
      return;
    }
    if (act === 'save-trial') {
      var tk = actEl.getAttribute('data-key');
      var pool = D.FICTIONAL_TRIALS.concat(D.REAL_SAMPLE_TRIALS || []);
      var found = pool.find(function (t) { return t.trialKey === tk; });
      if (found) {
        var prof = currentProfile();
        prof.savedTrials = prof.savedTrials || [];
        if (!prof.savedTrials.some(function (s) { return s.trialKey === tk; })) {
          prof.savedTrials.push({ trialKey: found.trialKey, title: found.title, savedAt: '2026-11-27' });
        }
        renderMain();
        toast('已收藏研究：' + tk);
      }
      return;
    }
    if (act === 'dismiss-trial') {
      state.dismissedTrials[actEl.getAttribute('data-key')] = true;
      renderMain();
      return;
    }
    if (act === 'ask-ai-trial') {
      var keyT = actEl.getAttribute('data-key');
      sendAgentDraft('临床研究咨询问题', '请帮我结合当前档案，整理关于临床研究 ' + keyT + ' 的就诊询问要点。');
      return;
    }
    if (act === 'open-url') {
      openExternalUrl(actEl.getAttribute('data-url'));
      return;
    }
    if (act === 'view-report') {
      toast('已定位报告：' + actEl.getAttribute('data-title'));
      return;
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'toggle-tx-lane') {
      state.showTxLane = e.target.checked;
      renderMain();
      return;
    }
    if (e.target.classList.contains('metric-toggle')) {
      var boxes = Array.prototype.slice.call(document.querySelectorAll('.metric-toggle:checked')).map(function (el) { return el.value; });
      if (boxes.length > MAX_CHART_METRICS) {
        e.target.checked = false;
        toast('一图秀最多同时叠加 ' + MAX_CHART_METRICS + ' 项指标');
        return;
      }
      state.selectedMetrics = boxes.length ? boxes : ['spleen_cm'];
      renderMain();
      return;
    }
    if (e.target.id === 'pref-interventional') {
      state.preferInterventionalOnly = e.target.checked;
      renderMain();
      return;
    }
    if (e.target.id === 'trial-type') {
      state.searchType = e.target.value;
      renderMain();
      return;
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'trial-kw') {
      state.searchKw = e.target.value;
      renderMain();
    }
  });

  document.addEventListener('submit', async function (e) {
    var form = e.target;
    if (!form || !form.id) return;
    e.preventDefault();
    var fd = new FormData(form);
    var p = currentProfile();

    if (form.id === 'form-lab') {
      var code = fd.get('code');
      var def = D.METRIC_DEFS.find(function (m) { return m.code === code; }) || { unit: '' };
      var row = {
        id: 'lab-' + Date.now(),
        code: code,
        value: Number(fd.get('value')),
        unit: def.unit,
        date: fd.get('date'),
        org: fd.get('org'),
        method: '录入',
        refRange: def.refRange || '',
        source: '手工录入'
      };
      p.labs.push(row);
      await apiPost('/api/labs', Object.assign({ profileKey: p.profileKey }, row));
      renderMain();
      toast('已保存指标记录');
      return;
    }

    if (form.id === 'form-workup') {
      var wRow = {
        id: 'w-' + Date.now(),
        date: fd.get('date'),
        category: fd.get('category'),
        title: fd.get('title'),
        status: fd.get('status'),
        result: fd.get('result'),
        source: fd.get('source')
      };
      p.workups.unshift(wRow);
      await apiPost('/api/workups', Object.assign({ profileKey: p.profileKey }, wRow));
      renderMain();
      toast('已保存检查记录');
      return;
    }

    if (form.id === 'form-treatment') {
      var tRow = {
        id: 'tx-' + Date.now(),
        kind: 'jak',
        date: fd.get('date'),
        endDate: fd.get('date'),
        title: fd.get('title'),
        category: '治疗与随访',
        org: '本院',
        status: '已记录',
        detail: fd.get('detail')
      };
      p.treatments.unshift(tRow);
      state.expandedFolds[tRow.id] = true;
      await apiPost('/api/treatments', Object.assign({ profileKey: p.profileKey }, tRow));
      renderMain();
      toast('已保存治疗/随访事件');
      return;
    }

    if (form.id === 'form-question') {
      var qRow = { id: 'q-' + Date.now(), date: '2026-11-27', text: fd.get('text'), answered: false };
      p.questions.push(qRow);
      await apiPost('/api/questions', Object.assign({ profileKey: p.profileKey }, qRow));
      renderMain();
      toast('已保存待问问题');
      return;
    }

    if (form.id === 'form-journal') {
      var jRow = { id: 'j-' + Date.now(), date: '2026-11-27', mood: fd.get('mood'), note: fd.get('note'), is_private: fd.get('is_private') === '1' };
      p.journal = p.journal || [];
      p.journal.unshift(jRow);
      renderMain();
      toast('已保存手记');
      return;
    }

    if (form.id === 'form-new-profile') {
      var name = String(fd.get('name') || '').trim();
      var stageLabel = String(fd.get('stageLabel') || '').trim();
      var newKey = 'mf-u-' + Date.now();
      var created = {
        profileKey: newKey,
        name: name,
        tag: stageLabel,
        is_demo: 0,
        createdOn: '2026-11-27',
        meta: {
          stageLabel: stageLabel,
          subtypeNote: '自建真实档案',
          conditionNote: stageLabel,
          pathologyConfirmed: '待补充骨髓活检 MF-0~3 分级记录',
          genomicStatus: '待补充 JAK2/CALR/MPL 与 ASXL1 基因记录',
          preferInterventional: false
        },
        actionPlan: ['建议上传骨髓病理、基因测序或脾脏超声报告，或手工录入最近一次血象指标。'],
        workups: [], labs: [], treatments: [], timeline: [], questions: [], documents: [], reports: [], savedTrials: [], journal: []
      };
      state.profiles[newKey] = created;
      state.activeProfileKey = newKey;
      await apiPost('/api/profiles', created);
      closeModal();
      renderMain();
      toast('已创建并切换至：' + name);
      return;
    }

    if (form.id === 'form-datadir') {
      var dir = String(fd.get('dir') || '').trim();
      var res = await apiPost('/api/data-dir', { dir: dir });
      state.dataDir = (res && res.dataDir) || dir;
      renderMain();
      toast('数据目录已更新');
      return;
    }

    if (form.id === 'form-upload') {
      var fileInput = document.getElementById('upload-file');
      var file = fileInput && fileInput.files && fileInput.files[0];
      if (!file) { toast('请先选择文件'); return; }
      var MAX_UPLOAD_BYTES = 32 * 1024 * 1024;
      if (file.size > MAX_UPLOAD_BYTES) { fileInput.value = ''; render(); toast('文件超过 32MB 限制'); return; }
      toast('已提交解析：' + file.name);
      return;
    }
  });

  function render() { return renderMain(); }
  global.MF_APP = { state: state, render: renderMain };
  renderMain();
  hydrateFromApi();
})(typeof window !== 'undefined' ? window : globalThis);

/* ── 开发版数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__";
  if (location.protocol === 'file:') return;
  var resolvedBase = (apiBase && apiBase !== "__" + "API_BASE__") ? apiBase : (location.pathname.indexOf('/myelofibrosis') === 0 ? '/api/myelofibrosis' : '');
  window.MF_API_BASE = resolvedBase;
  fetch(resolvedBase + '/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(function (b) {
    if (!b || !b.profiles) return;
    var app = window.MF_APP;
    if (b.snapshotMeta) window.DEMO_DATA.SNAPSHOT_META = b.snapshotMeta;
    if (Array.isArray(b.realSampleTrials)) window.DEMO_DATA.REAL_SAMPLE_TRIALS = b.realSampleTrials;
    if (app && app.state) {
      app.state.profiles = b.profiles;
      if (b.dataDir) {
        app.state.dataDir = b.dataDir;
        app.state.dataDirSource = b.dataDirPersisted ? 'sqlite' : 'host';
      }
      if (!app.state.profiles[app.state.activeProfileKey]) {
        var keys = Object.keys(app.state.profiles);
        if (keys.length) app.state.activeProfileKey = keys[0];
      }
      app.render();
    }
  }).catch(function (e) {
    console.warn('[myelofibrosis] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e));
  });
})();
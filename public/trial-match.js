/* 35 号 · 临床试验展示层粗筛纯函数（小髓纤宝 · 原发性骨髓纤维化 PMF）
 * 规则：
 * 1. 可被 Node new Function 直接加载（无 ESM import/export 语法）；
 * 2. 仅从患者已确认档案字段与试验快照真实字段（title/studyType）对照；
 * 3. 待确认字段按 0 计（不送分），可对照项 < 2 不给百分数（返回 pct: null）；
 * 4. 证据链三态（match / mismatch / unknown），mismatch(✕) 与 unknown(?) 排在前面。
 */
(function (global) {
  'use strict';

  var MF_TITLE_RE = /(myelofibrosis|pmf|mpn|myeloproliferative|ruxolitinib|momelotinib|fedratinib|pacritinib|pelabresib|jak2|calr|骨髓纤维化|芦可替尼|莫美洛替尼)/i;
  var STRICT_MF_RE = /(myelofibrosis|pmf|骨髓纤维化)/i;
  var INTERVENTIONAL_RE = /interventional|干预/i;
  var OBSERVATIONAL_RE = /observational|观察/i;

  function normText(v) {
    return String(v == null ? '' : v).trim();
  }

  function statusRank(s) {
    if (s === 'mismatch') return 0;
    if (s === 'unknown') return 1;
    return 2;
  }

  function matchTrial(profileFacts, trial) {
    var facts = profileFacts && typeof profileFacts === 'object' ? profileFacts : {};
    var title = normText(trial && trial.title);
    var studyType = normText(trial && trial.studyType);
    var evidence = [];

    // 1. 疾病范围对照
    var conditionNote = normText(facts.conditionNote);
    if (!conditionNote) {
      evidence.push({
        label: '疾病范围对照',
        status: 'unknown',
        patientValue: '档案未填写已确认骨髓病理/基因记录',
        requirement: title || '研究标题未标明',
        source: '档案基础字段 · 待确认'
      });
    } else if (STRICT_MF_RE.test(title) || (MF_TITLE_RE.test(title) && /骨髓纤维化|PMF|Myelofibrosis|JAK2|CALR|MPL|芦可替尼|莫美洛替尼/i.test(conditionNote))) {
      evidence.push({
        label: '疾病范围对照',
        status: 'match',
        patientValue: conditionNote,
        requirement: '标题命中 PMF / JAK 抑制剂研究范围',
        source: '已确认临床记录'
      });
    } else {
      evidence.push({
        label: '疾病范围对照',
        status: 'mismatch',
        patientValue: conditionNote,
        requirement: title ? ('标题「' + title.slice(0, 48) + '」未见 PMF 相关关键词') : '研究标题缺失',
        source: '已确认临床记录'
      });
    }

    // 2. 研究类型对照
    var preferInterventional = facts.preferInterventional;
    if (preferInterventional === undefined || preferInterventional === null || !studyType) {
      evidence.push({
        label: '研究类型对照',
        status: 'unknown',
        patientValue: preferInterventional == null ? '未设定是否优先干预性研究' : String(preferInterventional),
        requirement: studyType || '研究类型字段缺失（条目无法结构化）',
        source: '患者偏好 / 快照 studyType'
      });
    } else if ((preferInterventional && INTERVENTIONAL_RE.test(studyType)) || (!preferInterventional && OBSERVATIONAL_RE.test(studyType))) {
      evidence.push({
        label: '研究类型对照',
        status: 'match',
        patientValue: preferInterventional ? '关注干预性治疗研究' : '关注观察性/随访研究',
        requirement: studyType,
        source: '快照 studyType'
      });
    } else {
      evidence.push({
        label: '研究类型对照',
        status: 'mismatch',
        patientValue: preferInterventional ? '关注干预性治疗研究' : '关注观察性/随访研究',
        requirement: studyType,
        source: '快照 studyType'
      });
    }

    // 3. 骨髓纤维化分级记录对照
    var pathologyConfirmed = normText(facts.pathologyConfirmed);
    if (!pathologyConfirmed) {
      evidence.push({
        label: '骨髓纤维化分级记录',
        status: 'unknown',
        patientValue: '待确认（尚未登记骨髓活检 MF-0~3 分级依据）',
        requirement: '临床研究通常要求明确的骨髓活检纤维化分级证据',
        source: '溯源与检查记录 · 待确认'
      });
    } else if (/已确认|骨髓纤维化|PMF|MF-[0-3]|JAK2|CALR|MPL|芦可替尼/.test(pathologyConfirmed)) {
      evidence.push({
        label: '骨髓纤维化分级记录',
        status: 'match',
        patientValue: pathologyConfirmed,
        requirement: '具备已确认骨髓活检与 MF 分级依据（具体入排以方案为准）',
        source: '溯源与检查记录'
      });
    } else {
      evidence.push({
        label: '骨髓纤维化分级记录',
        status: 'mismatch',
        patientValue: pathologyConfirmed,
        requirement: '需明确 PMF 相关骨髓病理依据',
        source: '溯源与检查记录'
      });
    }

    // 4. 驱动与高危基因检测对照
    var genomicStatus = normText(facts.genomicStatus);
    if (!genomicStatus) {
      evidence.push({
        label: '驱动与高危基因检测',
        status: 'unknown',
        patientValue: '待确认（尚未登记 JAK2/CALR/MPL 或 ASXL1 等 NGS 结果）',
        requirement: '部分 PMF 研究要求确认驱动基因及高危突变状态',
        source: '基因与病理 · 待确认'
      });
    } else {
      evidence.push({
        label: '驱动与高危基因检测',
        status: 'match',
        patientValue: genomicStatus,
        requirement: '已具备驱动/高危基因检测记录，可用于入排细项核对',
        source: '基因与病理'
      });
    }

    evidence.sort(function (a, b) {
      return statusRank(a.status) - statusRank(b.status);
    });

    var comparable = evidence.filter(function (e) { return e.status !== 'unknown'; }).length;
    var matched = evidence.filter(function (e) { return e.status === 'match'; }).length;
    var pct = comparable < 2 ? null : Math.round((matched / evidence.length) * 100);
    var tier = pct === null ? 'insufficient' : (pct >= 75 ? 'high' : (pct >= 40 ? 'medium' : 'low'));
    var tierLabel = tier === 'high' ? '字段都对得上' : (tier === 'medium' ? '部分对得上' : (tier === 'low' ? '仅少量对得上' : '待补充'));

    return {
      pct: pct,
      tier: tier,
      tierLabel: tierLabel,
      matched: matched,
      comparable: comparable,
      total: evidence.length,
      denomText: matched + ' / ' + evidence.length + ' 项对得上（可对照 ' + comparable + ' 项，待确认按 0 计 · 仅登记字段对照，不是入组资格）',
      evidence: evidence
    };
  }

  global.TrialMatch = { matchTrial: matchTrial };
  global.MF_TRIAL_MATCH = global.TrialMatch;
})(typeof window !== 'undefined' ? window : globalThis);

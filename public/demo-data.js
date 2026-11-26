/* 小髓纤宝（MfPal）· 原发性骨髓纤维化合成示例数据（严格不含任何判读/定级/资格字段） */
(function (global) {
  'use strict';

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  var APP_INFO = {
    version: 'v0.1.0',
    build: '2026-11-27',
    notice: '以下为 2 组合成示例档案（仅用于演示工作台功能），所有数值均来自公开指南典型场景模拟；严禁骤停芦可替尼（防撤药综合征反跳），并需按血小板（PLT）分层核对剂量。'
  };

  var METRIC_GROUPS = [
    { key: 'cbc_dosing', title: '血象与 PLT 分层调量红线', desc: '血红蛋白、血小板与白细胞计数，关联芦可替尼分层调量核对与贫血支持' },
    { key: 'spleen_burden', title: '脾脏负荷与疾病动态', desc: '脾脏长径（cm）、外周血原始细胞比例与 LDH 反映髓外造血与增殖负荷' },
    { key: 'iron_symptom', title: '铁过载与症状负荷（离散节点）', desc: '血清铁蛋白（Ferritin）监测输血铁负荷，MPN-SAF TSS 追踪全身症状' }
  ];

  var METRIC_DEFS = [
    {
      code: 'hb', title: '血红蛋白 (Hb)', unit: 'g/L', group: 'cbc_dosing', kind: 'numeric',
      refRange: '115 – 175 g/L',
      safetyNote: '监测贫血程度与红细胞输注阈值；Hb < 100 g/L 时需关注贫血支持方案与输血频率。'
    },
    {
      code: 'plt', title: '血小板 (PLT)', unit: '×10⁹/L', group: 'cbc_dosing', kind: 'numeric',
      refRange: '125 – 350 ×10⁹/L',
      safetyNote: '双安全红线：1. 严禁骤停芦可替尼（防撤药反跳）；2. PLT 50–100 或 <50 时须按医嘱分层减量或评估替代方案。'
    },
    {
      code: 'wbc', title: '白细胞 (WBC)', unit: '×10⁹/L', group: 'cbc_dosing', kind: 'numeric',
      refRange: '3.5 – 9.5 ×10⁹/L',
      safetyNote: '反映骨髓增殖负荷及羟基脲/JAK 抑制剂控制情况。'
    },
    {
      code: 'spleen_cm', title: '脾脏长径', unit: 'cm', group: 'spleen_burden', kind: 'numeric',
      refRange: '≤ 12.0 cm（正常超声参考）',
      safetyNote: '腹部超声或 CT 测量脾脏长径，直观评估 JAK 抑制剂缩脾趋势；骤停药易致脾脏急剧回弹肿大。'
    },
    {
      code: 'blasts_pct', title: '外周血原始细胞', unit: '%', group: 'spleen_burden', kind: 'numeric',
      refRange: '0.0 – 1.0 %',
      safetyNote: '外周血涂片人工分类或流式核对原始细胞百分比，监测疾病加速迹象。'
    },
    {
      code: 'ldh', title: '乳酸脱氢酶 (LDH)', unit: 'U/L', group: 'spleen_burden', kind: 'numeric',
      refRange: '120 – 250 U/L',
      safetyNote: '反映髓外造血与细胞更新活跃度，随治疗有效常呈回落趋势。'
    },
    {
      code: 'ferritin', title: '铁蛋白 (Ferritin)', unit: 'ng/mL', group: 'iron_symptom', kind: 'numeric',
      refRange: '30 – 400 ng/mL',
      safetyNote: '反复红细胞输注患者需定期追踪血清铁蛋白，超过 1000 ng/mL 时提醒医生评估祛铁支持。'
    },
    {
      code: 'mpn_tss', title: 'MPN-SAF TSS 总分', unit: '分', group: 'iron_symptom', kind: 'discrete',
      refRange: '0 – 20 分（越低症状越轻）',
      safetyNote: '离散节点记录早饱、乏力、盗汗、骨痛、体重下降等 10 项核心症状总分（满分 100 分）。'
    }
  ];

  var FICTIONAL_TRIALS = [
    {
      trialKey: 'NCT-DEMO-PMF-01',
      title: '【示例】JAK2/CALR 阳性原发性骨髓纤维化（PMF）芦可替尼联合新型 BET 抑制剂缩脾 III 期研究',
      studyType: 'Interventional',
      status: 'Recruiting',
      country: '多中心（示例）',
      sourceUrl: 'https://clinicaltrials.gov/',
      fictional: true
    },
    {
      trialKey: 'NCT-DEMO-PMF-02',
      title: '【示例】伴贫血或血小板减少 PMF 患者莫美洛替尼真实世界长期随访登记队列',
      studyType: 'Observational',
      status: 'Active, not recruiting',
      country: '中国（示例）',
      sourceUrl: 'https://clinicaltrials.gov/',
      fictional: true
    }
  ];

  var REAL_SAMPLE_TRIALS = [];
  var SNAPSHOT_META = {
    snapshotDate: '2026-11-27',
    recordCount: 0,
    relevant: 0,
    channels: []
  };

  var PROFILES = {
    'mf-a': {
      profileKey: 'mf-a',
      name: '周先生',
      tag: '55岁 · CALR Type 1 阳性 PMF（MF-2 级）芦可替尼缩脾监测期',
      is_demo: 1,
      createdOn: '2026-06-05',
      meta: {
        stageLabel: '55岁 · CALR Type 1 阳性 PMF · MF-2 级芦可替尼缩脾监测期',
        subtypeNote: '驱动基因 CALR Type 1（52bp 缺失）· 高危突变阴性 · 骨髓纤维化 MF-2 级',
        conditionNote: '原发性骨髓纤维化（PMF · CALR Type 1 阳性 · 骨髓纤维化 MF-2 级 · 芦可替尼规范缩脾中）',
        pathologyConfirmed: '已确认骨髓活检网状纤维染色 MF-2 级，巨核细胞异型增生伴簇状分布',
        genomicStatus: 'CALR Type 1 阳性；ASXL1/EZH2/SRSF2/IDH1/IDH2 均阴性',
        preferInterventional: false
      },
      actionPlan: [
        '严禁自行骤停芦可替尼（当前 15 mg BID），每次复查血常规先核对 PLT 分层阈值再由血液科医师调量。',
        '下月复查腹部超声测量脾脏长径（cm），对比基线 18.6 cm 缩脾幅度并更新 MPN-SAF TSS 症状评分。',
        '每 2–4 周复查外周血涂片原始细胞比例与 LDH，如有发热或左季肋区胀痛加重及时就诊。'
      ],
      workups: [
        { id: 'w-a1', date: '2026-06-05', category: '骨髓病理', title: '髂后上棘骨髓活检 + 网状纤维染色', status: '已确认', result: '骨髓纤维化 MF-2 级，可见显著网状纤维增生及异型巨核细胞', source: '本院血液病理科' },
        { id: 'w-a2', date: '2026-06-08', category: '驱动与高危基因', title: 'MPN 驱动基因 + 髓系 NGS 组合', status: '已确认', result: 'CALR 外显子 9 Type 1 突变阳性；JAK2/MPL 阴性；ASXL1/EZH2/SRSF2/IDH1/2 阴性', source: '本院分子诊断中心' },
        { id: 'w-a3', date: '2026-06-10', category: '脾脏影像', title: '腹部彩色多普勒超声（脾脏长径）', status: '已确认', result: '脾脏显著肿大，长径 18.6 cm，厚 6.2 cm，肋下 5.5 cm', source: '本院超声科' },
        { id: 'w-a4', date: '2026-10-22', category: '缩脾复查', title: '腹部超声脾脏长径复查', status: '已确认', result: '脾脏长径回缩至 14.8 cm（较基线缩小 20.4%），无脾梗死征象', source: '本院超声科' }
      ],
      labs: [
        { id: 'la-1', code: 'hb', value: 112, unit: 'g/L', date: '2026-06-05', org: '本院检验科', method: '血常规', refRange: '115-175', source: '基线' },
        { id: 'la-2', code: 'hb', value: 101, unit: 'g/L', date: '2026-08-12', org: '本院检验科', method: '血常规', refRange: '115-175', source: '缩脾 2 月' },
        { id: 'la-3', code: 'hb', value: 106, unit: 'g/L', date: '2026-10-22', org: '本院检验科', method: '血常规', refRange: '115-175', source: '缩脾 4 月' },
        { id: 'la-4', code: 'plt', value: 245, unit: '×10⁹/L', date: '2026-06-05', org: '本院检验科', method: '血常规', refRange: '125-350', source: '基线' },
        { id: 'la-5', code: 'plt', value: 168, unit: '×10⁹/L', date: '2026-08-12', org: '本院检验科', method: '血常规', refRange: '125-350', source: '缩脾 2 月' },
        { id: 'la-6', code: 'plt', value: 152, unit: '×10⁹/L', date: '2026-10-22', org: '本院检验科', method: '血常规', refRange: '125-350', source: '缩脾 4 月' },
        { id: 'la-7', code: 'wbc', value: 14.6, unit: '×10⁹/L', date: '2026-06-05', org: '本院检验科', method: '血常规', refRange: '3.5-9.5', source: '基线' },
        { id: 'la-8', code: 'wbc', value: 9.8, unit: '×10⁹/L', date: '2026-08-12', org: '本院检验科', method: '血常规', refRange: '3.5-9.5', source: '缩脾 2 月' },
        { id: 'la-9', code: 'wbc', value: 8.4, unit: '×10⁹/L', date: '2026-10-22', org: '本院检验科', method: '血常规', refRange: '3.5-9.5', source: '缩脾 4 月' },
        { id: 'la-10', code: 'spleen_cm', value: 18.6, unit: 'cm', date: '2026-06-10', org: '本院超声科', method: '超声', refRange: '≤12.0', source: '基线' },
        { id: 'la-11', code: 'spleen_cm', value: 16.4, unit: 'cm', date: '2026-08-15', org: '本院超声科', method: '超声', refRange: '≤12.0', source: '缩脾 2 月' },
        { id: 'la-12', code: 'spleen_cm', value: 14.8, unit: 'cm', date: '2026-10-22', org: '本院超声科', method: '超声', refRange: '≤12.0', source: '缩脾 4 月' },
        { id: 'la-13', code: 'blasts_pct', value: 1.0, unit: '%', date: '2026-06-05', org: '本院检验科', method: '涂片', refRange: '0.0-1.0', source: '基线' },
        { id: 'la-14', code: 'blasts_pct', value: 0.5, unit: '%', date: '2026-10-22', org: '本院检验科', method: '涂片', refRange: '0.0-1.0', source: '缩脾 4 月' },
        { id: 'la-15', code: 'ldh', value: 485, unit: 'U/L', date: '2026-06-05', org: '本院检验科', method: '生化', refRange: '120-250', source: '基线' },
        { id: 'la-16', code: 'ldh', value: 312, unit: 'U/L', date: '2026-10-22', org: '本院检验科', method: '生化', refRange: '120-250', source: '缩脾 4 月' },
        { id: 'la-17', code: 'ferritin', value: 218, unit: 'ng/mL', date: '2026-06-05', org: '本院检验科', method: '免疫', refRange: '30-400', source: '基线' },
        { id: 'la-18', code: 'mpn_tss', value: 36, unit: '分', date: '2026-06-12', org: '血液科门诊', method: '量表', refRange: '0-20', source: '基线' },
        { id: 'la-19', code: 'mpn_tss', value: 18, unit: '分', date: '2026-10-22', org: '血液科门诊', method: '量表', refRange: '0-20', source: '缩脾 4 月' }
      ],
      treatments: [
        { id: 'ta-1', kind: 'jak', date: '2026-06-15', endDate: '2026-11-27', title: '芦可替尼（Ruxolitinib）15 mg BID 口服', category: 'JAK 抑制剂缩脾', org: '本院血液内科', status: '规律服药中', detail: '基线 PLT 245×10⁹/L，按规范起始 15 mg BID；严禁骤停防撤药综合征反跳，随访 PLT 稳定在 152×10⁹/L。' },
        { id: 'ta-2', kind: 'support', date: '2026-08-15', endDate: '2026-10-30', title: '贫血随访与叶酸/营养支持', category: '贫血监测支持', org: '本院血液内科', status: '稳步随访', detail: '缩脾早期 Hb 曾降至 101 g/L，未达输血阈值，补充叶酸后回升至 106 g/L。' }
      ],
      timeline: [
        { date: '2026-06-05', label: '骨髓 MF-2 级 + CALR Type 1 确诊' },
        { date: '2026-06-15', label: '启动芦可替尼 15 mg BID' },
        { date: '2026-10-22', label: '脾脏长径 18.6→14.8 cm · TSS 36→18' }
      ],
      questions: [
        { id: 'qa-1', date: '2026-11-27', text: '目前脾脏已回缩至 14.8 cm 且 PLT 维持在 150 左右，芦可替尼是否继续维持 15 mg BID？', answered: false, is_private: false },
        { id: 'qa-2', date: '2026-11-27', text: '若后续血红蛋白再次下降，是否需要配合促红素或其他贫血支持方案？', answered: false, is_private: false }
      ],
      documents: [
        { id: 'da-1', title: '2026-06-08_CALR_NGS基因检测报告.pdf', date: '2026-06-08', type: '基因检测', status: '已入库' },
        { id: 'da-2', title: '2026-10-22_腹部超声脾脏测量与血常规.pdf', date: '2026-10-22', type: '影像与血象', status: '已入库' }
      ],
      savedTrials: [],
      journal: [
        { id: 'ja-1', date: '2026-10-25', mood: '平稳安心', note: '早饱和盗汗明显减轻，饭量比六月份多了半碗，按时吃药不敢漏服。', is_private: false }
      ]
    },
    'mf-b': {
      profileKey: 'mf-b',
      name: '陈阿姨',
      tag: '63岁 · JAK2 V617F + ASXL1 阳性伴贫血输血与移植桥接评估期',
      is_demo: 1,
      createdOn: '2026-05-12',
      meta: {
        stageLabel: '63岁 · JAK2 V617F + ASXL1 · 贫血输血与移植评估期',
        subtypeNote: 'JAK2 V617F 阳性 + ASXL1 高危突变 · 骨髓纤维化 MF-3 级 · 输血支持与 Allo-HSCT 桥接',
        conditionNote: '原发性骨髓纤维化（PMF · JAK2 V617F + ASXL1 阳性 · MF-3 级 · 贫血输血依赖与移植评估）',
        pathologyConfirmed: '已确认骨髓活检胶原纤维增生 MF-3 级，伴显著骨髓硬化',
        genomicStatus: 'JAK2 V617F (VAF 64%) + ASXL1 移码突变阳性',
        preferInterventional: true
      },
      actionPlan: [
        '血小板目前 78×10⁹/L，芦可替尼已遵医嘱阶梯调整为 10 mg BID；严禁骤停，每次复诊核对 PLT 分层阈值。',
        '血清铁蛋白升至 1180 ng/mL，下次血液科门诊与医生核对祛铁治疗时机及莫美洛替尼/临床研究替代选项。',
        '跟进 Allo-HSCT 移植评估折叠卡：已完成子女半相合 HLA 初配，待核对心肺功能与桥接缩脾窗口。'
      ],
      workups: [
        { id: 'w-b1', date: '2026-05-12', category: '骨髓病理', title: '骨髓活检 + 胶原/网状纤维染色', status: '已确认', result: '骨髓纤维化 MF-3 级，伴局部骨质硬化及髓系增生', source: '三甲医院血液科' },
        { id: 'w-b2', date: '2026-05-18', category: '驱动与高危基因', title: 'MPN 驱动 + 高危基因 NGS', status: '已确认', result: 'JAK2 V617F (64%) + ASXL1 阳性；CALR/MPL 阴性', source: '三甲医院分子室' },
        { id: 'w-b3', date: '2026-09-20', category: 'Allo-HSCT 移植评估', title: 'HLA 高分辨配型与移植前脏器评估', status: '已确认', result: '子女单倍体 HLA 5/10 相合备选，心超 LVEF 64%，待进一步 MDT 评估', source: '移植中心' }
      ],
      labs: [
        { id: 'lb-1', code: 'hb', value: 84, unit: 'g/L', date: '2026-05-12', org: '三甲医院检验科', method: '血常规', refRange: '115-175', source: '基线' },
        { id: 'lb-2', code: 'hb', value: 68, unit: 'g/L', date: '2026-08-03', org: '三甲医院检验科', method: '血常规', refRange: '115-175', source: '输血前' },
        { id: 'lb-3', code: 'hb', value: 79, unit: 'g/L', date: '2026-11-10', org: '三甲医院检验科', method: '血常规', refRange: '115-175', source: '输血后复查' },
        { id: 'lb-4', code: 'plt', value: 112, unit: '×10⁹/L', date: '2026-05-12', org: '三甲医院检验科', method: '血常规', refRange: '125-350', source: '基线' },
        { id: 'lb-5', code: 'plt', value: 86, unit: '×10⁹/L', date: '2026-08-03', org: '三甲医院检验科', method: '血常规', refRange: '125-350', source: '调量前' },
        { id: 'lb-6', code: 'plt', value: 78, unit: '×10⁹/L', date: '2026-11-10', org: '三甲医院检验科', method: '血常规', refRange: '125-350', source: '10mg BID 复查' },
        { id: 'lb-7', code: 'spleen_cm', value: 21.4, unit: 'cm', date: '2026-05-15', org: '三甲医院超声科', method: '超声', refRange: '≤12.0', source: '基线' },
        { id: 'lb-8', code: 'spleen_cm', value: 18.2, unit: 'cm', date: '2026-11-10', org: '三甲医院超声科', method: '超声', refRange: '≤12.0', source: '桥接缩脾期' },
        { id: 'lb-9', code: 'blasts_pct', value: 2.0, unit: '%', date: '2026-05-12', org: '三甲医院检验科', method: '涂片', refRange: '0.0-1.0', source: '基线' },
        { id: 'lb-10', code: 'blasts_pct', value: 2.5, unit: '%', date: '2026-11-10', org: '三甲医院检验科', method: '涂片', refRange: '0.0-1.0', source: '复查' },
        { id: 'lb-11', code: 'ldh', value: 640, unit: 'U/L', date: '2026-05-12', org: '三甲医院检验科', method: '生化', refRange: '120-250', source: '基线' },
        { id: 'lb-12', code: 'ldh', value: 520, unit: 'U/L', date: '2026-11-10', org: '三甲医院检验科', method: '生化', refRange: '120-250', source: '复查' },
        { id: 'lb-13', code: 'ferritin', value: 680, unit: 'ng/mL', date: '2026-05-12', org: '三甲医院检验科', method: '免疫', refRange: '30-400', source: '基线' },
        { id: 'lb-14', code: 'ferritin', value: 1180, unit: 'ng/mL', date: '2026-11-10', org: '三甲医院检验科', method: '免疫', refRange: '30-400', source: '输血铁负荷复查' },
        { id: 'lb-15', code: 'mpn_tss', value: 44, unit: '分', date: '2026-05-15', org: '血液科门诊', method: '量表', refRange: '0-20', source: '基线' },
        { id: 'lb-16', code: 'mpn_tss', value: 29, unit: '分', date: '2026-11-10', org: '血液科门诊', method: '量表', refRange: '0-20', source: '随访' }
      ],
      treatments: [
        { id: 'tb-1', kind: 'jak', date: '2026-05-20', endDate: '2026-11-27', title: '芦可替尼 10 mg BID（PLT 分层调量维持）', category: 'JAK 抑制剂缩脾', org: '三甲医院血液科', status: '桥接维持中', detail: '因 PLT 波动于 78–86×10⁹/L，按血小板分层调量规范维持 10 mg BID；严禁骤停防撤药综合征。' },
        { id: 'tb-2', kind: 'transfusion', date: '2026-08-05', endDate: '2026-11-12', title: '红细胞悬液输注 + 铁蛋白（Ferritin）监测', category: '贫血输血支持', org: '三甲医院血液科', status: '累计输血 6U', detail: 'Hb < 70 g/L 时予去白悬浮红细胞输注；铁蛋白升至 1180 ng/mL，拟评估地拉罗司祛铁或莫美洛替尼。' },
        { id: 'tb-3', kind: 'hsct', date: '2026-09-20', endDate: '2026-11-27', title: 'Allo-HSCT 异基因造血干细胞移植评估', category: '移植桥接评估', org: '三甲医院移植中心', status: '配型评估中', detail: '携带 JAK2 V617F + ASXL1 且 MF-3 级，已完成子女 HLA 配型初筛，正在评估减低强度预处理桥接时机。' }
      ],
      timeline: [
        { date: '2026-05-12', label: 'JAK2 V617F + ASXL1 · MF-3 级建档' },
        { date: '2026-08-05', label: '启动定期红细胞输血与 PLT 分层调量' },
        { date: '2026-09-20', label: 'Allo-HSCT 移植 HLA 配型评估' }
      ],
      questions: [
        { id: 'qb-1', date: '2026-11-27', text: '铁蛋白已达 1180 ng/mL，是否需要在移植前先启动祛铁治疗或评估莫美洛替尼替代？', answered: false, is_private: false },
        { id: 'qb-2', date: '2026-11-27', text: '如果进入 Allo-HSCT 桥接流程，芦可替尼在预处理前应如何阶梯减量避免撤药反跳？', answered: false, is_private: false }
      ],
      documents: [
        { id: 'db-1', title: '2026-05-18_JAK2_ASXL1基因与MF3病理报告.pdf', date: '2026-05-18', type: '病理与基因', status: '已入库' },
        { id: 'db-2', title: '2026-09-20_HLA配型与移植评估记录.pdf', date: '2026-09-20', type: '移植评估', status: '已入库' }
      ],
      savedTrials: [],
      journal: [
        { id: 'jb-1', date: '2026-11-12', mood: '需要沟通', note: '输完红细胞后头晕好很多，想下次重点问清楚移植前祛铁和芦可替尼减量的安排。', is_private: false }
      ]
    }
  };

  global.DEMO_DATA = {
    APP_INFO: APP_INFO,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    FICTIONAL_TRIALS: FICTIONAL_TRIALS,
    REAL_SAMPLE_TRIALS: REAL_SAMPLE_TRIALS,
    SNAPSHOT_META: SNAPSHOT_META,
    PROFILES: PROFILES,
    clone: clone
  };
})(typeof window !== 'undefined' ? window : globalThis);

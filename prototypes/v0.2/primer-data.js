/* 67 号 · 疾病概要数据（小髓纤宝 · 原发性骨髓纤维化 PMF） */
(function (global) {
  'use strict';

  global.DISEASE_PRIMER = {
    title: '原发性骨髓纤维化（Primary Myelofibrosis, PMF）',
    subtitle: '第 ② 层患者向解释 · 不构成诊断或治疗选择 · 具体方案请以血液内科主诊医生与 MDT 评估为准',
    disclaimer: '本页仅用于帮助患者与照护者理解公开医学指南与就诊沟通背景；「选哪个方案 / 何时调整剂量或移植」固定出口：这一句需要问你的医生。',
    sections: [
      {
        id: 'definition',
        title: '定义',
        intro: '原发性骨髓纤维化（PMF，罕见病 #67 / 392）是一种以克隆性造血干细胞增殖、骨髓网状与胶原纤维进行性沉积（MF-0~3 级）、髓外造血（显著脾肿大）及炎症细胞因子风暴为特征的慢性骨髓增殖性肿瘤（MPN）。',
        points: [
          '三大驱动基因突变：约 90% 的 PMF 患者携带互斥驱动基因之一——JAK2 V617F（约 55%–65%）、CALR 外显子 9 插入/缺失（约 20%–25%）或 MPL W515L/K（约 5%–10%），其余约 10% 为“三阴性”PMF。',
          '高危体细胞突变（HMR）与病理分级：ASXL1、EZH2、SRSF2、IDH1/IDH2 等高危基因与骨髓活检网状纤维染色分级（MF-0/1/2/3）共同构成基线分子与病理档案的核心事实。',
          '本工作台仅记录已确认的基因检测、骨髓纤维化分级、脾脏长径、血象与铁蛋白指标及用药随访事实，不替代血液内科专科诊断。'
        ],
        sources: [
          {
            org: 'Orphanet',
            doc: 'Primary myelofibrosis (ORPHA:824)',
            version: '官方罕见病目录条目',
            url: 'https://www.orpha.net/en/disease/detail/824',
            entry: true,
            kind: 'hub',
            note: 'Orphanet 公开罕见病知识库条目'
          },
          {
            org: 'PubMed / WHO',
            doc: 'WHO classification and molecular genetics of primary myelofibrosis',
            version: '分子与病理参考入口',
            url: 'https://pubmed.ncbi.nlm.nih.gov/35732831/',
            original: true,
            kind: 'fulltext',
            note: 'PubMed 官方血液肿瘤分类研究摘要页'
          }
        ]
      },
      {
        id: 'evidence',
        title: '医学资料规范和指南情况',
        intro: 'NCCN《骨髓增殖性肿瘤临床实践指南》、欧洲白血病网（ELN / IWG-MRT）共识及 FDA 药物说明书均明确了 PMF 的分子建档、脾脏/症状监测与 JAK 抑制剂用药安全红线。',
        points: [
          '规范建档核心：涵盖骨髓活检网状纤维分级（MF-0~3）、驱动基因（JAK2/CALR/MPL）与高危基因（ASXL1/EZH2/SRSF2/IDH1/2）、外周血原始细胞比例、脾脏长径（cm）及 MPN-SAF TSS 症状总分。',
          '安全红线一（严禁骤停芦可替尼）：突然停用或急剧减停芦可替尼可引发急性细胞因子反跳与危及生命的撤药综合征（高热、低血压休克、脾脏急剧回弹肿大），任何停药或换药均须遵医嘱阶梯减量。',
          '安全红线二（血小板 PLT 分层调量核对）：启动及维持芦可替尼等 JAK 抑制剂治疗期间，必须结合血小板计数（PLT）分层阈值核对剂量；伴显著贫血或输血依赖者需同步追踪血清铁蛋白（Ferritin）与铁过载管理。'
        ],
        sources: [
          {
            org: 'NCCN',
            doc: 'NCCN Clinical Practice Guidelines in Oncology: Myeloproliferative Neoplasms',
            version: '官方临床指南入口',
            url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1477',
            entry: true,
            kind: 'hub',
            note: '需在 NCCN 官网注册登录后查阅全文'
          },
          {
            org: 'ELN / PubMed',
            doc: 'European LeukemiaNet (ELN) 2024 recommendations for myeloproliferative neoplasms (PMID 29496750)',
            version: 'ELN 共识入口 · PubMed',
            url: 'https://pubmed.ncbi.nlm.nih.gov/29496750/',
            original: true,
            kind: 'fulltext',
            note: 'ELN 骨髓纤维化临床管理共识 PubMed 条目'
          }
        ]
      },
      {
        id: 'landscape',
        title: '目前治疗全景概要',
        ordering: {
          mode: 'source-order',
          sourceUrl: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=202192',
          rationale: '按异基因造血干细胞移植（Allo-HSCT）评估、JAK 抑制剂靶向缩脾与症状控制、贫血及输血支持管理的指南顺序列出，不作方案优劣排序'
        },
        intro: 'PMF 的管理围绕脾脏回缩、全身症状缓解、贫血支持以及高危患者异基因造血干细胞移植（Allo-HSCT）评估展开。',
        points: [
          '异基因造血干细胞移植（Allo-HSCT）：目前唯一可能治愈 PMF 的手段，通常针对体能条件合适且存在高危分子或临床特征的患者，需提前开展 HLA 配型与供者评估。',
          'JAK 抑制剂靶向治疗：芦可替尼（Ruxolitinib）、菲卓替尼（Fedratinib）、帕克替尼（Pacritinib）与莫美洛替尼（Momelotinib）用于控制脾肿大与全身症状。务必牢记严禁骤停芦可替尼，并按 PLT 水平核对剂量。',
          '贫血支持与铁过载管理：针对血红蛋白下降或红细胞输血依赖，临床常结合促红素、达那唑、沙利度胺/来那度胺、罗特西普或莫美洛替尼，并监测 Ferritin 评估祛铁指征。以上全景仅列公开医学路径，不代表任何一项适合你，具体「何时调量或是否考虑移植」，这一句需要问你的医生。'
        ],
        table: {
          head: ['管理维度', '公开指南常见路径（不替代个体化医嘱）'],
          rows: [
            ['脾肿大与症状控制', 'JAK 抑制剂（芦可替尼 / 莫美洛替尼等）+ PLT 分层剂量核对 + 严禁骤停防撤药反跳'],
            ['贫血与输血支持', '红细胞输注记录 + 血清铁蛋白（Ferritin）监测 + 祛铁或兼顾贫血的靶向/支持方案'],
            ['根治性移植评估', 'Allo-HSCT 移植适应时机评估、HLA 配型追踪与移植前桥接缩脾管理']
          ]
        },
        sources: [
          {
            org: 'FDA / DailyMed',
            doc: 'JAKAFI (ruxolitinib) tablets — Myelofibrosis Prescribing Information',
            version: 'FDA 官方说明书入口',
            url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=202192',
            entry: true,
            kind: 'hub',
            note: 'FDA 官方药物说明书与停药反跳/血小板调量警告查询入口'
          }
        ]
      },
      {
        id: 'trend',
        title: '发展趋势',
        intro: '以下仅列已发表或已公开登记的客观临床研究进展，不作疗效推荐或预后推断。',
        points: [
          '兼顾贫血与低血小板的精准 JAK 抑制剂：如抑制 ACVR1 改善贫血的 Momelotinib（莫美洛替尼）与适用于重度血小板减少（PLT < 50×10⁹/L）的 Pacritinib（帕克替尼）持续拓展临床应用边界。',
          '非 JAK 通路联合方案：BET 抑制剂（Pelabresib）、Bcl-2/Bcl-xL 抑制剂（Navitoclax）与芦可替尼联合的 III 期研究正探索更深度的脾脏缩小与骨髓纤维化逆转。',
          '靶向 CALR 突变抗体与端粒酶抑制剂（Imetelstat）：针对特定驱动突变及 JAK 抑制剂经治人群的新型生物制剂与表观遗传药物正在 ClinicalTrials.gov 持续推进。'
        ],
        sources: [
          {
            org: 'ClinicalTrials.gov',
            doc: 'Primary Myelofibrosis Clinical Trials Registry',
            version: '官方临床试验检索入口',
            url: 'https://clinicaltrials.gov/search?cond=Myelofibrosis',
            entry: true,
            kind: 'hub',
            note: 'ClinicalTrials.gov 骨髓纤维化官方登记研究列表'
          }
        ]
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);

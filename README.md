# 小髓纤宝工作台 · 原发性骨髓纤维化

原发性骨髓纤维化（PMF · JAK2/CALR/MPL）患者与照护者工作台：驱动与高危基因建档、脾脏与血象趋势、芦可替尼禁骤停红线与治疗泳道、输血移植评估随访

这是接入骨架，尚未实现真实业务。初始化后先将 [项目设计提示词](docs/DESIGN-PROMPT.md) 交给当前Agent；它应展示实际路径并以已有用户/场景/流程素材对齐设计者、研究与取舍原则。癌种项目另有 [完整专用提示词](prompts/NEW-CANCER-WORKBENCH.md)。需求见 [BRIEF](docs/BRIEF.md)，规格见 [SPEC](docs/SPEC.md)，任务见 [TASKS](docs/TASKS.md)；先读 [AGENTS](AGENTS.md)。CLI输出交接与首问，实际对话由Agent接续。

## 疾病概要

### 定义

原发性骨髓纤维化（Primary Myelofibrosis, PMF，罕见病 #67 / 392）是一种以克隆性造血干细胞异常增殖、骨髓网状纤维/胶原纤维进行性沉积（MF-0 至 MF-3 级）、髓外造血（显著脾肿大）以及炎症细胞因子风暴为特征的慢性骨髓增殖性肿瘤（MPN）。约 90% 的患者携带三大互斥驱动基因突变之一：**JAK2 V617F**（约 55%–65%）、**CALR** 外显子 9 插入/缺失（约 20%–25%，分 1 型与 2 型）或 **MPL W515L/K**（约 5%–10%），其余约 10% 为“三阴性”PMF。除驱动基因外，体细胞高危突变（HMR）如 **ASXL1、EZH2、SRSF2、IDH1/IDH2** 与 **U2AF1** 显著影响疾病进展与白血病转化风险，是骨髓活检病理分级（MF-0~3）与分子建档的核心依据。

### 医学资料规范和指南情况

国际与国内核心循证指南包括 **NCCN《骨髓增殖性肿瘤临床实践指南》（NCCN Myeloproliferative Neoplasms Guidelines）**、**欧洲白血病网（ELN）与 IWG-MRT 骨髓纤维化疗效与诊疗共识**、**Orphanet 罕见病档案（ORPHA:824 / Primary Myelofibrosis）**、**FDA JAK 抑制剂（Ruxolitinib / Fedratinib / Pacritinib / Momelotinib）官方适应症与黑框警告说明书**，以及《中华医学会血液学分会原发性骨髓纤维化诊断与治疗中国指南》。规范建档涵盖：骨髓活检网状纤维染色分级（MF-0/1/2/3）、外周血涂片原始细胞百分比与泪滴样红细胞、驱动基因（`JAK2/CALR/MPL`）与高危基因（`ASXL1/EZH2/SRSF2/IDH1/2`）二代测序、腹部超声/CT 测量肋下或总脾脏长径（cm），以及标准化 **MPN-SAF TSS（骨髓增殖性肿瘤症状评估量表总分）** 离散节点记录。

### 目前治疗全景概要

PMF 治疗强调分层管理与全程症状/脾脏/贫血控制：**异基因造血干细胞移植（Allo-HSCT）** 是目前唯一可能治愈 PMF 的手段，适用于体能状态允许、具备合适供者且携带高危因素的患者，需在移植评估折叠卡中跟踪供者配型与桥接状态；对于中重度脾肿大或伴明显全身症状（盗汗、早饱、骨痛、体重下降）的患者，**JAK 抑制剂（如芦可替尼 Ruxolitinib、菲卓替尼 Fedratinib、帕克替尼 Pacritinib、莫美洛替尼 Momelotinib）** 是核心靶向治疗。临床管理存在两大**核心安全红线**：（1）**严禁骤停芦可替尼**：突然停药或急剧减量可诱发急性细胞因子反跳与危及生命的**撤药综合征**（高热、休克、脾脏急剧回弹肿大、呼吸窘迫），任何停药或换药必须在血液科医师指导下阶梯减量；（2）**血小板（PLT）分层调量核对**：芦可替尼起始及维持剂量严格依赖基线与随访血小板计数（如 PLT 50–100×10⁹/L 需减量起始，PLT < 50×10⁹/L 需警惕出血或评估换用帕克替尼）。伴显著贫血（Hb < 100 g/L）或输血依赖患者需同步记录红细胞输血频率、铁蛋白（Ferritin）铁过载监测及促红素/达那唑/罗特西普/莫美洛替尼等贫血支持方案。

### 发展趋势

当前 PMF 临床与转化研究聚焦三大方向：第一，**覆盖贫血与血小板减少痛点的新一代 JAK 抑制剂**（如同时抑制 ACVR1/ALK2 以改善贫血的 Momelotinib 莫美洛替尼、可用于重度血小板减少 PLT < 50×10⁹/L 的 Pacritinib 帕克替尼）正重塑一线与二线格局；第二，**非 JAK 通路联合增效策略**，包括 BET 抑制剂（Pelabresib）、Bcl-2/Bcl-xL 抑制剂（Navitoclax）联合芦可替尼以追求更深层次的脾脏缩小与骨髓纤维化逆转；第三，**靶向突变型 CALR 单克隆抗体/双特异性抗体**、端粒酶抑制剂（Imetelstat）及端粒/表观遗传联合方案正在多项全球 III 期临床试验中推进，为既往 JAK 抑制剂耐药或不耐受患者提供新的桥接移植与长期生存希望。

## 开发顺序

先共创SPEC和候选数据关系，再交付HTML交互工作台；由用户确认对应版本/模块后，复核SCHEMA/API并实现生产功能。确认记录见docs/PROTOTYPE-REVIEW.md；模型不依赖前端Tab/流程。模板骨架不是业务已确认。

## 当前能力

- 一个 DSH 工作台注册、认证的健康接口、版本展示与标准/大字切换。
- 已明确选择布局：business-first。business-first 使用 customFrame；模板不创建会话或复制聊天。需要 AI 协助时按官方合同接入原生 conversation 和会话管理。
- 无业务数据库、无演示患者、无真实密钥；所有业务页按确认 spec 逐项实现。

## 开发与本地验收

需要 Node.js 22+、Git、包管理器和可用 DSH Desktop；采用 SQLite 时另核验 node:sqlite 版本条件。宿主 peers 的范围仅是模板基线，请与目标 Desktop 实际依赖核对。

```bash
npm install
npm run check
npm run pack:check
npm pack
```

`npm run check` 只保证"能装"（语法 + 装包合同），第一天就该是绿的。`npm run audit` 管"还是不是家族里的一员"：版本三处一致、`lib/layout.js` 面板参数单一来源、检查链完整、文档与密钥卫生，**只看代码与文件，不看文档自述**。新项目刚生成时 audit 必然有 fail，那是待办清单；交付/发布前必须清零，存在 fail 不得发布（`npm run release:check` 一次跑完两者）。

跑的时间点：**每次改完**跑 `check`；**G2 原型确认后、写业务代码前**先跑一次 `audit`（这时缺的多是 `lib/layout.js`、`VERSION` 这类结构，越早补越便宜）；**交付/装机前**必须跑 `release:check`；**发布或投稿前**把 `npm run audit --json` 的 `xx/xx 通过 · N 失败 · M 待人工` 抄进 `docs/RELEASE.md` 的「家族一致性」一行。`✗` 是结构缺口（补齐，或在 `docs/DEV-REQUIREMENTS-<日期>.md` 写明偏离理由并由用户确认），`!` 是需人工判断的项（逐条给「已人工确认 / 确实没有」）。

`npm install` 可能按 npm 策略解析 peer；勿为消警告重复打包宿主 runtime。客户端本身是单文件；引入 TS/组件库后需添加构建步骤并保留单文件导出。

本地安装入口以当前 Desktop/CLI 帮助为准。安装后按 [docs/06-VALIDATION-AND-RELEASE.md](docs/06-VALIDATION-AND-RELEASE.md) 与官方自测完成真实 UI 验收，并填写 [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md)。静态检查不代表已加载。

Logo 来源与使用限制见 assets/README.md。许可证、作者、仓库/发布策略由本项目维护者确认后填写；模板默认为 private/UNLICENSED。

感谢小x宝社区、DataElement 社区，以及 sam / hhx / 繁华的 ❤️ 贡献。

初始化来源记录见 `.dsh-wb-starter.json`。更新社区脚手架不会覆盖本项目；需要升级时先用相同确认配置在临时目录生成，再审阅差异。CLI 用法见 [docs/CLI-GIT.md](docs/CLI-GIT.md)。

## HTML先行与数据演进

业务开发前先交付HTML交互工作台原型、实际预览并由用户确认版本/hash和范围。数据设计先区分领域事实、流程状态和页面读模型，走查前端/流程变化、兼容与迁移；原型对象不直接作为表。见[规范](docs/14-HTML-AND-DATA-CONTRACT.md)。

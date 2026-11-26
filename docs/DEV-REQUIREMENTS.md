# 开发需求基线（DEV-REQUIREMENTS）

## 一、服务对象与病程范围
- **服务主体**：原发性骨髓纤维化（PMF）患者及照护者。
- **覆盖病程**：驱动基因（`JAK2/CALR/MPL`）与高危基因（`ASXL1/EZH2/SRSF2/IDH1/2`）及骨髓纤维化分级（MF-0~3）建档 → JAK 抑制剂缩脾与血象双轨监测 → 贫血支持/输血与 Allo-HSCT 移植评估随访。

## 二、医学安全双红线
1. **严禁骤停芦可替尼**：在概览提醒、指标卡背面、治疗折叠卡及 AI 协作上下文中显性提示“骤停可诱发撤药综合征反跳”。
2. **血小板分层调量核对**：每次 PLT 录入或复查节点，关联核对当前 JAK 抑制剂剂量与血小板分层阈值。

## 三、工程硬约束
- **布局与面板契约**：`business-first`（`businessWidth: 0.65`, `customFrame: true`），`lib/layout.js` 为唯一参数源；`src/client.js` 完整实现 14 项自定义 AI 面板契约。
- **数据模型**：17 张核心业务表零判读列，受 `schema/freeze-contract.md` SHA-256 冻结保护。
- **MinerU 全链路**：支持化验单、骨髓病理、腹部超声/CT 上传解析，具备 32MB 413 体积守卫。
- **门禁对齐**：`npm run check`、`npm run test`、`npm run audit` 全绿，且 CSS 缺失类 = 0、衍生残留 = 0。

## 四、默认确认基线
详见 [DEV-REQUIREMENTS-2026-11-27.md](DEV-REQUIREMENTS-2026-11-27.md)。

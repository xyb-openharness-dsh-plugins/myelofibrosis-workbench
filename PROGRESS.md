# 项目进度（小髓纤宝 MfPal · 原发性骨髓纤维化工作台）

- **包名**：`@xyb-community/myelofibrosis-workbench`
- **Slug**：`myelofibrosis`
- **品牌**：小髓纤宝 MfPal
- **病种**：原发性骨髓纤维化（Primary Myelofibrosis, PMF · 罕见病 #67 / 392）
- **认领 Issue**：`xyb-openharness-dsh-plugins/.github#174`
- **当前版本**：`0.1.0`

## 里程碑状态

| 阶段 | 内容 | 状态 | 产物 |
| --- | --- | --- | --- |
| M0 | 领单查重与工程初始化 | 已完成 | `package.json`, `project.config.json` |
| M1 | 医学调研、需求与交互设计 | 已完成 | `README.md`, `docs/SPEC.md`, `docs/DEV-REQUIREMENTS*.md`, `docs/CLINICAL-DATA.md`, `docs/signoffs/G1-自动签认.md` |
| M2 | 精致 HTML 原型与疾病概要 | 已完成 | `prototypes/v0.2/` |
| M3 | 数据模型与建表脚本 | 已完成 | `schema/0001_initial.sql`（17 表零判读列）, `docs/signoffs/G3-自动签认.md` |
| M4 | 临床研究真实快照 | 已完成 | `research/myelofibrosis/`（80 条记录，52 条标题相关） |
| M5 | 全栈后端、MinerU 与测试 | 已完成 | `dsh/`, `lib/client.js`, `test/*.test.mjs`（10/10 通过），`audit`（44/45 通过 · 0 失败） |
| M6 | 浏览器探针、截图与装机推送 | 已完成 | `docs/screenshots/`, `.tgz` 装机, GitHub `main` push |

# 开发计划（DEV-PLAN）

- **项目**：`@xyb-community/myelofibrosis-workbench`（小髓纤宝 MfPal）
- **目标**：完成 M1–M6 全周期连续开发，交付可直接安装至 DSH Desktop 的生产级原发性骨髓纤维化工作台插件。

## 里程碑规划

| 阶段 | 核心交付 | 验收门禁 |
| --- | --- | --- |
| **M1** | 医学调研、需求基线、`README.md` 疾病概要、全套设计文档 | `G1-自动签认.md` 完成 |
| **M2** | `prototypes/v0.2/` 两栏高颜值原型与 `primer` 疾病概要整页 | `check-css-classes.mjs` 0 未定义类、`check-derivative-leftovers.mjs` 0 命中 |
| **M3** | `schema/0001_initial.sql`（17 表零判读列）与 `freeze-contract.md` | `G3-自动签认.md` 完成、`check-schema-words.mjs` 通过 |
| **M4** | `scripts/fetch-myelofibrosis-trials-2026.mjs` 与 `research/myelofibrosis/` 四件套 | `check-trial-snapshot.mjs` 严格模式通过 |
| **M5** | `dsh/` 双形态服务、MinerU 六部件、`src/client.js` 14 项 AI 面板契约、单测 | `npm run build`、`npm run check`、`npm run test`、`npm run audit` 全部绿灯 |
| **M6** | Playwright 探针与 4 张实渲截图、`npm pack` 装机、Git `main` 推送 | `probe-myelofibrosis-m2.mjs` 8/8 路由 + 390px 0 溢出、截图肉眼验收 |

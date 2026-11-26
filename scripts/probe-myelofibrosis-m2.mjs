#!/usr/bin/env node
/**
 * probe-myelofibrosis-m2.mjs — 小髓纤宝（MfPal）M2 全路由、一图秀泳道与 390px 溢出探针
 * 用法：node scripts/probe-myelofibrosis-m2.mjs --url http://127.0.0.1:4173/ [--screenshots docs/screenshots]
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const idx = args.indexOf('--url');
const url = idx >= 0 ? args[idx + 1] : null;
const ssIdx = args.indexOf('--screenshots');
const ssDir = ssIdx >= 0 ? args[ssIdx + 1] : null;
if (!url) {
  console.error('用法：node scripts/probe-myelofibrosis-m2.mjs --url http://127.0.0.1:4173/');
  process.exit(2);
}

const require = createRequire(import.meta.url);
const { chromium } = require('/Users/qinxiaoqiang/Downloads/chictr-mcp/node_modules/playwright');

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true
});
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const ROUTES = [
  { id: 'dashboard', label: '看板' },
  { id: 'workup', label: '基因与病理' },
  { id: 'metrics', label: '血象与脾脏指标' },
  { id: 'timeline', label: '一图秀' },
  { id: 'care', label: '治疗与移植评估' },
  { id: 'clinical', label: '临床研究' },
  { id: 'mind', label: '照护与随访' },
  { id: 'reports', label: '报告与设置' }
];

if (ssDir) mkdirSync(ssDir, { recursive: true });
await page.goto(url, { waitUntil: 'networkidle' });

for (const r of ROUTES) {
  await page.click(`[data-nav="${r.id}"]`);
  if (r.id === 'timeline') {
    const beforePaths = await page.$$eval('#timeline-svg path.line', (els) => els.map((e) => e.getAttribute('d')));
    assert.ok(beforePaths.length > 0, 'timeline should render numeric curves');
    await page.click('#toggle-tx-lane');
    const afterPaths = await page.$$eval('#timeline-svg path.line', (els) => els.map((e) => e.getAttribute('d')));
    assert.deepEqual(afterPaths, beforePaths, 'toggling tx-lane must not change curve path coordinates');
    await page.click('#toggle-tx-lane');
  }
  if (ssDir && ['dashboard', 'metrics', 'timeline'].includes(r.id)) {
    await page.screenshot({ path: join(ssDir, `${r.id}.png`), fullPage: false });
  }
}

await page.setViewportSize({ width: 390, height: 844 });
for (const r of ROUTES) {
  await page.click(`[data-nav="${r.id}"]`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(overflow, false, `390px overflow on ${r.id} (${r.label})`);
  if (ssDir && r.id === 'dashboard') {
    await page.screenshot({ path: join(ssDir, 'mobile-390.png'), fullPage: false });
  }
}

assert.equal(errors.length, 0, `Errors: ${errors.join('; ')}`);
console.log('PASS probe-myelofibrosis-m2: 8/8 routes, tx-lane invariant, 390px 0 overflow, 0 errors');
await browser.close();

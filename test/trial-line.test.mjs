import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { Workbench } from '../dsh/workbench.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function loadTrialMatch() {
  const code = readFileSync(join(ROOT, 'prototypes', 'v0.2', 'trial-match.js'), 'utf8');
  const g = {};
  const fn = new Function('window', 'globalThis', code + '; return window.TrialMatch;');
  return fn(g, g);
}

test('trial-match pure function: relevant and irrelevant PMF trials', () => {
  const TM = loadTrialMatch();
  const factsFull = {
    conditionNote: '原发性骨髓纤维化（PMF · JAK2 V617F + ASXL1 · MF-3 级）',
    pathologyConfirmed: '已确认骨髓活检胶原纤维增生 MF-3 级',
    genomicStatus: 'JAK2 V617F + ASXL1 阳性',
    preferInterventional: true
  };

  const rel = TM.matchTrial(factsFull, {
    title: 'Phase III Study of Ruxolitinib plus Pelabresib in Primary Myelofibrosis',
    studyType: 'Interventional',
    status: 'Recruiting'
  });
  assert.equal(rel.pct, 100);
  assert.equal(rel.comparable, 4);

  const irrel = TM.matchTrial(factsFull, {
    title: 'Observational registry for healthy volunteers',
    studyType: 'Observational',
    status: 'Completed'
  });
  assert.ok(irrel.pct !== null && irrel.pct <= 50);
  assert.equal(irrel.evidence[0].status, 'mismatch');

  const sparse = TM.matchTrial({ conditionNote: '原发性骨髓纤维化' }, { title: 'PMF Study', studyType: '' });
  assert.equal(sparse.pct, null);
  assert.equal(sparse.tier, 'insufficient');
});

test('Workbench.trialMatch returns full-table total === manifest.recordCount and honestyNote', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mf-trial-'));
  const wb = new Workbench({ root: dir, tokenFile: join(dir, 'tok') });
  try {
    const mf = JSON.parse(readFileSync(join(ROOT, 'research', 'myelofibrosis', 'manifest.json'), 'utf8'));
    const res = wb.trialMatch('Myelofibrosis');
    assert.equal(res.total, mf.recordCount);
    assert.match(res.honestyNote, /未核实/);
    assert.match(res.honestyNote, /需人工核对/);
    assert.match(res.honestyNote, /快照会过期/);
  } finally {
    wb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

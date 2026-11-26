import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Workbench } from '../dsh/workbench.js';

test('mineru: token 0600 + masked status, local extract -> verify -> conflict, cloud NO_TOKEN', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mf-mineru-'));
  const tokenFile = join(dir, 'mineru-token');
  const wb = new Workbench({ root: dir, tokenFile, env: {} });
  try {
    const st0 = wb.mineruStatus();
    assert.equal(st0.configured, false);
    const st1 = wb.saveMineruToken('sk-test-token-9876');
    assert.equal(st1.configured, true);
    assert.equal(st1.masked, '****9876');
    assert.equal(st1.source, 'file');
    const mode = statSync(tokenFile).mode & 0o777;
    assert.equal(mode, 0o600);

    const imp = wb.mineruImport({ profileKey: 'mf-a', filename: 'lab.md', mime: 'text/markdown', size: 256 });
    assert.equal(imp.ok, true);
    const md = '报告日期：2026-11-27\n\n| 项目 | 结果 | 单位 |\n| --- | --- | --- |\n| 血红蛋白 Hb | 108 | g/L |\n| 血小板 PLT | 146 | 10^9/L |';
    const ext = wb.mineruExtractLocal({ batchId: imp.batchId, profileKey: 'mf-a', text: md });
    assert.equal(ext.ok, true);
    assert.ok(ext.candidates.length >= 2);
    assert.equal(ext.candidates[0].in_use, 0);

    const beforeLabs = wb.bootstrap().profiles['mf-a'].labs.length;
    const vr1 = wb.mineruVerify({
      batchId: imp.batchId,
      profileKey: 'mf-a',
      candidateIds: ext.candidates.map((c) => c.id)
    });
    assert.equal(vr1.ok, true);
    assert.equal(vr1.inserted, ext.candidates.length);
    assert.equal(vr1.conflicts, 0);
    assert.equal(wb.bootstrap().profiles['mf-a'].labs.length, beforeLabs + ext.candidates.length);

    const imp2 = wb.mineruImport({ profileKey: 'mf-a', filename: 'lab-dup.md', mime: 'text/markdown', size: 256 });
    const ext2 = wb.mineruExtractLocal({ batchId: imp2.batchId, profileKey: 'mf-a', text: md });
    const vr2 = wb.mineruVerify({
      batchId: imp2.batchId,
      profileKey: 'mf-a',
      candidateIds: ext2.candidates.map((c) => c.id)
    });
    assert.equal(vr2.inserted, 0);
    assert.equal(vr2.conflicts, ext2.candidates.length);

    const wbNoTok = new Workbench({ root: dir, tokenFile: join(dir, 'missing-token'), env: {} });
    try {
      const cld = await wbNoTok.mineruCloudExtract({ batchId: imp.batchId, profileKey: 'mf-a', filename: 'a.pdf', contentBase64: '' });
      assert.equal(cld.ok, false);
      assert.equal(cld.kind, 'NO_TOKEN');
    } finally {
      wbNoTok.close();
    }
  } finally {
    wb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

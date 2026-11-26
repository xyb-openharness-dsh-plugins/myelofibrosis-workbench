import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { Workbench } from '../dsh/workbench.js';

test('data-dir rejects home/Desktop/Downloads/tmp and persists valid subdir', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mf-datadir-'));
  const wb = new Workbench({ root: dir, tokenFile: join(dir, 'tok') });
  try {
    const home = homedir();
    for (const bad of [home, `${home}/Desktop`, `${home}/Downloads`, '/tmp', '/']) {
      const res = wb.setDataDir(bad);
      assert.equal(res.ok, false, `Should reject ${bad}`);
    }
    const good = join(dir, 'my-mf-records');
    const okRes = wb.setDataDir(good);
    assert.equal(okRes.ok, true);
    const got = wb.getDataDir();
    assert.equal(got.persisted, true);
    assert.equal(got.dir, okRes.dir);
  } finally {
    wb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

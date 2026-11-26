import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openTrialSnapshotDb } from './store.js';
import { loadDemoData } from './demo.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function synthId(prefix, rowid) {
  return `${prefix}-${String(rowid).padStart(4, '0')}`;
}

export function alertHint(code, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (code === 'plt' && value < 50) return 'PLT < 50×10⁹/L（严禁骤停芦可替尼，须立即由血液科医师核对停/换药方案）';
  if (code === 'plt' && value < 100) return 'PLT 50–100×10⁹/L（需按血小板分层阈值核对芦可替尼剂量）';
  if (code === 'hb' && value < 80) return 'Hb < 80 g/L（显著贫血，核对红细胞输血与贫血支持）';
  if (code === 'ferritin' && value >= 1000) return '铁蛋白 ≥ 1000 ng/mL（提示继发性铁过载，核对祛铁指征）';
  if (code === 'blasts_pct' && value >= 2) return '外周血原始细胞 ≥ 2%（密切随访变化）';
  return null;
}

export function readSnapshotMeta(rootDir = ROOT) {
  const mf = join(rootDir, 'research', 'myelofibrosis', 'manifest.json');
  if (!existsSync(mf)) return { snapshotDate: '未采集', recordCount: 0, relevant: 0, channels: [] };
  try {
    const j = JSON.parse(readFileSync(mf, 'utf8'));
    return {
      snapshotDate: j.snapshotDate || '未知',
      recordCount: j.recordCount || 0,
      relevant: j.relevantCount || 0,
      channels: j.channels || []
    };
  } catch {
    return { snapshotDate: '解析失败', recordCount: 0, relevant: 0, channels: [] };
  }
}

export function trialMatch(keyword = '', rootDir = ROOT) {
  const honestyNote = '快照记录仅代表历史登记字段，状态未核实、需人工核对官方登记原文，且快照会过期，不构成入组资格或医疗建议。';
  const db = openTrialSnapshotDb(rootDir);
  if (!db) {
    return { total: 0, items: [], keyword: String(keyword || ''), honestyNote };
  }
  try {
    const total = db.prepare('SELECT COUNT(*) AS n FROM trials').get().n;
    const kw = String(keyword || '').trim();
    const rows = kw
      ? db.prepare('SELECT record_id, source_id, title, study_type, sponsors, registry_numbers, dates, source_url, status_note, snapshot_date FROM trials WHERE title LIKE ? LIMIT 50').all(`%${kw}%`)
      : db.prepare('SELECT record_id, source_id, title, study_type, sponsors, registry_numbers, dates, source_url, status_note, snapshot_date FROM trials LIMIT 50').all();
    const items = rows.map((r) => ({
      trialKey: r.record_id,
      sourceId: r.source_id,
      title: r.title,
      studyType: r.study_type,
      sponsor: r.sponsors ? JSON.parse(r.sponsors) : null,
      registryNumbers: r.registry_numbers ? JSON.parse(r.registry_numbers) : [],
      dates: r.dates ? JSON.parse(r.dates) : null,
      sourceUrl: r.source_url,
      statusNote: r.status_note,
      snapshotDate: r.snapshot_date,
      fictional: false
    }));
    return { total, items, keyword: kw, honestyNote };
  } finally {
    db.close();
  }
}

export function readBootstrap(db, rootDir = ROOT) {
  const D = loadDemoData();
  const metricGroups = db.prepare('SELECT group_key AS key, title, sort_order AS "order", description AS desc FROM metric_groups ORDER BY sort_order').all();
  const metricDefs = db.prepare('SELECT code, title, unit, group_key AS "group", kind, ref_range AS refRange, ref_rule AS ctcae FROM metric_defs ORDER BY rowid').all();
  const subjects = db.prepare('SELECT profile_key, name, tag, meta_json, action_plan_json, is_demo, created_on FROM subjects ORDER BY rowid').all();

  const profiles = {};
  for (const s of subjects) {
    const pk = s.profile_key;
    const facts = db.prepare('SELECT fact_key, fact_value FROM profile_facts WHERE profile_key = ? ORDER BY rowid').all(pk);
    const meta = JSON.parse(s.meta_json || '{}');
    for (const f of facts) meta[f.fact_key] = f.fact_value;

    const workups = db.prepare('SELECT rowid, recorded_on AS date, category, title, result_summary AS result, status_label AS status, source FROM pathology_workups WHERE profile_key = ? ORDER BY rowid DESC').all(pk)
      .map((r) => ({ ...r, id: synthId('workup', r.rowid) }));
    const labs = db.prepare('SELECT rowid, code, value, unit, measured_on AS date, org, method, ref_range AS refRange, source FROM lab_results WHERE profile_key = ? ORDER BY rowid').all(pk)
      .map((r) => ({ ...r, id: synthId('lab', r.rowid), alert: alertHint(r.code, r.value) }));
    const treatments = db.prepare('SELECT rowid, kind, start_on AS date, end_on AS endDate, title, category, detail, status_label AS status, org FROM treatments WHERE profile_key = ? ORDER BY rowid').all(pk)
      .map((r) => ({ ...r, id: synthId('treatment', r.rowid) }));
    const questions = db.prepare('SELECT rowid, asked_on AS date, body AS text, status_label AS status, is_private FROM questions WHERE profile_key = ? ORDER BY rowid DESC').all(pk)
      .map((r) => ({ ...r, id: synthId('question', r.rowid), is_private: Boolean(r.is_private) }));
    const hospitals = db.prepare('SELECT rowid, name, role_label AS role, note FROM hospitals WHERE profile_key = ? ORDER BY rowid').all(pk)
      .map((r) => ({ ...r, id: synthId('hospital', r.rowid) }));
    const reports = db.prepare('SELECT rowid, title, reported_on AS date, report_type AS type, status_label AS status, source FROM reports WHERE profile_key = ? ORDER BY rowid DESC').all(pk)
      .map((r) => ({ ...r, id: synthId('report', r.rowid) }));
    const docs = db.prepare('SELECT rowid, title, file_path AS filePath, mime_type AS mimeType, created_on AS date FROM docs WHERE profile_key = ? ORDER BY rowid DESC').all(pk)
      .map((r) => ({ ...r, id: synthId('doc', r.rowid) }));
    const mind = db.prepare('SELECT rowid, kind, author_role AS role, recorded_on AS date, body AS text, impact, is_private FROM mind_entries WHERE profile_key = ? ORDER BY rowid DESC').all(pk)
      .map((r) => ({ ...r, id: synthId('mind', r.rowid), is_private: Boolean(r.is_private) }));
    const savedTrials = db.prepare('SELECT trial_key AS trialKey, saved_on AS savedOn, state_label AS state FROM saved_trials WHERE profile_key = ? ORDER BY rowid').all(pk);

    profiles[pk] = {
      profileKey: pk,
      name: s.name,
      tag: s.tag,
      is_demo: s.is_demo,
      createdOn: s.created_on,
      meta,
      actionPlan: JSON.parse(s.action_plan_json || '[]'),
      workups,
      labs,
      treatments,
      questions,
      hospitals,
      reports,
      docs,
      mind,
      savedTrials
    };
  }

  const snapMeta = readSnapshotMeta(rootDir);
  const tm = trialMatch('', rootDir);

  return {
    profiles,
    metricGroups,
    metricDefs,
    snapshotMeta: snapMeta,
    fictionalTrials: D.FICTIONAL_TRIALS,
    realSampleTrials: tm.items.slice(0, 4)
  };
}

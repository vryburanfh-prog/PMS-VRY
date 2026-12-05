'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json'), 'utf8'));
const databaseSource = fs.readFileSync(path.join(root, 'Database.gs'), 'utf8');

function sourceTabInventory() {
  const match = databaseSource.match(/TABS:\s*\{([\s\S]*?)\n\s*\}\s*\n\s*\};/);
  assert.ok(match, 'DB_CONFIG.TABS must be declared');
  return [...match[1].matchAll(/([A-Z0-9_]+):\s*'([^']+)'/g)]
    .map(item => ({ tableKey: item[1], sheetName: item[2] }));
}

test('Phase 1–5 schema inventory covers every current DB_CONFIG tab exactly once', () => {
  const source = sourceTabInventory();
  assert.equal(source.length, 45);
  assert.equal(manifest.tables.length, source.length);
  const actual = manifest.tables.map(item => ({ tableKey: item.tableKey, sheetName: item.sheetName }));
  assert.deepEqual(actual, source);
  assert.equal(new Set(manifest.tables.map(item => item.tableKey)).size, source.length);
});

test('schema draft fails closed for fresh initialization until legacy headers are recovered', () => {
  assert.equal(manifest.status, 'DRAFT_INCOMPLETE');
  assert.equal(manifest.authoritativeForFreshInitialization, false);
  assert.equal(manifest.liveDatabaseMutationAuthorized, false);
  assert.ok(manifest.summary.legacyOrPartialHeaderDefinitions > 0);
  assert.ok(manifest.tables.some(item => item.status === 'legacy-base-header-not-yet-canonicalized'));
  assert.match(manifest.sourceOfTruthPolicy, /Do not initialize a fresh database from this draft/);
});

test('newer architecture tables are represented, including EVM, governance, change sets and idempotency', () => {
  const keys = new Set(manifest.tables.map(item => item.tableKey));
  [
    'MAIN_WBS','ACTIVITIES','SUB_ACTIVITIES','TASKS','PROJECT_CALENDARS',
    'CHANGE_REQUESTS','CHANGE_APPROVALS','UNIFIED_ACTIONS','MEETINGS',
    'DOCUMENT_REGISTER','QUALITY_INSPECTIONS','QUALITY_NCR','QUALITY_ACTIONS',
    'QUALITY_ACCEPTANCE','EVM_COST_BASELINES','EVM_EARNED_VALUE_EVIDENCE',
    'EVM_ACTUAL_COSTS','EVM_PERIOD_SNAPSHOTS','EVM_PERIOD_CONTROLS',
    'CHANGE_SET_JOURNAL','API_REQUEST_LEDGER'
  ].forEach(key => assert.ok(keys.has(key), 'missing schema table ' + key));
});

test('all declared header arrays and additive extensions have unique non-empty field names', () => {
  for (const table of manifest.tables) {
    for (const headers of [table.headers || [], table.additiveHeaders || [], table.changeSetMetadataHeaders || []]) {
      assert.equal(headers.every(header => typeof header === 'string' && header.trim()), true,
        table.tableKey + ' contains an empty/non-string header');
      assert.equal(new Set(headers).size, headers.length, table.tableKey + ' contains duplicate headers');
    }
    assert.ok(table.status, table.tableKey + ' must declare schema completeness status');
  }
});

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
  const dbConfigTables = manifest.tables.filter(item => !item.auxiliary)
    .map(item => ({ tableKey: item.tableKey, sheetName: item.sheetName }));
  assert.deepEqual(dbConfigTables, source);
  assert.equal(manifest.summary.dbConfigTabs, source.length);
  assert.equal(manifest.summary.auxiliaryTabs, 3);
  assert.deepEqual(manifest.tables.filter(item => item.auxiliary).map(item => item.sheetName).sort(),
    ['Client_Presentations', 'Escalations', 'PMO_Snapshots'].sort());
  assert.equal(new Set(manifest.tables.map(item => item.tableKey)).size, manifest.tables.length);
});

test('schema draft remains non-authoritative until source-first schema reconciliation is complete', () => {
  assert.equal(manifest.status, 'DRAFT_INCOMPLETE');
  assert.equal(manifest.authoritativeForFreshInitialization, false);
  assert.equal(manifest.liveDatabaseMutationAuthorized, false);
  assert.ok(manifest.summary.legacyOrPartialHeaderDefinitions > 0);
  assert.ok(manifest.tables.some(item => item.status === 'legacy-base-header-not-yet-canonicalized'));
  assert.match(manifest.sourceOfTruthPolicy, /current approved application source and its persisted data contracts are authoritative/i);
  assert.match(manifest.sourceOfTruthPolicy, /Google Sheets must adapt to the canonical schema/i);
});

test('newer architecture tables are represented, including EVM, governance, change sets and idempotency', () => {
  const keys = new Set(manifest.tables.map(item => item.tableKey));
  [
    'PROJECTS','BASELINES','MAIN_WBS','ACTIVITIES','SUB_ACTIVITIES','TASKS','PROJECT_CALENDARS',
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


test('source-defined authentication, escalation, PMO snapshot and client-deck headers match the manifest', () => {
  const security = fs.readFileSync(path.join(root, 'Security.gs'), 'utf8');
  const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
  const readArray = (source, name) => {
    const index = source.indexOf(name);
    assert.ok(index >= 0, 'missing header constant ' + name);
    const start = source.indexOf('[', index);
    let depth = 0, quote = null, escaped = false, end = -1;
    for (let i = start; i < source.length; i++) {
      const ch = source[i];
      if (quote) { if (escaped) escaped = false; else if (ch === '\\\\') escaped = true; else if (ch === quote) quote = null; continue; }
      if (ch === "'" || ch === '"') quote = ch;
      else if (ch === '[') depth++;
      else if (ch === ']') { depth--; if (!depth) { end = i; break; } }
    }
    return [...source.slice(start, end + 1).matchAll(/['"]([^'"]+)['"]/g)].map(match => match[1]);
  };
  const expectations = [
    ['AUTH_CREDENTIALS', readArray(security, 'AUTH_CREDENTIAL_HEADERS_')],
    ['AUTH_SESSIONS', readArray(security, 'AUTH_SESSION_HEADERS_')],
    ['ESCALATIONS', readArray(code, 'PHASE18_HEADERS_')],
    ['PMO_SNAPSHOTS', readArray(code, 'PHASE19_HEADERS_')],
    ['CLIENT_PRESENTATIONS', readArray(code, 'CLIENT_DECKS_HEADERS_')]
  ];
  for (const [key, headers] of expectations) {
    assert.deepEqual(manifest.tables.find(item => item.tableKey === key).headers, headers, key);
  }
});


test('manifest full and additive headers match every declared Database.gs migration definition', () => {
  const calls = [];
  let offset = 0;
  while ((offset = databaseSource.indexOf('ensureSheetAndHeaders(DB_CONFIG.TABS.', offset)) >= 0) {
    const match = databaseSource.slice(offset).match(/^ensureSheetAndHeaders\(DB_CONFIG\.TABS\.([A-Z0-9_]+),\s*\[/);
    if (!match) { offset += 10; continue; }
    const tableKey = match[1];
    const start = offset + match[0].length - 1;
    let depth = 0, quote = null, escaped = false, end = -1;
    for (let i = start; i < databaseSource.length; i++) {
      const ch = databaseSource[i];
      if (quote) { if (escaped) escaped = false; else if (ch === '\\\\') escaped = true; else if (ch === quote) quote = null; continue; }
      if (ch === "'" || ch === '"' || ch === '\`') quote = ch;
      else if (ch === '[') depth++;
      else if (ch === ']') { depth--; if (!depth) { end = i; break; } }
    }
    assert.ok(end > start, 'unterminated header array for ' + tableKey);
    const headers = [...databaseSource.slice(start, end + 1).matchAll(/['"]([^'"]+)['"]/g)].map(item => item[1]);
    const tail = databaseSource.slice(end + 1, end + 80);
    const createIfMissing = (tail.match(/,\s*(true|false)\s*\)/) || [])[1] === 'true';
    calls.push({ tableKey, headers, createIfMissing });
    offset = end + 1;
  }
  for (const call of calls) {
    const table = manifest.tables.find(item => item.tableKey === call.tableKey);
    assert.ok(table, 'missing manifest entry for migration table ' + call.tableKey);
    assert.deepEqual(call.createIfMissing ? table.headers : table.additiveHeaders, call.headers,
      call.tableKey + ' migration headers differ from manifest');
  }
});


test('database template copies include auxiliary PMO sheets with source-defined header fallbacks', () => {
  const codeSource = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');
  const start = codeSource.indexOf('function apiCreateDatabaseTemplateCopy(');
  assert.ok(start >= 0);
  const body = codeSource.slice(start, start + 10000);
  for (const name of ['Escalations', 'PMO_Snapshots', 'Client_Presentations']) {
    assert.ok(body.includes("name: '" + name + "'"), 'template must include ' + name);
  }
  assert.match(body, /PHASE18_HEADERS_/);
  assert.match(body, /PHASE19_HEADERS_/);
  assert.match(body, /CLIENT_DECKS_HEADERS_/);
  assert.match(body, /var ownsLock = !lock\.hasLock\(\)/);
  assert.match(body, /DATABASE_TEMPLATE_EXPORT/);
  assert.match(body, /writeAuditLog_\(ctx, auditAction/);
  assert.match(body, /DriveApp\.getFileById\(template\.getId\(\)\)\.setTrashed\(true\)/);
  assert.match(body, /deleteRecordsByIds_\(DB_CONFIG\.TABS\.AUDIT_LOGS/);
});


test('retired Sub WBS compatibility tab is not a fresh-initialization header blocker', () => {
  const subWbs = manifest.tables.find(item => item.tableKey === 'SUB_WBS');
  assert.ok(subWbs);
  assert.equal(subWbs.freshInitializationRequired, false);
  assert.equal(subWbs.status, 'retired-optional-compatibility-no-fresh-header');
  assert.equal(manifest.summary.optionalCompatibilityTablesWithoutFreshHeader, 1);
  assert.equal(manifest.summary.requiredFreshInitializationHeaderGaps, 18);
  assert.equal(manifest.unresolvedRequiredHeaderTables.length, 18);
  assert.ok(!manifest.unresolvedRequiredHeaderTables.includes('SUB_WBS'));
});

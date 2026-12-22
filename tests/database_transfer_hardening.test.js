'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

function functionBody(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function ' + name);
  const next = source.indexOf('\nfunction ', start + 1);
  return source.slice(start, next < 0 ? source.length : next);
}

test('backup verifier reopens the spreadsheet and compares copied structure', () => {
  const body = functionBody(code, 'verifyDatabaseBackupCopy_');
  assert.match(body, /SpreadsheetApp.openById/);
  assert.match(body, /sourceSheets.length !== backupSheets.length/);
  assert.match(body, /sourceName !== backupName/);
  assert.match(body, /sourceRows !== backupSheet.getLastRow/);
  assert.match(body, /JSON.stringify\(sourceHeaders\) !== JSON.stringify\(backupHeaders\)/);
  assert.match(body, /REOPENED_TAB_ORDER_DIMENSIONS_AND_HEADERS/);
});

test('backup endpoint acquires the script lock and verifies the copy before audit', () => {
  const body = functionBody(code, 'apiCreateDatabaseBackupCopy');
  assert.ok(body.indexOf('lock.waitLock(30000)') < body.indexOf('makeCopy('));
  assert.ok(body.indexOf('makeCopy(') < body.indexOf('verifyDatabaseBackupCopy_('));
  assert.ok(body.indexOf('verifyDatabaseBackupCopy_(') < body.indexOf('writeAuditLog_('));
  assert.ok(body.includes('lock.releaseLock()'));
});

test('restore journal is independent and records lifecycle events', () => {
  const helper = functionBody(code, 'persistDatabaseRestoreJournal_');
  const restore = functionBody(code, 'apiRestoreDatabaseFromGoogleSheet');
  assert.match(helper, /PropertiesService.getScriptProperties/);
  assert.match(helper, /setProperty\(key, serialized\)/);
  for (const event of ['STARTED', 'TABLE_STARTED', 'TABLE_COMPLETED', 'COMPLETED', 'FAILED']) {
    assert.ok(restore.includes("persistDatabaseRestoreJournal_(operationId, '" + event + "'"), event);
  }
  assert.match(restore, /schemaMutationStarted: schemaMutationStarted/);
  assert.match(restore, /dataMutationStarted: dataMutationStarted/);
});

test('restore marks schema mutations uncertain before creating tabs or adding columns', () => {
  const restore = functionBody(code, 'apiRestoreDatabaseFromGoogleSheet');
  assert.ok(restore.indexOf('mutationStarted = true; schemaMutationStarted = true;') < restore.indexOf('target.insertSheet(item.tab)'));
  assert.ok(restore.indexOf('mutationStarted = true; schemaMutationStarted = true;') < restore.indexOf('item.dst.insertColumnAfter(item.cols - 1)'));
  assert.match(restore, /DO NOT RETRY/);
});

test('database transfer UI accurately names backup and discloses restore limitations', () => {
  assert.match(html, /Create Full Database Backup/);
  assert.match(html, /matching tab order, dimensions and headers/);
  assert.match(html, /Spreadsheet presentation settings .* are not restored/);
  assert.match(html, /Independent restore journal/);
});


function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing function ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, line = false, block = false;
  for (let i = open + 1; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { line = true; i++; continue; }
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unclosed function ' + name);
}

test('independent restore journal stores the full 30-tab lifecycle within the safe property limit', () => {
  const store = new Map();
  const sandbox = {
    PropertiesService: { getScriptProperties: () => ({
      getProperty: key => store.get(key) || null,
      setProperty: (key, value) => store.set(key, value)
    }) }
  };
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, 'persistDatabaseRestoreJournal_') +
    '\\nglobalThis.writeJournal = persistDatabaseRestoreJournal_;').runInContext(sandbox);
  const tabs = ['Projects','Module','Activity','Task','Progress_Updates','Weekly_Reports','Procurement_Logistics',
    'Financial_Monitoring','Escalations','Escalation_Project_Links','PMO_Snapshots','Client_Presentations',
    'Audit_Logs','Users','Auth_Credentials','Auth_Sessions','Role_Permissions','System_Settings','Project_Assignments',
    'Team_Workload','Issues','Risks','Approvals','Change_Requests','Quality_Inspections','Safety_Incidents',
    'Lessons_Learned','PMO_Digest_Dispatches','Import_Export_History','Roles'];
  const start = sandbox.writeJournal('RST-30-TABS', 'STARTED', { stage: 'RESTORE_JOURNAL_START', backupId: 'BACKUP-1', tableCount: 30 });
  tabs.forEach((tab, index) => {
    sandbox.writeJournal('RST-30-TABS', 'TABLE_STARTED', { stage: 'TABLE_JOURNAL_START', tab, tableIndex: index + 1, tableCount: 30, completedTabCount: index });
    sandbox.writeJournal('RST-30-TABS', 'TABLE_COMPLETED', { stage: 'TABLE_JOURNAL_COMPLETE', tab, tableIndex: index + 1, tableCount: 30, completedTabCount: index + 1 });
  });
  const complete = sandbox.writeJournal('RST-30-TABS', 'COMPLETED', { stage: 'FINAL_AUDIT', tableCount: 30, completedTabCount: 30, backupId: 'BACKUP-1' });
  const serialized = store.get(start.key);
  const journal = JSON.parse(serialized);
  assert.equal(complete.eventCount, 62);
  assert.equal(journal.events.length, 62);
  assert.equal(journal.events.at(-1)[0], 'COMPLETED');
  assert.ok(serialized.length < 8500, 'journal must remain below the per-value safety limit');
});

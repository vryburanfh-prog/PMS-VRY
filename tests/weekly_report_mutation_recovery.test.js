'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');

function extractFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const open = source.indexOf('{', start);
  let depth = 1, quote = '', escaped = false, lineComment = false, blockComment = false;
  let i = open + 1;
  for (; i < source.length && depth > 0; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escaped) { escaped = false; continue; } if (c === '\\') { escaped = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') depth--;
  }
  assert.equal(depth, 0, 'Unclosed function: ' + name);
  return source.slice(start, i);
}

function loadFunction(name, globals) {
  const sandbox = Object.assign({ assertWeeklyReportRetentionHeaders_: () => ({ added: [] }), normalizeWeeklyReportRecord_: record => Object.assign({}, record || {}, { Report_Status: String(record && record.Report_Status || 'Submitted') }) }, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, 'validateWeeklyReportPeriod_')).runInContext(sandbox);
  new vm.Script(extractFunction(code, 'normalizeWeeklyReportSnapshotSource_')).runInContext(sandbox);
  new vm.Script(extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('Weekly Report mutation lock is acquired and always released', () => {
  const calls = [];
  const lock = {
    hasLock: () => false,
    waitLock: ms => calls.push(['wait', ms]),
    releaseLock: () => calls.push(['release'])
  };
  const withLock = loadFunction('withWeeklyReportMutationLock_', { LockService: { getScriptLock: () => lock } });
  assert.equal(withLock(() => 'done'), 'done');
  assert.deepEqual(calls, [['wait', 30000], ['release']]);
});

test('Weekly Report partial-failure audit captures stage and persistence without masking secondary audit errors', () => {
  const audit = loadFunction('auditWeeklyReportMutationPartialFailure_', {
    writeAuditLog_: () => { throw new Error('secondary audit unavailable'); }
  });
  assert.doesNotThrow(() => audit(
    { user: { fullName: 'Tester' } }, 'UPDATE', 'WKR-1', 'WEEKLY_REPORT_PRIMARY_AUDIT',
    true, true, false, { Report_ID: 'WKR-1', _rowIndex: 4 },
    { Report_ID: 'WKR-1', Remarks: 'attempted' },
    { Report_ID: 'WKR-1', Remarks: 'persisted', _rowIndex: 4 }, true,
    new Error('primary audit unavailable')
  ));
});

test('Weekly Report create audits persisted row after primary audit failure and rethrows original error', () => {
  let saved = null, secondary = null, auditCalls = 0;
  const ctx = { user: { fullName: 'Tester', email: 'tester@example.invalid' } };
  const save = loadFunction('apiSaveWeeklyReportLocked_', {
    normalizeWeeklyReportRecord_: x => Object.assign({}, x || {}, { Report_Status: String(x && x.Report_Status || 'Submitted') }),
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    findRecordRowById_: (table, column, id) => {
      if (table === 'Projects') return { Project_ID: 'P1', Project_Manager: 'PM' };
      if (table === 'Weekly_Reports' && saved && saved.Report_ID === id) return Object.assign({}, saved, { _rowIndex: 7 });
      return null;
    },
    assertRecordProjectOwnership_: () => {},
    assertPermission_: () => ctx,
    getTableRecords_: () => [],
    isTruthySheetFlag_: () => false,
    buildProjectWbsProgressProjection_: () => ({}),
    calculateProjectProgressSummaryFromProjection_: () => ({ available: true, overallPlanned: 25, overallActual: 20 }),
    generateNextId_: () => 'WKR-1',
    getNowTimestamp_: () => '2026-12-20T00:00:00Z',
    insertRecord_: (table, record) => { saved = Object.assign({}, record); },
    writeAuditLog_: () => { auditCalls++; if (auditCalls === 1) throw new Error('primary audit unavailable'); },
    auditWeeklyReportMutationPartialFailure_: (...args) => { secondary = args; }
  });
  assert.throws(() => save('P1', {
    Reporting_Week: '2026-W51', Reporting_Period: '2026-12-14 to 2026-12-20',
    Overall_Planned_Progress: 25, Overall_Actual_Progress: 20
  }), /primary audit unavailable/);
  assert.equal(saved.Report_ID, 'WKR-1');
  assert.equal(secondary[1], 'CREATE');
  assert.equal(secondary[3], 'WEEKLY_REPORT_PRIMARY_AUDIT');
  assert.equal(secondary[5], true);
  assert.equal(secondary[6], false);
  assert.equal(secondary[8].Report_ID, 'WKR-1');
  assert.equal(secondary[9].Report_ID, 'WKR-1');
  assert.equal(secondary[10], true);
});

test('Draft Weekly Report delete records the post-delete missing row when its primary audit fails', () => {
  let row = { Report_ID: 'WKR-2', Project_ID: 'P1', Report_Status: 'Draft', _rowIndex: 8 };
  let secondary = null;
  const del = loadFunction('apiDeleteWeeklyReportLocked_', {
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports' } },
    assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.invalid' } }),
    findRecordRowById_: () => row ? Object.assign({}, row) : null,
    getMasterSpreadsheet_: () => ({ getSheetByName: () => ({ deleteRow: () => { row = null; } }) }),
    invalidateTableCache_: () => {},
    writeAuditLog_: () => { throw new Error('delete audit unavailable'); },
    auditWeeklyReportMutationPartialFailure_: (...args) => { secondary = args; }
  });
  assert.throws(() => del('P1', 'WKR-2'), /delete audit unavailable/);
  assert.equal(row, null);
  assert.equal(secondary[1], 'DELETE');
  assert.equal(secondary[3], 'WEEKLY_REPORT_PRIMARY_AUDIT');
  assert.equal(secondary[5], true);
  assert.equal(secondary[8], null);
  assert.equal(secondary[9], null);
  assert.equal(secondary[10], true);
});

test('Public Weekly Report endpoints serialize save and delete through the same lock', () => {
  const save = extractFunction(code, 'apiSaveWeeklyReport');
  const del = extractFunction(code, 'apiDeleteWeeklyReport');
  assert.match(save, /withWeeklyReportMutationLock_/);
  assert.match(save, /apiSaveWeeklyReportLocked_/);
  assert.match(del, /withWeeklyReportMutationLock_/);
  assert.match(del, /apiDeleteWeeklyReportLocked_/);
  assert.match(extractFunction(code, 'apiDeleteWeeklyReportLocked_'), /invalidateTableCache_/);
});

test('Weekly Report update audits the persisted replacement after primary audit failure', () => {
  const original = { Report_ID: 'WKR-3', Project_ID: 'P1', Reporting_Week: '2026-W50', Reporting_Period: '2026-12-07 to 2026-12-13', _rowIndex: 9 };
  let persisted = Object.assign({}, original), secondary = null, auditCalls = 0;
  const ctx = { user: { fullName: 'Editor', email: 'editor@example.invalid' } };
  const save = loadFunction('apiSaveWeeklyReportLocked_', {
    normalizeWeeklyReportRecord_: x => Object.assign({}, x || {}, { Report_Status: String(x && x.Report_Status || 'Submitted') }),
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports', MAIN_WBS: 'Module', SUB_WBS: 'Activity', ACTIVITIES: 'Task', PROJECTS: 'Projects' } },
    findRecordRowById_: (table, column, id) => {
      if (table === 'Projects') return { Project_ID: 'P1', Project_Manager: 'PM' };
      if (table === 'Weekly_Reports' && id === 'WKR-3') return Object.assign({}, persisted);
      return null;
    },
    assertRecordProjectOwnership_: () => {},
    assertPermission_: () => ctx,
    getTableRecords_: () => [],
    isTruthySheetFlag_: () => false,
    buildProjectWbsProgressProjection_: () => ({}),
    calculateProjectProgressSummaryFromProjection_: () => ({ available: true, overallPlanned: 30, overallActual: 22 }),
    getNowTimestamp_: () => '2026-12-20T01:00:00Z',
    updateRecordById_: (table, column, id, record) => { persisted = Object.assign({}, record, { _rowIndex: 9 }); },
    writeAuditLog_: () => { auditCalls++; if (auditCalls === 1) throw new Error('update audit unavailable'); },
    auditWeeklyReportMutationPartialFailure_: (...args) => { secondary = args; }
  });
  assert.throws(() => save('P1', {
    Report_ID: 'WKR-3', Reporting_Week: '2026-W50', Reporting_Period: '2026-12-07 to 2026-12-13',
    Overall_Planned_Progress: 30, Overall_Actual_Progress: 22, Remarks: 'corrected narrative'
  }), /update audit unavailable/);
  assert.equal(persisted.Remarks, 'corrected narrative');
  assert.equal(secondary[1], 'UPDATE');
  assert.equal(secondary[3], 'WEEKLY_REPORT_PRIMARY_AUDIT');
  assert.equal(secondary[5], true);
  assert.equal(secondary[6], false);
  assert.equal(secondary[8].Report_ID, 'WKR-3');
  assert.equal(secondary[9].Remarks, 'corrected narrative');
  assert.equal(secondary[10], true);
});


test('Submitted and legacy Weekly Reports cannot be hard-deleted', () => {
  for (const state of ['Submitted', '']) {
    const del = loadFunction('apiDeleteWeeklyReportLocked_', {
      DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports' } },
      assertPermission_: () => ({ user: { fullName: 'Tester', email: 'tester@example.invalid' } }),
      findRecordRowById_: () => ({ Report_ID: 'WKR-LOCK', Project_ID: 'P1', Report_Status: state, _rowIndex: 4 }),
      getMasterSpreadsheet_: () => ({ getSheetByName: () => ({ deleteRow: () => { throw new Error('must not delete'); } }) }),
      invalidateTableCache_: () => {},
      writeAuditLog_: () => {}
    });
    assert.throws(() => del('P1', 'WKR-LOCK'), /Only Draft Weekly Reports/);
  }
});

test('Voiding requires a reason and retains the record with actor, timestamp and audit event', () => {
  let row = { Report_ID: 'WKR-VOID', Project_ID: 'P1', Report_Status: 'Submitted', _rowIndex: 5 };
  let audit = null, update = null;
  const globals = {
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports' } },
    assertPermission_: () => ({ user: { fullName: 'Reviewer', email: 'reviewer@example.invalid' } }),
    findRecordRowById_: () => Object.assign({}, row),
    getNowTimestamp_: () => '2026-12-20T08:00:00Z',
    updateRecordById_: (table, key, id, values) => { update = values; row = Object.assign({}, row, values); },
    invalidateTableCache_: () => {},
    writeAuditLog_: (...args) => { audit = args; },
    auditWeeklyReportMutationPartialFailure_: () => {}
  };
  const voidReport = loadFunction('apiVoidWeeklyReportLocked_', globals);
  assert.throws(() => voidReport('P1', 'WKR-VOID', '  '), /reason is required/);
  const result = voidReport('P1', 'WKR-VOID', 'Superseded by corrected report WKR-NEW');
  assert.equal(result.success, true);
  assert.equal(row.Report_Status, 'Voided');
  assert.equal(row.Void_Reason, 'Superseded by corrected report WKR-NEW');
  assert.equal(row.Voided_By, 'Reviewer');
  assert.equal(row.Voided_At, '2026-12-20T08:00:00Z');
  assert.equal(audit[1], 'VOID_WEEKLY_REPORT');
});

test('Draft and already-voided Weekly Reports cannot be voided again', () => {
  for (const state of ['Draft', 'Voided']) {
    const voidReport = loadFunction('apiVoidWeeklyReportLocked_', {
      DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports' } },
      assertPermission_: () => ({ user: { fullName: 'Reviewer', email: 'reviewer@example.invalid' } }),
      findRecordRowById_: () => ({ Report_ID: 'WKR-X', Project_ID: 'P1', Report_Status: state }),
      getNowTimestamp_: () => '2026-12-20T08:00:00Z'
    });
    if (state === 'Draft') assert.throws(() => voidReport('P1', 'WKR-X', 'Reason'), /Draft reports should be deleted/);
    else assert.throws(() => voidReport('P1', 'WKR-X', 'Reason'), /already voided/);
  }
});


test('Approved Weekly Reports may be voided with reason and remain retained', () => {
  let row = { Report_ID: 'WKR-APPROVED', Project_ID: 'P1', Report_Status: 'Approved', _rowIndex: 6 };
  const audit = [];
  const voidReport = loadFunction('apiVoidWeeklyReportLocked_', {
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports' } },
    assertPermission_: () => ({ user: { fullName: 'Approver', email: 'approver@example.invalid' } }),
    findRecordRowById_: () => Object.assign({}, row),
    getNowTimestamp_: () => '2026-12-20T09:00:00Z',
    updateRecordById_: (table, key, id, values) => { row = Object.assign({}, row, values); },
    invalidateTableCache_: () => {},
    writeAuditLog_: (...args) => audit.push(args)
  });
  const result = voidReport('P1', 'WKR-APPROVED', 'Replaced by approved corrected report.');
  assert.equal(result.success, true);
  assert.equal(row.Report_Status, 'Voided');
  assert.equal(audit[0][1], 'VOID_WEEKLY_REPORT');
});

test('Weekly Report lifecycle schema validation fails closed without changing sheet structure', () => {
  const required = ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of'];
  let inserted = 0, writes = 0, invalidated = false;
  let headers = ['Report_ID', 'Project_ID'];
  const sheet = {
    getLastColumn: () => headers.length,
    getRange: () => ({
      getValues: () => [headers.slice()],
      setValues: () => { writes++; }
    }),
    insertColumnsAfter: () => { inserted++; }
  };
  const validate = loadFunction('assertWeeklyReportRetentionHeaders_', {
    DB_CONFIG: { TABS: { WEEKLY_REPORTS: 'Weekly_Reports' } },
    getMasterSpreadsheet_: () => ({ getSheetByName: () => sheet }),
    invalidateTableCache_: () => { invalidated = true; }
  });
  assert.throws(() => validate(), error => {
    assert.match(error.message, /SCHEMA_MIGRATION_REQUIRED/);
    for (const name of required) assert.match(error.message, new RegExp(name));
    return true;
  });
  assert.equal(inserted, 0);
  assert.equal(writes, 0);
  assert.equal(invalidated, false);

  headers = ['Report_ID', 'Project_ID', ...required];
  const valid = validate();
  assert.equal(valid.valid, true);
  assert.deepEqual(Array.from(valid.headers), headers);
  assert.equal(inserted, 0);
  assert.equal(writes, 0);

  headers = ['Report_ID', 'Project_ID', ...required, 'Report_Status'];
  assert.throws(() => validate(), /duplicated: Report_Status/);
  assert.equal(inserted, 0);
  assert.equal(writes, 0);
});

test('Weekly Report save, delete and void validate schema before mutating records', () => {
  const mutationTokens = {
    apiSaveWeeklyReportLocked_: 'insertRecord_',
    apiDeleteWeeklyReportLocked_: 'deleteRow',
    apiVoidWeeklyReportLocked_: 'updateRecordById_'
  };
  for (const [name, mutationToken] of Object.entries(mutationTokens)) {
    const body = extractFunction(code, name);
    const validationIndex = body.indexOf('assertWeeklyReportRetentionHeaders_()');
    const mutationIndex = body.indexOf(mutationToken);
    assert.ok(validationIndex >= 0, name + ' must validate the schema');
    assert.ok(mutationIndex > validationIndex, name + ' must validate before record mutation');
    assert.doesNotMatch(body, /ensureWeeklyReportRetentionHeaders_/);
  }
});

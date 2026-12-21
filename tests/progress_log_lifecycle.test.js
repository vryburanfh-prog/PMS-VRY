'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const code = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'index.html'), 'utf8');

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
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(code, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('Save API forces every Progress Log write to Submitted regardless of payload status', () => {
  const save = extractFunction(code, 'apiSaveProgressLogLocked_');
  assert.match(save, /const statusVal = 'Submitted';/);
  assert.doesNotMatch(save, /payload\.Approval_Status/);
  assert.match(save, /Approval_Status: statusVal/);
  assert.match(save, /Submitted_By: existing \? String\(existing\.Submitted_By/);
});

test('Reviewed Progress Logs are immutable for privileged editors as well as team members', () => {
  const save = loadFunction('apiSaveProgressLogLocked_', {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates' } },
    findRecordRowById_: () => ({ Log_ID: 'LOG-1', Project_ID: 'P1', Approval_Status: 'Approved' }),
    assertRecordProjectOwnership_: () => {},
    assertPermission_: () => ({ role: 'Administrator', email: 'admin@example.invalid' })
  });
  assert.throws(() => save('P1', { Log_ID: 'LOG-1' }), /immutable/);
});

test('Only Submitted logs can enter the review transition', () => {
  const review = loadFunction('apiReviewProgressLogLocked_', {
    DB_CONFIG: { TABS: { PROGRESS_UPDATES: 'Progress_Updates' } },
    assertPermission_: () => ({ user: { fullName: 'Reviewer', email: 'reviewer@example.invalid' } }),
    findRecordRowById_: () => ({ Log_ID: 'LOG-2', Project_ID: 'P1', Approval_Status: 'Rejected' })
  });
  assert.throws(() => review('P1', 'LOG-2', 'Approved', false), /Only Submitted/);
});

test('An applied log is detected from the durable application audit event', () => {
  const applied = loadFunction('hasProgressLogBeenApplied_', {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    getTableRecords_: () => [
      { Action: 'CREATE_PROGRESS_LOG', Record_ID: 'LOG-3' },
      { Action: 'APPLY_PROGRESS_LOG', Record_ID: 'LOG-4' }
    ]
  });
  assert.equal(applied('LOG-4'), true);
  assert.equal(applied('LOG-3'), false);
  assert.equal(applied(''), false);
});

test('Correction submissions must reference reviewed evidence and preserve execution scope', () => {
  const save = extractFunction(code, 'apiSaveProgressLogLocked_');
  assert.match(save, /payload\.Correction_Of_Log_ID/);
  assert.match(save, /originalLog\.Project_ID/);
  assert.match(save, /originalLog\.Approval_Status/);
  assert.match(save, /originalLog\.Activity_ID/);
  assert.match(save, /\[Correction of ' \+ correctionOfLogId \+ '\]/);
  assert.match(html, /id="p8-log-correction-of"/);
  assert.match(html, /Correction_Of_Log_ID: document\.getElementById\('p8-log-correction-of'\)/);
});

test('Reviewed records have no Edit, Approve, or Reject action in the Progress Log table', () => {
  const render = extractFunction(html, 'renderDailyLogsTable');
  assert.match(render, /progressEdit && status === 'Submitted'/);
  assert.match(render, /progressApprove && status === 'Submitted'/);
});

test('Applied Progress Logs cannot be rejected through the review endpoint', () => {
  const review = extractFunction(code, 'apiReviewProgressLogLocked_');
  assert.match(review, /normalized === 'Rejected' && hasProgressLogBeenApplied_\(logId\)/);
  assert.match(review, /cannot be rejected/);
});

test('Progress Log form does not expose approval-status or submitter overrides', () => {
  assert.doesNotMatch(html, /id="p8-log-status"/);
  assert.match(html, /id="p8-log-by" readonly/);
  const submit = extractFunction(html, 'submitDailyLogForm');
  assert.match(submit, /Approval_Status: 'Submitted'/);
  assert.doesNotMatch(submit, /Submitted_By:/);
});

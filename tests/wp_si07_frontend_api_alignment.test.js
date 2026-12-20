'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const code = fs.readFileSync(path.join(root, 'Code.gs'), 'utf8');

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

function loadFunction(source, name, globals) {
  const sandbox = Object.assign({}, globals || {});
  vm.createContext(sandbox);
  new vm.Script(extractFunction(source, name) + '\n; globalThis.result = ' + name + ';').runInContext(sandbox);
  return sandbox.result;
}

test('F01: cancelling either Progress Log review confirmation makes no review API call', () => {
  const review = loadFunction(html, 'reviewDailyLog', {
    APP_STATE: { phase8State: { logs: [{ Log_ID: 'LOG-1', Activity_ID: 'TASK-1' }] } },
    confirm: () => false,
    PMS_SERVER_RUN: {
      withSuccessHandler() { throw new Error('Review RPC must not be configured after cancellation'); },
      withFailureHandler() { throw new Error('Review RPC must not be configured after cancellation'); }
    }
  });
  assert.doesNotThrow(() => review('LOG-1', 'Approved'));
  assert.doesNotThrow(() => review('LOG-1', 'Rejected'));
});

test('F04: Gantt measured-progress authorization uses initialized permission context', () => {
  let checkedRole = '';
  const quickUpdate = loadFunction(code, 'apiQuickUpdateGanttActivityLocked_', {
    DB_CONFIG: { TABS: { ACTIVITIES: 'Activities_Schedule' } },
    findRecordRowById_: () => ({
      Activity_ID: 'TASK-1', Project_ID: 'P1', Is_Archived: false,
      Progress_Measurement_Method: 'MANUAL_PERCENT'
    }),
    isTruthySheetFlag_: () => false,
    assertPermission_: () => ({ role: 'Project Coordinator', email: 'user@example.invalid' }),
    isPrivilegedProjectRole_: role => { checkedRole = role; return false; }
  });
  assert.throws(
    () => quickUpdate('TASK-1', { Actual_Progress: 35 }),
    /privileged manual progress correction requires a documented reason/
  );
  assert.equal(checkedRole, 'Project Coordinator');
});

test('F05: mutation response confirmation requires explicit success and matching record identity/scope', () => {
  const confirmResponse = loadFunction(html, 'isConfirmedMutationResponse_');
  assert.equal(confirmResponse({
    success: true,
    item: { Procurement_ID: 'PRC-001', Project_ID: 'P1' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), true);
  assert.equal(confirmResponse({
    success: false,
    item: { Procurement_ID: 'PRC-001', Project_ID: 'P1' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), false);
  assert.equal(confirmResponse({
    success: true,
    item: { Procurement_ID: 'PRC-002', Project_ID: 'P1' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), false);
  assert.equal(confirmResponse({
    success: true,
    item: { Procurement_ID: 'PRC-001', Project_ID: 'P2' }
  }, 'item', 'Procurement_ID', 'PRC-001', 'P1'), false);
  assert.equal(confirmResponse(null, 'item', 'Procurement_ID', '', 'P1'), false);
});

test('F05: all audited save forms validate the returned entity before reset or success navigation', () => {
  const requiredContracts = [
    /isConfirmedMutationResponse_\(res, 'project', 'Project_ID', editingId/,
    /isConfirmedMutationResponse_\(res, 'mainWbs', 'Main_WBS_ID', payload\.Main_WBS_ID/,
    /isConfirmedMutationResponse_\(res, 'subWbs', 'Sub_WBS_ID', payload\.Sub_WBS_ID/,
    /isConfirmedMutationResponse_\(res, 'activity', 'Activity_ID', payload\.Activity_ID/,
    /isConfirmedMutationResponse_\(res, 'log', 'Log_ID', payload\.Log_ID/,
    /isConfirmedMutationResponse_\(res, 'report', 'Report_ID', payload\.Report_ID/,
    /isConfirmedMutationResponse_\(res, 'record', schema\.idCol, editingId/,
    /isConfirmedMutationResponse_\(res, 'item', 'Procurement_ID', payload\.Procurement_ID/,
    /isConfirmedMutationResponse_\(res, 'item', 'Financial_ID', payload\.Financial_ID/
  ];
  for (const contract of requiredContracts) assert.match(html, contract);
  assert.match(html, /Project Register is refreshing; inspect the record before retrying/);
  assert.match(html, /WBS view is refreshing; inspect the record before retrying/);
  assert.match(html, /Progress Log\. The log list is refreshing; inspect the record before retrying/);
  assert.match(html, /Weekly Report\. The report list is refreshing; inspect the record before retrying/);
  assert.match(html, /registry record\. The registry is refreshing; inspect the record before retrying/);
  assert.match(html, /Procurement Item\. The list is refreshing; inspect the record before retrying/);
  assert.match(html, /Financial Item\. The list is refreshing; inspect the record before retrying/);
});


test('F09: Project Controls and Team Workload deletes require typed identity-bound confirmations', () => {
  const projectDelete = extractFunction(code, 'apiDeleteProjectControlRecordLocked_');
  const workloadDelete = extractFunction(code, 'apiDeleteTeamWorkloadAssignmentLocked_');
  assert.match(projectDelete, /status:\s*'DELETED'/);
  assert.match(projectDelete, /entityType:\s*registryKey/);
  assert.match(projectDelete, /recordId:\s*String\(recordId\)/);
  assert.match(projectDelete, /projectId:\s*pid/);
  assert.match(workloadDelete, /status:\s*'DELETED'/);
  assert.match(workloadDelete, /entityType:\s*'Team_Workload'/);
  assert.match(workloadDelete, /recordId:\s*String\(assignmentId\)/);
  assert.match(workloadDelete, /projectId:\s*pid/);
  assert.match(html, /res\.status !== 'DELETED'/);
  assert.match(html, /String\(res\.recordId \|\| ''\) !== String\(recordId\)/);
  assert.match(html, /String\(res\.entityType \|\| ''\) !== String\(st\.key\)/);
  assert.match(html, /String\(res\.recordId \|\| ''\) !== String\(assignmentId\)/);
  assert.match(html, /String\(res\.entityType \|\| ''\) !== 'Team_Workload'/);
});

test('F10: all four Project Controls and Team Workload mutations use the shared lock boundary', () => {
  for (const name of [
    'apiSaveProjectControlRecord',
    'apiDeleteProjectControlRecord',
    'apiSaveTeamWorkloadAssignment',
    'apiDeleteTeamWorkloadAssignment'
  ]) {
    const wrapper = extractFunction(code, name);
    assert.match(wrapper, /withWbsExecutionMutationLock_/);
    assert.match(wrapper, /Locked_/);
  }
  assert.match(code, /function withWbsExecutionMutationLock_\(callback\)/);
  assert.match(code, /const ownsLock = !lock\.hasLock\(\)/);
});


test('F12: escalation upsert executes inside the shared mutation lock', () => {
  const wrapper = extractFunction(code, 'apiUpsertEscalationItem');
  assert.match(wrapper, /withWbsExecutionMutationLock_/);
  assert.match(wrapper, /apiUpsertEscalationItemLocked_/);
  assert.match(code, /function apiUpsertEscalationItemLocked_\(payload, activeProjectId\)/);
});


test('F05/F11: snapshot UI requires matching request key, project scope and snapshot identity', () => {
  const validate = loadFunction(html, 'isConfirmedSnapshotMutation_');
  const row = { Snapshot_ID: 'SNP-1', Request_Key: 'req-1', Project_ID: 'P1' };
  const valid = {
    success: true,
    snapshots: [row],
    mutation: { success: true, status: 'CAPTURED', snapshotId: 'SNP-1', requestKey: 'req-1', projectId: 'P1' }
  };
  assert.equal(validate(valid, 'req-1', 'P1'), true);
  assert.equal(validate(valid, 'wrong-key', 'P1'), false);
  assert.equal(validate(valid, 'req-1', 'P2'), false);
  assert.equal(validate(Object.assign({}, valid, { snapshots: [] }), 'req-1', 'P1'), false);
  const replay = {
    success: true,
    snapshots: [],
    mutation: { success: true, status: 'ALREADY_CAPTURED', snapshotId: 'SNP-OLD', requestKey: 'req-1', projectId: 'P1' }
  };
  assert.equal(validate(replay, 'req-1', 'P1'), true);
});

test('F05/F13: escalation UI requires matching identity, scope, status and linked projects', () => {
  const validate = loadFunction(html, 'isConfirmedEscalationMutation_');
  const row = { Escalation_ID: 'ESC-1', Scope_Type: 'PORTFOLIO', Project_ID: '', Status: 'RESOLVED', Linked_Project_IDs: ['P1', 'P2'] };
  const valid = {
    success: true,
    escalations: [row],
    mutation: { success: true, status: 'UPDATED', escalationId: 'ESC-1', scopeType: 'PORTFOLIO', projectId: '', linkedProjectIds: ['P1', 'P2'] }
  };
  assert.equal(validate(valid, 'ESC-1', 'PORTFOLIO', '', 'RESOLVED', ['P2', 'P1']), true);
  assert.equal(validate(valid, 'ESC-2', 'PORTFOLIO', '', 'RESOLVED', ['P1', 'P2']), false);
  assert.equal(validate(valid, 'ESC-1', 'PROJECT', 'P1', 'RESOLVED', []), false);
  assert.equal(validate(valid, 'ESC-1', 'PORTFOLIO', '', 'OPEN', ['P1', 'P2']), false);
  assert.equal(validate(valid, 'ESC-1', 'PORTFOLIO', '', 'RESOLVED', ['P1']), false);
  assert.equal(validate(Object.assign({}, valid, { escalations: [] }), 'ESC-1', 'PORTFOLIO', '', 'RESOLVED', ['P1', 'P2']), false);
});

test('F05: snapshot and escalation mutation callers require their identity-bound confirmation helpers', () => {
  assert.match(html, /isConfirmedSnapshotMutation_\(res, payload\.Idempotency_Key, payload\.Project_ID\)/);
  assert.match(html, /isConfirmedEscalationMutation_\(res, row\.Escalation_ID/);
  assert.match(html, /isConfirmedEscalationMutation_\(res, payload\.Escalation_ID/);
});


test('F05: password reset confirmation must match the requested User_ID', () => {
  const body = extractFunction(html, 'resetPasswordForUser_');
  assert.match(body, /res\.success !== true \|\| String\(res\.userId \|\| ''\) !== String\(userId\)/);
  assert.match(html, /Do not share the entered temporary password unless a later verified reset confirms it/);
});


test('F05: Team Workload, Finance, Procurement and Weekly Report mutations verify typed identity and Project scope', () => {
  assert.match(html, /res\.assignment\.Assigned_Project_ID \|\| ''\) !== String\(APP_STATE\.selectedProjectId/);
  assert.match(html, /res\.status !== 'DELETED'[\s\S]{0,220}res\.entityType !== 'Procurement'[\s\S]{0,220}res\.recordId[\s\S]{0,160}res\.projectId/);
  assert.match(html, /res\.status !== 'DELETED'[\s\S]{0,220}res\.entityType !== 'Financial_Monitoring'[\s\S]{0,220}res\.recordId[\s\S]{0,160}res\.projectId/);
  assert.match(html, /res\.status !== 'DELETED'[\s\S]{0,220}res\.reportId[\s\S]{0,160}res\.projectId/);
  assert.match(html, /res\.status !== 'VOIDED'[\s\S]{0,220}res\.reportId[\s\S]{0,160}res\.report\.Report_Status/);
  assert.match(code, /status: 'DELETED', entityType: 'Procurement', recordId: String\(procurementId\), projectId: pid/);
  assert.match(code, /status: 'DELETED', entityType: 'Financial_Monitoring', recordId: String\(financialId\), projectId: pid/);
  assert.match(code, /status: 'DELETED', reportId: String\(reportId\), projectId: pid/);
  assert.match(code, /status: 'VOIDED', reportId: String\(reportId\), projectId: pid, report: attempted/);
});

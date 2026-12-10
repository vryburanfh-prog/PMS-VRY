const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
function functionBody(name) {
  const start = code.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, name + ' must exist');
  const end = code.indexOf('\nfunction ', start + 1);
  return code.slice(start, end === -1 ? code.length : end);
}

const deleteApis = [
  'apiDeleteWbsRecord',
  'apiDeleteProjectControlRecord',
  'apiDeleteWeeklyReport',
  'apiDeleteTeamWorkloadAssignment',
  'apiDeleteProcurementItem',
  'apiDeleteFinancialItem'
];

test('project delete APIs serialize mutation and use audited rollback helper', () => {
  for (const name of deleteApis) {
    const body = functionBody(name);
    assert.ok(body.includes('LockService.getScriptLock()'), name + ' must acquire the shared lock');
    assert.ok(body.includes('deleteRecordWithAuditRollbackUnderLock_'), name + ' should use the transactional delete helper');
    assert.doesNotMatch(body, /\.deleteRow\s*\(/, name + ' should not delete by previously read row index');
  }
  const wbs = functionBody('apiDeleteWbsRecord');
  assert.ok(wbs.includes("recordType: type, recordId: String(recordId)"), 'WBS delete response should retain the legacy fields');
  const helper = functionBody('deleteRecordWithAuditRollbackUnderLock_');
  assert.ok(helper.includes('deleteRecordsByIds_(tabName, idColumn, [recordId])'));
  assert.ok(helper.includes('writeAuditLog_(ctx, action'));
  assert.ok(helper.includes('insertRecords_(tabName, [snapshot])'));
  assert.ok(helper.includes('automatic rollback was incomplete'));
  assert.ok(helper.includes("deleteRecordsByIds_(DB_CONFIG.TABS.AUDIT_LOGS, 'Audit_ID'"));
});


test('Administrator user-deletion rollback continues restoring independent rows after one row fails', () => {
  const body = functionBody('apiAdminDeleteUser');
  const start = body.indexOf('function restoreRows(');
  const end = body.indexOf('\n      }', start) + 8;
  const restore = body.slice(start, end);
  assert.ok(restore.includes('snapshots.forEach(function (row)'), 'each snapshot must be attempted independently');
  assert.ok(restore.includes('try {'), 'each row restoration must have its own failure boundary');
  assert.ok(restore.includes('rowErrors.push'), 'row failures must be accumulated');
  assert.ok(restore.includes('invalidateTableCache_(tabName)'), 'each row must be checked against fresh table state');
  assert.ok(restore.includes('currentRows.length > 1'), 'ambiguous duplicate identities must block restoration');
  assert.ok(restore.includes('One or more records could not be restored'), 'aggregate failures must be surfaced');
  assert.ok(restore.indexOf('snapshots.forEach') < restore.indexOf('if (rowErrors.length)'),
    'one failed row must not stop attempts to restore later snapshots');
});


test('Administrator user-update rollback attempts every session and assignment restoration independently', () => {
  const body = functionBody('apiUpdateUser');
  const sessionStart = body.indexOf("attemptRollback('authentication sessions'");
  const assignmentStart = body.indexOf("attemptRollback('project assignments'");
  const allowlistStart = body.indexOf("attemptRollback('trusted Administrator allowlist'");
  assert.ok(sessionStart >= 0 && assignmentStart > sessionStart && allowlistStart > assignmentStart);
  const sessions = body.slice(sessionStart, assignmentStart);
  const assignments = body.slice(assignmentStart, allowlistStart);
  for (const [label, section] of [['sessions', sessions], ['assignments', assignments]]) {
    assert.ok(section.includes('forEach(function'), label + ' must iterate every snapshot');
    assert.ok(section.includes('catch (rowError)'), label + ' must isolate each row failure');
    assert.ok(section.includes('rowErrors.push'), label + ' must accumulate row failures');
    assert.ok(section.includes('invalidateTableCache_'), label + ' must re-read fresh table state');
    assert.ok(section.includes('matches.length > 1'), label + ' must reject duplicate current identities');
  }
  assert.ok(assignments.includes('Created assignment cleanup'), 'assignment cleanup failure must be recorded');
  assert.ok(assignments.includes('catch (cleanupError)'), 'created assignment cleanup must have its own failure boundary');
  const cleanupCatch = assignments.indexOf('catch (cleanupError)');
  const restoreLoop = assignments.indexOf('rollbackSnapshots.assignments.forEach', cleanupCatch);
  assert.ok(cleanupCatch >= 0 && restoreLoop > cleanupCatch,
    'original assignments must still be restored after cleanup failure');
  assert.ok(assignments.includes('Assignment restoration errors'), 'assignment rollback failures must be surfaced');
});


test('Administrator activation rollback independently cleans and restores every session', () => {
  const body = functionBody('apiToggleUserStatus');
  const start = body.indexOf("attemptRollback('authentication sessions'");
  const end = body.indexOf("attemptRollback('trusted Administrator allowlist'", start);
  assert.ok(start >= 0 && end > start);
  const section = body.slice(start, end);
  assert.ok(section.includes('oldSessions.forEach(function (session)'), 'every original session must be considered');
  assert.ok(section.includes('catch (deleteError)'), 'new session cleanup failures must be isolated');
  assert.ok(section.includes('catch (restoreError)'), 'prior session restoration failures must be isolated');
  assert.ok(section.includes('invalidateTableCache_'), 'session identity must be checked against fresh data');
  assert.ok(section.includes('matches.length > 1'), 'duplicate session IDs must block unsafe restoration');
  assert.ok(section.includes('Session rollback errors'), 'session rollback failures must be aggregated');
});


test('WBS delete rollback refuses to accept a changed same-ID replacement row', () => {
  const body = functionBody('rollbackDeletedWbsRecordAndRecalculate_');
  assert.ok(body.includes('const current = findRecordRowById_(tabName, idField, recordId)'));
  assert.ok(body.includes("if (!current)"));
  assert.ok(body.includes("insertRecords_(tabName, [snapshot])"));
  assert.ok(body.includes('function matchesSnapshot(row)'));
  assert.ok(body.includes('if (!matchesSnapshot(current))'));
  assert.ok(body.includes('no longer matches the captured before-image'));
  assert.ok(body.includes('Administrator reconciliation'));
});

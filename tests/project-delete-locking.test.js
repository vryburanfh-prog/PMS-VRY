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

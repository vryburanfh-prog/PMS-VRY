'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(name + ' has an unterminated body');
}

test('Baseline creation recovers Baseline_ID after a partial generated-ID insert', () => {
  const body = extractFunction('apiCreateProjectBaseline');
  const insert = body.indexOf("baselineId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID'");
  const recovery = body.indexOf("baselineId = baselineId || String(record.Baseline_ID || '').trim()", insert);
  const cleanup = body.indexOf("deleteRecordsByIds_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID', [baselineId])");
  assert.ok(insert >= 0 && recovery > insert,
    'the generated Baseline_ID must be recovered from the record in the catch path');
  assert.ok(cleanup > recovery,
    'a partially inserted baseline must be removed using the recovered ID');
});

test('Baseline audit snapshot read failure rolls back the baseline without speculative audit deletion', () => {
  const body = extractFunction('apiCreateProjectBaseline');
  const insert = body.indexOf("baselineId = insertRecordWithGeneratedId_(DB_CONFIG.TABS.BASELINES, 'Baseline_ID'");
  const auditSnapshot = body.indexOf("priorAuditIds = (getTableRecords_(DB_CONFIG.TABS.AUDIT_LOGS)", insert);
  const auditWrite = body.indexOf("writeAuditLog_(ctx, auditAction, auditModule", auditSnapshot);
  assert.ok(insert >= 0 && auditSnapshot > insert && auditWrite > auditSnapshot,
    'baseline audit identity must be captured after Baseline_ID is known');
  assert.match(body, /if \(auditAttempted && auditSnapshotCaptured\)/);
  assert.match(body, /if \(baselineId\)\s*\{\s*attempt\('baseline row'/);
});


test('Baseline rollback deletes only the exact persisted after-image and verifies deletion', () => {
  const body = extractFunction('apiCreateProjectBaseline');
  assert.match(body, /baselineAfterImage = findRecordRowById_\(DB_CONFIG\.TABS\.BASELINES, 'Baseline_ID', baselineId\)/);
  assert.match(body, /if \(!baselineAfterImage \|\| String\(baselineAfterImage\.Baseline_ID \|\| ''\)\.trim\(\) !== baselineId\)/);
  const rollbackStart = body.indexOf("attempt('baseline row'");
  const rollbackEnd = body.indexOf("if (auditAttempted && auditSnapshotCaptured)", rollbackStart);
  const rollback = body.slice(rollbackStart, rollbackEnd);
  assert.match(rollback, /const currentBaseline = findRecordRowById_\(DB_CONFIG\.TABS\.BASELINES, 'Baseline_ID', baselineId\)/);
  assert.match(rollback, /if \(!baselineAfterImage\)/);
  assert.match(rollback, /currentBaseline\[key\] !== baselineAfterImage\[key\]/);
  assert.match(rollback, /automatic deletion was refused/);
  assert.match(rollback, /findRecordRowById_\(DB_CONFIG\.TABS\.BASELINES, 'Baseline_ID', baselineId\)\)/);
  assert.match(rollback, /Created baseline remained after rollback deletion/);
  assert.doesNotMatch(rollback, /deleteRecordsByIds_\([^\n]+\);\s*\}\);\s*if/);
});

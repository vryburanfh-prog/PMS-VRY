'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
const start = source.indexOf('function recalculateProjectProgressEngine_(');
const end = source.indexOf('\nfunction ', start + 1);
assert.notEqual(start, -1, 'recalculateProjectProgressEngine_ must exist');
const fn = source.slice(start, end);

test('Apps Script progress engine registers accepted quantity as an explicit method', () => {
  assert.match(fn, /'Accepted Quantity-Based Accomplishment'/);
  assert.match(fn, /DB_CONFIG\.TABS\.QUALITY_ACCEPTANCE/);
  assert.match(fn, /String\(row\.Status \|\| ''\)\.trim\(\) === 'Accepted'/);
});

test('Apps Script accepted quantity roll-up validates execution-node IDs, ownership, ancestry and positive quantity', () => {
  assert.match(fn, /missing or duplicate Acceptance_ID/);
  assert.match(fn, /missing, archived, ambiguous, or cross-project execution record/);
  assert.match(fn, /\['SUB_ACTIVITY', subActivityId, subById\]/);
  assert.match(fn, /\['TASK', taskId, taskById\]/);
  assert.match(fn, /inconsistent Execution_Node_Type/);
  assert.match(fn, /inconsistent Execution_Node_ID/);
  assert.match(fn, /inconsistent Activity ancestry/);
  assert.match(fn, /must be finite and positive/);
  assert.match(fn, /acceptedByExecutionNode\[key\]/);
  assert.match(fn, /acceptedQuantityByExecutionNode\['ACTIVITY:' \+ String\(item\.Activity_ID \|\| ''\)\.trim\(\)/);
  assert.match(fn, /targets a non-leaf Activity with active child work/);
  assert.match(fn, /targets a non-leaf Sub-Task with active Sub-Sub-Tasks/);
  assert.match(fn, /Activity_ID: activity\.Activity_ID/);
});

test('accepted quantity is calculated in memory without mutating quality acceptance source rows', () => {
  assert.match(fn, /acceptedQuantityByExecutionNode = acceptedByExecutionNode/);
  assert.match(fn, /executionTasks, acceptedQuantityByExecutionNode/);
  assert.doesNotMatch(fn, /updateRecordById_\([^\n]*QUALITY_ACCEPTANCE/);
});


test('recording accepted quality quantity immediately recalculates progress and compensates on failure', () => {
  const governance = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');
  const start = governance.indexOf('function apiRecordQualityAcceptance(');
  assert.ok(start >= 0, 'quality acceptance API must be present');
  const body = governance.slice(start, start + 10000);
  const saveAt = body.indexOf('saveRecordAndAuditUnderLock_(');
  const recalcAt = body.indexOf('recalculateProjectProgressEngine_(');
  assert.ok(saveAt >= 0 && recalcAt > saveAt, 'accepted quantity must trigger a progress roll-up after persistence');
  assert.match(body, /rollSummary:\s*rollSummary/);
  assert.match(body, /rollbackExecutionMutationAndRecalculate_\(/);
  assert.match(body, /DB_CONFIG\.TABS\.QUALITY_ACCEPTANCE, 'Acceptance_ID', id, String\(projectId\)/);
  assert.match(body, /'RECORD_QUALITY_ACCEPTANCE', acceptanceTransaction.priorAuditIds || [], progressError, 'Quality_Management'/);
});


test('quality acceptance compensation removes only its new record and audit before recalculating progress', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function rollbackExecutionMutationAndRecalculate_(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'progress compensation helper must exist');
  const helper = code.slice(start, end);
  const tables = {
    Quality_Acceptance: [{ Acceptance_ID: 'QACC-1', Project_ID: 'P-1' }],
    Audit_Logs: [
      { Audit_ID: 'AUD-OLD', Action: 'RECORD_QUALITY_ACCEPTANCE', Module_Name: 'Quality_Management', Record_ID: 'QACC-1' },
      { Audit_ID: 'AUD-NEW', Action: 'RECORD_QUALITY_ACCEPTANCE', Module_Name: 'Quality_Management', Record_ID: 'QACC-1' },
      { Audit_ID: 'AUD-OTHER', Action: 'OTHER', Module_Name: 'Quality_Management', Record_ID: 'QACC-1' }
    ]
  };
  let recalculations = 0;
  const rollback = vm.runInNewContext('(' + helper + ')', {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    invalidateTableCache_: () => {},
    findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
    getTableRecords_: tab => tables[tab] || [],
    deleteRecordsByIds_: (tab, field, ids) => {
      tables[tab] = (tables[tab] || []).filter(row => !ids.includes(row[field]));
    },
    recalculateProjectProgressEngine_: projectId => {
      assert.equal(projectId, 'P-1');
      recalculations++;
      return { projectId };
    }
  });
  rollback('Quality_Acceptance', 'Acceptance_ID', 'QACC-1', 'P-1', null,
    'RECORD_QUALITY_ACCEPTANCE', ['AUD-OLD'], new Error('injected progress recalculation failure'),
    'Quality_Management', { Acceptance_ID: 'QACC-1', Project_ID: 'P-1' });
  assert.deepEqual(tables.Quality_Acceptance, []);
  assert.deepEqual(tables.Audit_Logs.map(row => row.Audit_ID), ['AUD-OLD', 'AUD-OTHER']);
  assert.equal(recalculations, 1);
});

test('quality acceptance compensation continues audit cleanup and recalculation when record deletion fails', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const start = code.indexOf('function rollbackExecutionMutationAndRecalculate_(');
  const end = code.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'progress compensation helper must exist');
  const helper = code.slice(start, end);
  const tables = {
    Quality_Acceptance: [{ Acceptance_ID: 'QACC-1', Project_ID: 'P-1' }],
    Audit_Logs: [{ Audit_ID: 'AUD-NEW', Action: 'RECORD_QUALITY_ACCEPTANCE', Module_Name: 'Quality_Management', Record_ID: 'QACC-1' }]
  };
  let recalculations = 0;
  const rollback = vm.runInNewContext('(' + helper + ')', {
    DB_CONFIG: { TABS: { AUDIT_LOGS: 'Audit_Logs' } },
    invalidateTableCache_: () => {},
    findRecordRowById_: (tab, field, id) => (tables[tab] || []).find(row => String(row[field]) === String(id)) || null,
    getTableRecords_: tab => tables[tab] || [],
    deleteRecordsByIds_: (tab, field, ids) => {
      if (tab === 'Quality_Acceptance') throw new Error('injected acceptance deletion failure');
      tables[tab] = (tables[tab] || []).filter(row => !ids.includes(row[field]));
    },
    recalculateProjectProgressEngine_: () => { recalculations++; }
  });
  assert.throws(() => rollback('Quality_Acceptance', 'Acceptance_ID', 'QACC-1', 'P-1', null,
    'RECORD_QUALITY_ACCEPTANCE', [], new Error('injected progress recalculation failure'),
    'Quality_Management', { Acceptance_ID: 'QACC-1', Project_ID: 'P-1' }), /automatic rollback was incomplete.*injected acceptance deletion failure/);
  assert.equal(tables.Quality_Acceptance.length, 1);
  assert.deepEqual(tables.Audit_Logs, []);
  assert.equal(recalculations, 1);
});


test('quality acceptance reuses the shared save helper audit before-image for safe downstream rollback', () => {
  const governance = fs.readFileSync(path.join(__dirname, '..', 'Governance.gs'), 'utf8');
  const start = governance.indexOf('function apiRecordQualityAcceptance(');
  const end = governance.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start, 'quality acceptance API must exist');
  const body = governance.slice(start, end);
  const snapshot = body.indexOf('const acceptanceTransaction = {}');
  const save = body.indexOf('saveRecordAndAuditUnderLock_(');
  const rollback = body.indexOf("'RECORD_QUALITY_ACCEPTANCE', acceptanceTransaction.priorAuditIds || [], progressError");
  assert.ok(snapshot >= 0 && save > snapshot,
    'the shared save helper must capture prior audit IDs before the acceptance audit append');
  assert.ok(body.includes('undefined, undefined, undefined, acceptanceTransaction'), 'shared save helper must return its captured audit before-image');
  assert.ok(rollback > save,
    'downstream progress rollback must preserve the pre-existing audit ID snapshot');
  assert.doesNotMatch(body, /'RECORD_QUALITY_ACCEPTANCE',\s*\[\],\s*progressError/,
    'quality acceptance rollback must not assume the audit history was empty');
});

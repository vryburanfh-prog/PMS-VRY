'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateStructuredChangeSet, CHANGE_SET_SCHEMA } = require('../src/change-set-contract');

function validChangeSet() {
  return {
    schema: CHANGE_SET_SCHEMA, schemaVersion: 1,
    changeSetId: 'CS-100', projectId: 'PRJ-1', changeRequestId: 'CR-100',
    sourceBaselineId: 'BL-1', sourceBaselineRevision: 4,
    targetBaselineId: 'BL-2', targetBaselineRevision: 5,
    operations: [
      { operationId: 'OP-1', domain: 'schedule', action: 'update', recordId: 'ACT-1', expectedRevision: 2, payload: { finishDate: '2027-01-15' } },
      { operationId: 'OP-2', domain: 'cost', action: 'create', recordId: 'COST-1', payload: { currencyCode: 'PHP', amount: 1000 } },
      { operationId: 'OP-3', domain: 'risk', action: 'delete', recordId: 'RISK-1', expectedRevision: 1 }
    ]
  };
}

test('normalizes a versioned multi-domain change set without mutating source input', () => {
  const input = validChangeSet();
  const original = JSON.stringify(input);
  const result = validateStructuredChangeSet(input);
  assert.equal(result.operations.length, 3);
  assert.equal(result.targetBaselineRevision, 5);
  assert.equal(JSON.stringify(input), original);
});

test('rejects unsupported schema versions and stale/non-sequential baseline targets', () => {
  const version = validChangeSet(); version.schemaVersion = 2;
  assert.throws(() => validateStructuredChangeSet(version), /schemaVersion/);
  const stale = validChangeSet(); stale.targetBaselineRevision = 7;
  assert.throws(() => validateStructuredChangeSet(stale), /next revision/);
});

test('rejects duplicate operation IDs, unknown domains, and unknown actions', () => {
  const duplicate = validChangeSet(); duplicate.operations[1].operationId = 'OP-1';
  assert.throws(() => validateStructuredChangeSet(duplicate), /unique/);
  const domain = validChangeSet(); domain.operations[0].domain = 'users';
  assert.throws(() => validateStructuredChangeSet(domain), /Unsupported change-set domain/);
  const action = validChangeSet(); action.operations[0].action = 'merge';
  assert.throws(() => validateStructuredChangeSet(action), /Unsupported change-set action/);
});

test('requires optimistic record revisions for update/delete and forbids revisions on create', () => {
  const missing = validChangeSet(); delete missing.operations[0].expectedRevision;
  assert.throws(() => validateStructuredChangeSet(missing), /expectedRevision/);
  const create = validChangeSet(); create.operations[1].expectedRevision = 1;
  assert.throws(() => validateStructuredChangeSet(create), /must not claim/);
});

test('requires object payloads for create/update and prohibits payloads on delete', () => {
  const badUpdate = validChangeSet(); badUpdate.operations[0].payload = [];
  assert.throws(() => validateStructuredChangeSet(badUpdate), /must be an object/);
  const badDelete = validChangeSet(); badDelete.operations[2].payload = { status: 'Deleted' };
  assert.throws(() => validateStructuredChangeSet(badDelete), /must not include/);
});

test('rejects reserved system/workflow fields and dedicated document/quality create paths', () => {
 const reserved = validChangeSet();
 reserved.operations[0].payload.Record_Revision = 99;
 assert.throws(() => validateStructuredChangeSet(reserved), /reserved system or workflow field/);
 const documentCreate = validChangeSet();
 documentCreate.operations[0] = { operationId: 'OP-DOC', domain: 'documents', action: 'create', recordId: 'DOC-1', payload: { title: 'Draft' } };
 assert.throws(() => validateStructuredChangeSet(documentCreate), /dedicated creation endpoints/);
 const qualityCreate = validChangeSet();
 qualityCreate.operations[0] = { operationId: 'OP-QA', domain: 'quality', action: 'create', recordId: 'INSP-1', payload: { inspectionType: 'Hold Point' } };
 assert.throws(() => validateStructuredChangeSet(qualityCreate), /dedicated creation endpoints/);
 const documentUpdate = validChangeSet();
 documentUpdate.operations[0] = { operationId: 'OP-DOC', domain: 'documents', action: 'update', recordId: 'DOC-1', expectedRevision: 1, payload: { Status: 'Approved' } };
 assert.throws(() => validateStructuredChangeSet(documentUpdate), /dedicated workflow field/);
 const qualityUpdate = validChangeSet();
 qualityUpdate.operations[0] = { operationId: 'OP-QA', domain: 'quality', action: 'update', recordId: 'INSP-1', expectedRevision: 1, payload: { Evidence_Document_IDs_JSON: '[]' } };
 assert.throws(() => validateStructuredChangeSet(qualityUpdate), /dedicated workflow field/);
});

test('rejects caller-supplied record identity and project ownership fields', () => {
 const input = validChangeSet();
 input.operations[0].payload.Activity_ID = 'ACT-OTHER';
 assert.throws(() => validateStructuredChangeSet(input), /reserved system or workflow field/);
 const resource = validChangeSet();
 resource.operations[0] = { operationId: 'OP-RES', domain: 'resources', action: 'update', recordId: 'AS-1', expectedRevision: 1, payload: { Assigned_Project_ID: 'OTHER' } };
 assert.throws(() => validateStructuredChangeSet(resource), /reserved system or workflow field/);
});

test('blocks derived schedule/progress, financial, resource-allocation and risk-rating fields in generic change sets', () => {
 const cases = [
  ['scope', 'WBS_Weight'], ['schedule', 'Dependency_Type'], ['schedule', 'Actual_Progress'],
  ['cost', 'Actual_Spend'], ['resources', 'Workload_Allocation_Pct'], ['risk', 'Impact_Level']
 ];
 for (const [domain, field] of cases) {
  const input = validChangeSet();
  input.operations[0] = { operationId: 'OP-1', domain, action: 'update', recordId: 'REC-1', expectedRevision: 1, payload: { [field]: 1 } };
  assert.throws(() => validateStructuredChangeSet(input), /dedicated workflow field/);
 }
});

test('blocks baseline dates and identity sequencing fields from generic change sets', () => {
 for (const [domain, field] of [['scope', 'WBS_Code'], ['scope', 'Sequence'], ['schedule', 'Baseline_Start_Date'], ['schedule', 'Activity_Code']]) {
  const input = validChangeSet();
  input.operations[0] = { operationId: 'OP-1', domain, action: 'update', recordId: 'REC-1', expectedRevision: 1, payload: { [field]: 'value' } };
  assert.throws(() => validateStructuredChangeSet(input), /dedicated workflow field/);
 }
});

test('blocks risk status and target-resolution workflow fields from generic change sets', () => {
 for (const field of ['Current_Status', 'Target_Resolution_Date']) {
  const input = validChangeSet();
  input.operations[0] = { operationId: 'OP-1', domain: 'risk', action: 'update', recordId: 'RISK-1', expectedRevision: 1, payload: { [field]: 'value' } };
  assert.throws(() => validateStructuredChangeSet(input), /dedicated workflow field/);
 }
});


test('rejects multiple operations that target the same domain record', () => {
  const duplicateTarget = validChangeSet();
  duplicateTarget.operations[1] = {
    operationId: 'OP-2', domain: 'schedule', action: 'update',
    recordId: 'ACT-1', expectedRevision: 2, payload: { finishDate: '2027-01-20' }
  };
  assert.throws(() => validateStructuredChangeSet(duplicateTarget), /Each domain record may appear only once/);
});

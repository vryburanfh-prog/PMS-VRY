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

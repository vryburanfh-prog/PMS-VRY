'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { executeApprovedChangeSet } = require('../src/change-set-transaction');
const { CHANGE_SET_SCHEMA } = require('../src/change-set-contract');

function fixture() {
  const records = new Map([
    ['schedule:ACT-1', { Project_ID: 'PRJ-1', Record_Revision: 2, finishDate: '2027-01-10' }],
    ['risk:RISK-1', { Project_ID: 'PRJ-1', Record_Revision: 1, title: 'Existing risk' }]
  ]);
  const journals = [];
  const audit = [];
  const adapter = {
    withLock(fn) { return fn(); },
    getChangeRequest() { return { Project_ID: 'PRJ-1', Status: 'Approved', Source_Baseline_ID: 'BL-1', Source_Baseline_Revision: 4, Approved_Baseline_ID: 'BL-2', Approved_Baseline_Revision: 5 }; },
    getApprovalSummary() { return { complete: true, rejected: false }; },
    getBaseline(id) {
      return id === 'BL-1' ? { Revision_Number: 4, Status: 'Approved' } :
        id === 'BL-2' ? { Revision_Number: 5, Status: 'Approved' } : null;
    },
    readRecord(domain, id) { return records.get(domain + ':' + id) || null; },
    getTransaction(id) { return journals.find(row => row.Change_Set_ID === id) || null; },
    writeJournal(journal) {
      const index = journals.findIndex(row => row.Change_Set_ID === journal.Change_Set_ID);
      if (index < 0) journals.push(structuredClone(journal));
      else journals[index] = structuredClone(journal);
    },
    createRecord(domain, id, value) {
      const key = domain + ':' + id;
      if (records.has(key)) throw new Error('duplicate');
      records.set(key, structuredClone(value));
    },
    updateRecord(domain, id, value) {
      const key = domain + ':' + id;
      if (!records.has(key)) throw new Error('missing');
      records.set(key, structuredClone(value));
    },
    deleteRecord(domain, id) { records.delete(domain + ':' + id); },
    restoreRecord(domain, id, value) { records.set(domain + ':' + id, structuredClone(value)); },
    writeAudit(event) { audit.push(structuredClone(event)); },
    records, journals, audit
  };
  const changeSet = {
    schema: CHANGE_SET_SCHEMA, schemaVersion: 1, changeSetId: 'CS-1',
    projectId: 'PRJ-1', changeRequestId: 'CR-1',
    sourceBaselineId: 'BL-1', sourceBaselineRevision: 4,
    targetBaselineId: 'BL-2', targetBaselineRevision: 5,
    operations: [
      { operationId: 'OP-1', domain: 'schedule', action: 'update', recordId: 'ACT-1', expectedRevision: 2, payload: { finishDate: '2027-01-15' } },
      { operationId: 'OP-2', domain: 'risk', action: 'create', recordId: 'RISK-2', payload: { title: 'New risk' } }
    ]
  };
  return { adapter, changeSet };
}

test('applies approved operations under adapter lock with revision increment and audit', () => {
  const { adapter, changeSet } = fixture();
  const result = executeApprovedChangeSet(changeSet, 'user-1', adapter);
  assert.equal(result.committed, true);
  assert.equal(result.affectedCount, 2);
  assert.equal(adapter.records.get('schedule:ACT-1').Record_Revision, 3);
  assert.equal(adapter.records.get('risk:RISK-2').Record_Revision, 1);
  assert.equal(adapter.journals.at(-1).Status, 'Committed');
  assert.equal(adapter.audit.length, 1);
});

test('replays a committed change set with the same stable ID and fingerprint without repeating writes', () => {
  const { adapter, changeSet } = fixture();
  const first = executeApprovedChangeSet(changeSet, 'user-1', adapter);
  const recordsAfterCommit = structuredClone(Array.from(adapter.records.entries()));
  const journalCount = adapter.journals.length;
  const replay = executeApprovedChangeSet(changeSet, 'user-1', adapter);
  assert.equal(first.committed, true);
  assert.equal(replay.replayed, true);
  assert.deepEqual(Array.from(adapter.records.entries()), recordsAfterCommit);
  assert.equal(adapter.audit.length, 1);
  assert.equal(adapter.journals.length, journalCount);
  assert.match(adapter.journals[0].Request_Fingerprint, /^[a-f0-9]{64}$/);
});

test('rejects a committed transaction whose durable journal lacks a request fingerprint', () => {
  const { adapter, changeSet } = fixture();
  adapter.getTransaction = () => ({ Status: 'Committed' });
  assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), /different or unverifiable request fingerprint/);
  assert.equal(adapter.audit.length, 0);
  assert.equal(adapter.journals.length, 0);
});

test('rejects a committed change-set ID reused with a different payload', () => {
  const { adapter, changeSet } = fixture();
  executeApprovedChangeSet(changeSet, 'user-1', adapter);
  const recordsAfterCommit = structuredClone(Array.from(adapter.records.entries()));
  const altered = structuredClone(changeSet);
  altered.operations[0].payload.finishDate = '2027-02-01';
  assert.throws(() => executeApprovedChangeSet(altered, 'user-1', adapter), /different or unverifiable request fingerprint/);
  assert.deepEqual(Array.from(adapter.records.entries()), recordsAfterCommit);
  assert.equal(adapter.audit.length, 1);
});

test('rejects unapproved requests and stale record revisions before writes', () => {
  const a = fixture(); a.adapter.getChangeRequest = () => ({ Project_ID: 'PRJ-1', Status: 'InReview' });
  assert.throws(() => executeApprovedChangeSet(a.changeSet, 'user-1', a.adapter), /approved change request/);
  assert.equal(a.adapter.journals.length, 0);
  const b = fixture(); b.changeSet.operations[0].expectedRevision = 99;
  assert.throws(() => executeApprovedChangeSet(b.changeSet, 'user-1', b.adapter), /Stale record revision/);
  assert.equal(b.adapter.journals.length, 0);
});

test('compensates prior writes in reverse order when a later operation fails', () => {
  const { adapter, changeSet } = fixture();
  const original = structuredClone(adapter.records.get('schedule:ACT-1'));
  adapter.createRecord = () => { throw new Error('simulated second write failure'); };
  assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), /all applied operations were rolled back/);
  assert.deepEqual(adapter.records.get('schedule:ACT-1'), original);
  assert.equal(adapter.journals.at(-1).Status, 'Rolled_Back');
  assert.equal(adapter.audit.length, 0);
});

test('surfaces incomplete rollback as a distinct hard failure', () => {
  const { adapter, changeSet } = fixture();
  adapter.createRecord = () => { throw new Error('write failure'); };
  adapter.restoreRecord = () => { throw new Error('restore failure'); };
  assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), error =>
    error.rollbackFailed === true && /rollback is incomplete/.test(error.message));
  assert.equal(adapter.journals.at(-1).Status, 'Rollback_Failed');
});

test('rejects cross-project records and mismatched baseline provenance', () => {
  const a = fixture();
  a.adapter.readRecord = () => ({ Project_ID: 'OTHER', Record_Revision: 2 });
  assert.throws(() => executeApprovedChangeSet(a.changeSet, 'user-1', a.adapter), /another project/);
  const b = fixture();
  b.adapter.getBaseline = () => ({ Revision_Number: 4, Status: 'Approved' });
  assert.throws(() => executeApprovedChangeSet(b.changeSet, 'user-1', b.adapter), /baseline identity/);
});

test('rejects mismatched change-request baseline provenance and source baselines that are not approved', () => {
 const a = fixture();
 a.adapter.getChangeRequest = () => ({ Project_ID: 'PRJ-1', Status: 'Approved', Source_Baseline_ID: 'BL-X', Source_Baseline_Revision: 4, Approved_Baseline_ID: 'BL-2', Approved_Baseline_Revision: 5 });
 assert.throws(() => executeApprovedChangeSet(a.changeSet, 'user-1', a.adapter), /baseline provenance/);
 const b = fixture();
 b.adapter.getBaseline = id => id === 'BL-1' ? { Revision_Number: 4, Status: 'Draft' } : { Revision_Number: 5, Status: 'Approved' };
 assert.throws(() => executeApprovedChangeSet(b.changeSet, 'user-1', b.adapter), /baseline identity/);
});

test('rejects a Prepared journal reused with a different request fingerprint before reconciliation handling', () => {
  const { adapter, changeSet } = fixture();
  adapter.getTransaction = () => ({ Status: 'Prepared', Request_Fingerprint: '0'.repeat(64) });
  assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), /different or unverifiable request fingerprint/);
  assert.equal(adapter.audit.length, 0);
});

test('blocks automatic replay of a transaction left in Prepared state when its fingerprint matches', () => {
 const { adapter, changeSet } = fixture();
 executeApprovedChangeSet(changeSet, 'user-1', adapter);
 const fingerprint = adapter.journals[0].Request_Fingerprint;
 const journalCount = adapter.journals.length;
 adapter.getTransaction = () => ({ Status: 'Prepared', Request_Fingerprint: fingerprint });
 assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), /prior execution remains Prepared/);
 assert.equal(adapter.journals.length, journalCount);
 assert.equal(adapter.audit.length, 1);
});


test('compensates the currently attempted operation when its adapter write mutates then throws', () => {
  const { adapter, changeSet } = fixture();
  const original = structuredClone(adapter.records.get('schedule:ACT-1'));
  adapter.updateRecord = (domain, id, value) => {
    adapter.records.set(domain + ':' + id, structuredClone(value));
    throw new Error('simulated flush failure after mutation');
  };
  assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), /all applied operations were rolled back/);
  assert.deepEqual(adapter.records.get('schedule:ACT-1'), original);
  assert.equal(adapter.records.has('risk:RISK-2'), false);
  assert.equal(adapter.journals.at(-1).Status, 'Rolled_Back');
});


test('compensates a create that persists before the adapter reports failure', () => {
  const { adapter, changeSet } = fixture();
  adapter.createRecord = (domain, id, value) => {
    adapter.records.set(domain + ':' + id, structuredClone(value));
    throw new Error('simulated create flush failure after mutation');
  };
  assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), /all applied operations were rolled back/);
  assert.equal(adapter.records.has('risk:RISK-2'), false);
  assert.equal(adapter.records.get('schedule:ACT-1').finishDate, '2027-01-10');
  assert.equal(adapter.journals.at(-1).Status, 'Rolled_Back');
});

test('compensates a delete that removes a record before the adapter reports failure', () => {
  const { adapter, changeSet } = fixture();
  changeSet.operations[1] = {
    operationId: 'OP-2', domain: 'risk', action: 'delete',
    recordId: 'RISK-1', expectedRevision: 1
  };
  const originalRisk = structuredClone(adapter.records.get('risk:RISK-1'));
  adapter.deleteRecord = (domain, id) => {
    adapter.records.delete(domain + ':' + id);
    throw new Error('simulated delete flush failure after mutation');
  };
  assert.throws(() => executeApprovedChangeSet(changeSet, 'user-1', adapter), /all applied operations were rolled back/);
  assert.deepEqual(adapter.records.get('risk:RISK-1'), originalRisk);
  assert.equal(adapter.records.get('schedule:ACT-1').finishDate, '2027-01-10');
  assert.equal(adapter.journals.at(-1).Status, 'Rolled_Back');
});

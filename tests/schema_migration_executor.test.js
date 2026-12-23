'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const schemaSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchema.gs'), 'utf8');
const migrationSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'DatabaseSchemaMigration.gs'), 'utf8');

const approvedMissing = {
  Projects: ['Rollup_Weight_Basis'],
  Activity: ['Progress_Measurement_Method', 'Target_Quantity', 'Actual_Quantity', 'Unit_Of_Measure'],
  Task: ['Progress_Measurement_Method'],
  Progress_Updates: ['Evidence_Reference'],
  Weekly_Reports: ['Report_Status', 'Voided_At', 'Voided_By', 'Void_Reason', 'Corrects_Report_ID', 'Snapshot_Source', 'Snapshot_As_Of']
};

function setup() {
  const sandbox = {};
  vm.createContext(sandbox);
  new vm.Script(schemaSource).runInContext(sandbox);
  new vm.Script(migrationSource).runInContext(sandbox);
  const schema = sandbox.getPMSDatabaseSchema_();
  const sheets = {};
  Object.keys(approvedMissing).forEach(tab => {
    const canonical = schema.tabs.find(item => item.name === tab).headers;
    sheets[tab] = Array.from(canonical.filter(header => !approvedMissing[tab].includes(header)));
  });
  const journal = [];
  const calls = { writes: 0, locks: 0, releases: 0 };
  const adapter = {
    acquireLock() { calls.locks++; return 'fixture-lock'; },
    releaseLock(token) { assert.equal(token, 'fixture-lock'); calls.releases++; },
    readHeaders(tab) { return sheets[tab].slice(); },
    insertHeaderBefore(tab, column, header) {
      calls.writes++;
      sheets[tab].splice(column - 1, 0, header);
    },
    appendJournal(entry) { journal.push(entry); }
  };
  return { sandbox, schema, sheets, journal, calls, adapter };
}

test('adapter runner applies only the approved 14 headers and verifies each write', () => {
  const f = setup();
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.status, 'COMPLETED');
  assert.equal(result.attemptedWrites, 14);
  assert.equal(result.liveMutationAuthorized, false);
  assert.equal(f.calls.writes, 14);
  assert.equal(f.calls.locks, 1);
  assert.equal(f.calls.releases, 1);
  for (const tab of Object.keys(approvedMissing)) {
    assert.deepEqual(f.sheets[tab], Array.from(f.schema.tabs.find(item => item.name === tab).headers));
  }
  assert.equal(f.journal[0].event, 'STARTED');
  assert.equal(f.journal.at(-1).event, 'COMPLETED');
  assert.equal(f.journal.filter(entry => entry.event === 'HEADER_INSERT_VERIFIED').length, 14);
});

test('adapter runner is idempotent when all target headers are already canonical', () => {
  const f = setup();
  Object.keys(approvedMissing).forEach(tab => {
    f.sheets[tab] = Array.from(f.schema.tabs.find(item => item.name === tab).headers);
  });
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.status, 'COMPLETED');
  assert.equal(result.attemptedWrites, 0);
  assert.equal(f.calls.writes, 0);
});

test('adapter runner blocks invalid preflight without writes and releases lock', () => {
  const f = setup();
  f.sheets.Projects.push('Unapproved_Column');
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.reason, 'SCHEMA_PREFLIGHT_FAILED');
  assert.equal(result.attemptedWrites, 0);
  assert.equal(f.calls.writes, 0);
  assert.equal(f.calls.releases, 1);
});

test('adapter runner stops on a changed precondition before attempting a write', () => {
  const f = setup();
  let reads = 0;
  const original = f.adapter.readHeaders;
  f.adapter.readHeaders = tab => {
    reads++;
    const headers = original(tab);
    if (reads > 5 && tab === 'Projects') headers.push('Concurrent_Change');
    return headers;
  };
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.reason, 'TARGET_HEADERS_CHANGED_DURING_MIGRATION');
  assert.equal(result.attemptedWrites, 0);
  assert.equal(f.calls.writes, 0);
});

test('adapter runner treats a thrown insert as uncertain and never retries', () => {
  const f = setup();
  f.adapter.insertHeaderBefore = () => { f.calls.writes++; throw new Error('simulated transport loss'); };
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.status, 'UNCERTAIN');
  assert.equal(result.reason, 'HEADER_INSERT_RESULT_UNCERTAIN');
  assert.equal(result.attemptedWrites, 1);
  assert.equal(f.calls.writes, 1);
  assert.equal(f.journal.at(-1).event, 'UNCERTAIN_WRITE_FAILURE');
});

test('adapter runner treats post-write mismatch as uncertain and does not continue', () => {
  const f = setup();
  f.adapter.insertHeaderBefore = () => { f.calls.writes++; };
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.status, 'UNCERTAIN');
  assert.equal(result.reason, 'HEADER_INSERT_VERIFICATION_FAILED');
  assert.equal(result.attemptedWrites, 1);
  assert.equal(f.calls.writes, 1);
});

test('adapter runner requires a complete adapter contract and lock token', () => {
  const f = setup();
  assert.equal(f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_({}).status, 'BLOCKED');
  f.adapter.acquireLock = () => false;
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.reason, 'MIGRATION_LOCK_NOT_ACQUIRED');
  assert.equal(f.calls.writes, 0);
  assert.equal(f.calls.releases, 0);
});

test('adapter runner reports uncertain completion when lock release fails', () => {
  const f = setup();
  f.adapter.releaseLock = () => { throw new Error('simulated release failure'); };
  const result = f.sandbox.executePMSDatabaseSchemaMigrationWithAdapter_(f.adapter);
  assert.equal(result.status, 'UNCERTAIN');
  assert.equal(result.reason, 'MIGRATION_LOCK_RELEASE_FAILED');
  assert.equal(result.attemptedWrites, 14);
  assert.match(result.lockReleaseError, /simulated release failure/);
});

test('executor source contains no direct Apps Script or Drive service dependency', () => {
  assert.doesNotMatch(migrationSource, /SpreadsheetApp|DriveApp|LockService|PropertiesService|getMasterSpreadsheet_|getMasterSpreadsheetId_/);
});

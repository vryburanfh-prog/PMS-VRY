'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'ProjectEventIntegrity.gs'), 'utf8');

function loadEventIntegrity() {
  const sandbox = {
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      computeDigest(_algorithm, value, _charset) {
        return Array.from(crypto.createHash('sha256').update(String(value), 'utf8').digest())
          .map(byte => byte > 127 ? byte - 256 : byte);
      }
    }
  };
  vm.createContext(sandbox);
  new vm.Script(source, { filename: 'ProjectEventIntegrity.gs' }).runInContext(sandbox);
  return sandbox;
}

const BASE_EVENT = {
  Event_ID: 'EVT-0001',
  Operation_ID: 'OP-0001',
  Event_Sequence: 1,
  Project_ID: 'PRJ-001',
  Project_Database_ID: 'PDB-001',
  Entity_Type: 'Task',
  Record_ID: 'TSK-001',
  Event_Type: 'UPDATE',
  Event_Version: '1',
  Actor_User_ID: 'USR-001',
  Actor_Email: 'TEST@EXAMPLE.COM',
  Occurred_At: '2026-12-26T12:34:56.000Z',
  Previous_Value_JSON: '{"Status":"Open","Actual_Progress":0}',
  Updated_Value_JSON: { Status: 'In Progress', Actual_Progress: 25 },
  Reason: 'Approved update'
};

const EXPECTED_BASE_CANONICAL =
  '{"Event_ID":"EVT-0001","Operation_ID":"OP-0001","Event_Sequence":1,' +
  '"Project_ID":"PRJ-001","Project_Database_ID":"PDB-001","Entity_Type":"Task",' +
  '"Record_ID":"TSK-001","Event_Type":"UPDATE","Event_Version":"1",' +
  '"Actor_User_ID":"USR-001","Actor_Email":"test@example.com",' +
  '"Occurred_At":"2026-12-26T12:34:56.000Z",' +
  '"Previous_Value_JSON":{"Actual_Progress":0,"Status":"Open"},' +
  '"Updated_Value_JSON":{"Actual_Progress":25,"Status":"In Progress"},' +
  '"Reason":"Approved update"}';

test('canonical envelope fixes field order, nested object order, and normalized actor email', () => {
  const sandbox = loadEventIntegrity();
  assert.equal(sandbox.PMS_PROJECT_EVENT_HASH_ALGORITHM_, 'PMS_EVENT_SHA256_V1');
  assert.equal(sandbox.canonicalizePmsProjectEventEnvelope_(BASE_EVENT), EXPECTED_BASE_CANONICAL);
});

test('known Event_Hash vector is stable for the canonical base event', () => {
  const sandbox = loadEventIntegrity();
  assert.equal(sandbox.computePmsProjectEventHash_(BASE_EVENT), 'b573ada6a601b30663a84e7d928c03b38665844dde8f3724e9e99c522e29542c');
});

test('Unicode strings normalize to NFC and array order remains significant', () => {
  const sandbox = loadEventIntegrity();
  const event = Object.assign({}, BASE_EVENT, {
    Event_ID: 'EVT-0002',
    Operation_ID: 'OP-0002',
    Event_Sequence: 2,
    Actor_User_ID: null,
    Actor_Email: 'OWNER@EXAMPLE.COM',
    Previous_Value_JSON: null,
    Updated_Value_JSON: '{"tags":["café","施工","α"],"owner":"José"}',
    Reason: 'Reviewed ✅'
  });
  const canonical = sandbox.canonicalizePmsProjectEventEnvelope_(event);
  assert.match(canonical, /"owner":"José"/);
  assert.match(canonical, /"café"/);
  assert.match(canonical, /"Actor_User_ID":null/);
  assert.equal(sandbox.computePmsProjectEventHash_(event), '5f8ceb7ca4b8f6e43d678762f91701d29fa536a746af3bea3734c9730eb74b19');

  const reordered = Object.assign({}, event, {
    Updated_Value_JSON: '{"tags":["施工","café","α"],"owner":"José"}'
  });
  assert.notEqual(sandbox.computePmsProjectEventHash_(reordered), sandbox.computePmsProjectEventHash_(event));
});

test('lifecycle and delivery fields are excluded from the immutable Event_Hash', () => {
  const sandbox = loadEventIntegrity();
  const first = Object.assign({}, BASE_EVENT, { Mutation_Status: 'PREPARED', Delivery_Status: 'NOT_READY' });
  const second = Object.assign({}, BASE_EVENT, {
    Mutation_Status: 'COMMITTED',
    Committed_At: '2026-12-26T12:35:00.000Z',
    Delivery_Status: 'DELIVERED',
    Delivered_At: '2026-12-26T12:36:00.000Z',
    Delivery_Attempts: 1,
    Central_Audit_ID: 'AUD-0001'
  });
  assert.equal(sandbox.computePmsProjectEventHash_(first), sandbox.computePmsProjectEventHash_(second));
  const stored = Object.assign({}, BASE_EVENT, { Event_Hash: sandbox.computePmsProjectEventHash_(first) });
  assert.equal(sandbox.verifyPmsProjectEventHash_(stored).valid, true);
});

test('immutable field tampering, malformed hashes, timestamps, sequences and JSON fail closed', () => {
  const sandbox = loadEventIntegrity();
  const validHash = sandbox.computePmsProjectEventHash_(BASE_EVENT);
  assert.equal(sandbox.verifyPmsProjectEventHash_(Object.assign({}, BASE_EVENT, {
    Event_Hash: validHash,
    Record_ID: 'TSK-OTHER'
  })).reason, 'EVENT_HASH_MISMATCH');
  assert.equal(sandbox.verifyPmsProjectEventHash_(Object.assign({}, BASE_EVENT, {
    Event_Hash: 'XYZ'
  })).reason, 'EVENT_HASH_FORMAT_INVALID');
  assert.throws(() => sandbox.canonicalizePmsProjectEventEnvelope_(Object.assign({}, BASE_EVENT, {
    Occurred_At: '2026-12-26 12:34:56'
  })), /EVENT_TIMESTAMP_NOT_CANONICAL_UTC/);
  assert.throws(() => sandbox.canonicalizePmsProjectEventEnvelope_(Object.assign({}, BASE_EVENT, {
    Event_Sequence: '1'
  })), /EVENT_SEQUENCE_INVALID/);
  assert.throws(() => sandbox.canonicalizePmsProjectEventEnvelope_(Object.assign({}, BASE_EVENT, {
    Updated_Value_JSON: '{not valid json}'
  })), /EVENT_SNAPSHOT_JSON_INVALID/);
  assert.throws(() => sandbox.canonicalizePmsProjectEventEnvelope_(Object.assign({}, BASE_EVENT, {
    Updated_Value_JSON: { amount: Infinity }
  })), /EVENT_JSON_NUMBER_NOT_FINITE/);
});

test('event-set validation rejects duplicate Event_ID and Event_Sequence without rewriting rows', () => {
  const sandbox = loadEventIntegrity();
  const event1 = Object.assign({}, BASE_EVENT);
  event1.Event_Hash = sandbox.computePmsProjectEventHash_(event1);
  const event2 = Object.assign({}, BASE_EVENT, {
    Event_ID: 'EVT-0002',
    Record_ID: 'TSK-002'
  });
  event2.Event_Hash = sandbox.computePmsProjectEventHash_(event2);
  const duplicateId = sandbox.validatePmsProjectEventSet_([event1, Object.assign({}, event2, { Event_ID: 'EVT-0001' })]);
  assert.equal(duplicateId.valid, false);
  assert.ok(duplicateId.errors.some(error => error.code === 'EVENT_ID_DUPLICATE'));
  const duplicateSequence = sandbox.validatePmsProjectEventSet_([event1, event2]);
  assert.equal(duplicateSequence.valid, false);
  assert.ok(duplicateSequence.errors.some(error => error.code === 'EVENT_SEQUENCE_DUPLICATE'));
});


test('JSON key normalization rejects NFC collisions and safely preserves __proto__ as data', () => {
  const sandbox = loadEventIntegrity();
  const safePayload = JSON.parse('{"__proto__":{"polluted":true},"label":"safe"}');
  const event = Object.assign({}, BASE_EVENT, { Updated_Value_JSON: safePayload });
  const canonical = sandbox.canonicalizePmsProjectEventEnvelope_(event);
  assert.match(canonical, /"__proto__":\{"polluted":true\}/);
  assert.equal(Object.prototype.polluted, undefined);

  const collidingPayload = JSON.parse('{"é":1,"é":2}');
  assert.throws(() => sandbox.canonicalizePmsProjectEventEnvelope_(Object.assign({}, BASE_EVENT, {
    Updated_Value_JSON: collidingPayload
  })), /EVENT_JSON_OBJECT_KEY_COLLISION/);
});


test('nested numeric-like JSON keys use lexical canonical order', () => {
  const sandbox = loadEventIntegrity();
  const event = Object.assign({}, BASE_EVENT, {
    Updated_Value_JSON: '{"2":"two","10":"ten"}'
  });
  const canonical = sandbox.canonicalizePmsProjectEventEnvelope_(event);
  assert.match(canonical, /"Updated_Value_JSON":\{"10":"ten","2":"two"\}/);
});

test('empty and non-array event sets are distinguished', () => {
  const sandbox = loadEventIntegrity();
  assert.deepEqual(sandbox.validatePmsProjectEventSet_([]), { valid: true, eventCount: 0, errors: [] });
  assert.equal(sandbox.validatePmsProjectEventSet_(null).errors[0].code, 'EVENT_SET_REQUIRED');
});

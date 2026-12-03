'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { successEnvelope, errorEnvelope, assertEnvelope, API_CONTRACT } = require('../src/api-contract');

test('success envelope preserves payload and explicit endpoint/version metadata', () => {
  const data = { progress: 0, unavailable: null, items: [] };
  const result = successEnvelope('apiGetProjectControlsInputs', data, { asOfDate: '2026-12-04' });
  assert.equal(result.success, true);
  assert.equal(result.data.progress, 0);
  assert.equal(result.data.unavailable, null);
  assert.deepEqual(result.data.items, []);
  assert.equal(result.error, null);
  assert.equal(result.meta.contract, API_CONTRACT);
  assert.equal(assertEnvelope(result), true);
});

test('error envelope uses stable codes and retryability metadata', () => {
  const result = errorEnvelope('apiSaveProgressLog', 'CONFLICT', 'The record revision is stale.', { retryable: true });
  assert.equal(result.success, false);
  assert.equal(result.data, null);
  assert.equal(result.error.code, 'CONFLICT');
  assert.equal(result.error.retryable, true);
  assert.equal(assertEnvelope(result), true);
});

test('envelope builder rejects unknown error codes and malformed endpoint names', () => {
  assert.throws(() => errorEnvelope('apiSave', 'SOMETHING_NEW', 'failure'), /Unsupported API error code/);
  assert.throws(() => successEnvelope('../admin', {}), /endpoint name/);
});

test('envelope assertion rejects inconsistent success/error/data combinations', () => {
  assert.throws(() => assertEnvelope({ success: true, data: {}, error: {}, meta: { contract: API_CONTRACT, schemaVersion: 1, endpoint: 'apiGet' } }), /error: null/);
  assert.throws(() => assertEnvelope({ success: false, data: {}, error: { code: 'CONFLICT', retryable: false }, meta: { contract: API_CONTRACT, schemaVersion: 1, endpoint: 'apiGet' } }), /null data/);
});
